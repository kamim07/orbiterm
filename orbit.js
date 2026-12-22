const fs = require('node:fs')
const path = require('node:path')
const keys = ['backgroundImage','backgroundImageOpacity','backgroundImageAlignment','backgroundImageStretchMode']

function read(text) {
  const errors = []
  const obj = require('jsonc-parser').parse(text.replace(/^\uFEFF/,''),errors,{allowTrailingComma:true})
  const defaults = obj?.profiles?.defaults
  if (errors.length || !defaults || typeof defaults !== 'object' || Array.isArray(defaults))
    throw Error('Check settings.json and profiles.defaults')
  return defaults
}

function run(file, mode, opacity) {
  const json = require('jsonc-parser')
  if (!['drift','dots','lite','focus','restore'].includes(mode)) throw Error('Choose drift, dots, lite, focus or restore')
  const dir = path.join(path.dirname(file),'Orbiterm')
  const backup = path.join(dir,'original.json')
  const original = fs.readFileSync(file,'utf8')
  const defaults = read(original)
  let values
  if (mode === 'restore') {
    values = JSON.parse(fs.readFileSync(backup,'utf8'))
  } else {
    const level = opacity === undefined ? ({focus:.26,dots:.65}[mode] ?? .46) : Number(opacity)
    if (!(level >= 0 && level <= 1) || opacity === '') throw Error('Opacity must be 0 to 1')
    fs.mkdirSync(dir,{recursive:true})
    const asset = {focus:'orbit.png',lite:'lite.gif',drift:'orbit.gif',dots:'dots.gif'}[mode]
    const target = path.join(dir,mode === 'drift' ? 'meteor-orbit.gif' : asset)
    const source = path.join(__dirname,asset)
    if (!fs.existsSync(target) || fs.statSync(target).size !== fs.statSync(source).size ||
        !fs.readFileSync(source).equals(fs.readFileSync(target))) fs.copyFileSync(source,target)
    if (!fs.existsSync(backup)) {
      const saved = Object.fromEntries(keys.map(k=>[k,defaults[k]]))
      fs.writeFileSync(backup,JSON.stringify(saved,null,2),{flag:'wx'})
    }
    values = Object.fromEntries(keys.map((key,i)=>[key,[target,level,'right','uniformToFill'][i]]))
  }
  const bom = original.startsWith('\uFEFF') ? '\uFEFF' : ''
  let text = original.slice(bom.length)
  for (const key of keys) {
    if (defaults[key] === values[key]) continue
    const edits = json.modify(text,['profiles','defaults',key],values[key],{
      formattingOptions:{insertSpaces:true,tabSize:2,eol:text.includes('\r\n')?'\r\n':'\n'}
    })
    text = json.applyEdits(text,edits)
  }
  if (mode !== 'restore' && original===bom+text) return
  const result = read(text)
  if (keys.some(k=>result[k] !== values[k])) throw Error('Background verification failed')
  if (original !== fs.readFileSync(file,'utf8')) throw Error('Settings changed. Retry.')
  const temp = file+'.orbit-'+process.pid
  fs.writeFileSync(temp,bom+text,{flag:'wx'})
  fs.renameSync(temp,file)
  if (mode === 'restore') fs.unlinkSync(backup)
}

