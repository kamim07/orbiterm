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
  if (!['drift','focus','restore'].includes(mode)) throw Error('Choose drift, focus or restore')
  const dir = path.join(path.dirname(file),'Orbiterm')
  const backup = path.join(dir,'original.json')
  const original = fs.readFileSync(file,'utf8')
  const defaults = read(original)
  let values
  if (mode === 'restore') {
    values = JSON.parse(fs.readFileSync(backup,'utf8'))
  } else {
    const level = opacity === undefined ? (mode === 'focus' ? .26 : .46) : Number(opacity)
    if (!(level >= 0 && level <= 1) || opacity === '') throw Error('Opacity must be 0 to 1')
    fs.mkdirSync(dir,{recursive:true})
    const asset = mode === 'focus' ? 'orbit.png' : 'orbit.gif'
    const target = path.join(dir,mode === 'focus' ? asset : 'meteor-orbit.gif')
    fs.copyFileSync(path.join(__dirname,asset),target)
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
  [99,95,'🛸 👾','Pixel invader'], [100,93,'👑 👽 🛸','Galactic royalty']
]
const draw = (roll = Math.random()*100) => sky.find(([limit])=>roll<limit)
// One bit per discovery. Demo and duplicate sightings never write to disk.
function atlas(event, dir=path.join(process.env.LOCALAPPDATA || require('node:os').homedir(),'Orbiterm')) {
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
      out.write('\r\x1b[2K'+' '.repeat(x)+paint(icon))
      await new Promise(resolve=>setTimeout(resolve,50))
    }
    out.write('\r\x1b[2K')
  }
  let fresh = false
  if (!demo) {
    try { fresh = atlas(event) }
    catch { console.error('Orbiterm: could not save discovery') }
  }
  if (fresh || limit>91 || demo) console.log(paint(icon+'  '+name+(fresh?'  [NEW]':'')))
}

// Only celebrate refs actually updated by Git. Never change the user's hooks.
const updated = (status,stdout,args) => status===0 && /^[ *+]\t/m.test(stdout)
  && !args.some(a=>a==='--dry-run'||/^-[^-]*n/.test(a)||a==='--porcelain')
function push(args) {
  const {status,stdout,error} = require('node:child_process').spawnSync(
    'git',['push','--porcelain',...args],{stdio:['inherit','pipe','inherit'],encoding:'utf8'})
  if (error) console.error(error.message)
  process.exitCode = status ?? 1
  process.stdout.write(stdout || '')
  if (process.stdout.isTTY && !process.env.CI && updated(status,stdout,args)) fly(draw())
}

module.exports = run
module.exports.draw = draw
module.exports.updated = updated
module.exports.atlas = atlas
if (require.main === module) {
  const [mode,level] = process.argv.slice(2)
  if (mode === 'push') push(process.argv.slice(3))
  else if (mode === 'atlas') console.log(atlas().join('\n'))
  else if (mode === 'demo') sky.reduce((seq,event)=>seq.then(()=>fly(event,true)),Promise.resolve())
  else if (!mode || mode === 'preview') {
    console.log('node orbit.js drift [0-1] | focus [0-1] | restore | preview | demo | atlas | push [args]')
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