// Cumulative odds, ANSI color, visitor, name
const sky = [
  [22,96,'··─✦','Ice'], [40,95,'·⋆✧','Orchid'], [55,92,'⋆·★','Aurora'],
  [67,94,'··✶','Sapphire'], [77,91,'☄','Ember'], [85,97,'✦  ✧ ✦','Gemini'],
  [91,92,'🛸 👽','Visitor'], [96,93,'☄ ✦','Golden meteor'],
  [99,95,'🛸 👾','Pixel invader'], [100,93,'👑 👽 🛸','Galactic royalty'],
  [0,95,'✧ ◉ ✧','Black hole'], [0,92,'🛸 🛸 🛸 🛸','Invasion'],
  [0,96,'☾ 🐈','Midnight cat'], [0,92,'👽 ✉','Transmission'],
  [0,93,'🚀  ✷','Bug hunter']
]
// Keep existing atlas indices and take special encounters from Ice's share.
function draw(roll=Math.random()*100,hour=new Date().getHours()) {
  if (roll<0.1) return sky[10]
  if (roll<2.1) return sky[11]
  if (roll<5.1) return sky[13]
  if (roll<8.1 && hour<5) return sky[12]
  return sky.find(([limit])=>roll<limit)
}
const home = path.join(process.env.LOCALAPPDATA || require('node:os').homedir(),'Orbiterm')
function planet(grow=false, root, dir=home) {
  root ??= require('node:child_process').execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{encoding:'utf8'}).trim()
  const id = require('node:crypto').createHash('sha256').update(root).digest('hex').slice(0,16)
  const file = path.join(dir,id+'.bin')
  const data = fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(4)
  let n = data.readUInt32LE()
  if (grow && n<0xffffffff) {
    fs.mkdirSync(dir,{recursive:true})
    data.writeUInt32LE(++n)
    fs.writeFileSync(file,data)
  }
  const type = ['🌊 Pelagos','🌋 Ignis','🌿 Sylva','❄ Boreas','🪐 Halo','🌙 Luna'][parseInt(id.slice(0,2),16)%6]
  const stages = ['岩石','探査基地','ドーム都市','軌道港','宇宙文明']
  const level = [1,5,15,50].filter(k=>n>=k).length
  return type+'-'+id.slice(2,6)+'  '+stages[level]+'  '+n+' pushes'
}
// One bit per discovery. Demo and duplicate sightings never write to disk.
function atlas(event, dir=home) {
  const file = path.join(dir,'sky.bin')
  const data = fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(2)
  const seen = data.readUInt16LE()
  if (!event) return sky.map(([, ,icon,name],i)=>seen & (1<<i) ? icon+'  '+name : '·  ???')
  const next = seen | (1<<sky.indexOf(event))
  if (seen===next) return false
  fs.mkdirSync(dir,{recursive:true})
  data.writeUInt16LE(next)
  fs.writeFileSync(file,data)
  return true
}
async function fly(event, demo=false) {
  const [limit,color,icon,name] = event
  const out = process.stdout
  const animated = out.isTTY && out.columns >= 40 && !process.env.CI && process.env.TERM!=='dumb'
  const paint = animated && !process.env.NO_COLOR ? s=>'\x1b['+color+'m'+s+'\x1b[0m' : s=>s
  if (animated) {
    for (let x=26;x>=0;x-=2) {
      let scene = ' '.repeat(x)+icon
      if (event===sky[10]) scene = ' '.repeat(13-x/2)+'✦'+' '.repeat(x/2)+'◉'+' '.repeat(x/2)+'✦'
      if (event===sky[14]) scene = x>2 ? '🚀'+'─'.repeat(26-x)+'✧'+' '.repeat(x)+'☄' : '🚀                        💥'
      out.write('\r\x1b[2K'+paint(scene))
      await new Promise(resolve=>setTimeout(resolve,50))
    }
    out.write('\r\x1b[2K')
  }
  let fresh = false
  if (!demo) {
    try { fresh = atlas(event) }
    catch { console.error('Orbiterm: could not save discovery') }
  }
  if (fresh || limit>91 || !limit || demo) console.log(paint(icon+'  '+name+(fresh?'  [NEW]':'')))
  if (event===sky[13]) console.log(['地球からの更新、受信したよ。','その一歩、ここからも見えたよ。','今日のコード、銀河まで届いたよ。'][Math.floor(Math.random()*3)])
}

// Only celebrate refs actually updated by Git. Never change the user's hooks.
const eligible = args => !args.some(a=>a==='--dry-run'||/^-[^-]*n/.test(a)||a==='--porcelain')
const hasUpdate = text => /^[ *+]\t/m.test(text)
function push(args) {
  const watch = process.stdout.isTTY && !process.env.CI && eligible(args)
  const git = require('node:child_process').spawn('git',['push','--porcelain',...args],
    {stdio:['inherit',watch?'pipe':'inherit','inherit']})
  let changed = false, tail = ''
  if (watch) {
    git.stdout.on('data',chunk=>{
      if (changed) return
      const text = tail + chunk.toString('latin1')
      changed = hasUpdate(text)
      tail = text.slice(-2)
    })
    git.stdout.pipe(process.stdout,{end:false})
  }
  git.on('error',error=>console.error(error.message))
  git.on('close',status=>{
    process.exitCode = status ?? 1
    if (status!==0 || !changed) return
    try { console.log(planet(true)) } catch { console.error('Orbiterm: planet unavailable') }
    fly(draw())
  })
}
function test(args) {
  const result = require('node:child_process').spawnSync(process.execPath,['--test',...args],{stdio:'inherit'})
  process.exitCode = result.status ?? 1
  if (!process.exitCode && process.stdout.isTTY && !process.env.CI) fly(sky[14])
}

module.exports = run
module.exports.draw = draw
module.exports.updated = (status,text,args)=>status===0 && eligible(args) && hasUpdate(text)
module.exports.atlas = atlas
module.exports.planet = planet
if (require.main === module) {
  const [mode,level] = process.argv.slice(2)
  if (mode === 'push') push(process.argv.slice(3))
  else if (mode === 'test') test(process.argv.slice(3))
  else if (mode === 'planet') {
    try { console.log(planet()) } catch { console.error('Check your Git repository and planet data'); process.exitCode=1 }
  }
  else if (mode === 'atlas') console.log(atlas().join('\n'))
  else if (mode === 'demo') sky.reduce((seq,event)=>seq.then(()=>fly(event,true)),Promise.resolve())
  else if (!mode || mode === 'preview') {
    console.log('node orbit.js drift [0-1] | dots | lite | focus [0-1] | restore | preview | demo | atlas | planet | test | push [args]')
    if (mode) require('node:child_process').spawn('explorer.exe',[path.join(__dirname,'preview.html')],{stdio:'ignore',detached:true}).unref()
  } else {
    try {
      const file = path.join(process.env.LOCALAPPDATA,'Packages','Microsoft.WindowsTerminal_8wekyb3d8bbwe','LocalState','settings.json')
      run(file,mode,level)
      console.log('Orbiterm / '+mode+' · '+file)
    } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
}
