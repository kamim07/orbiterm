const fs = require('node:fs')
const path = require('node:path')
const keys = ['backgroundImage','backgroundImageOpacity','backgroundImageAlignment','backgroundImageStretchMode']

function read(text) {
  const errors = []
  const obj = require('jsonc-parser').parse(text.replace(/^\uFEFF/,''),errors,{allowTrailingComma:true})
  const defaults = obj?.profiles?.defaults
  if (errors.length || !defaults || typeof defaults !== 'object' || Array.isArray(defaults))
    throw Error('Check settings.json and profiles.defaults')
  return obj.profiles
}

const assets = {classic:'classic.gif',dots:'dots.gif',smooth:'smooth.gif',cat:'cat.gif',rover:'rover.gif',ufo:'ufo.gif',
  drift:'orbit.gif',lite:'lite.gif',focus:'orbit.png'}
const modes = Object.keys(assets)
function run(file, mode, opacity, options={}) {
  const json = require('jsonc-parser')
  const dir = path.join(path.dirname(file),'Orbiterm')
  const original = fs.readFileSync(file,'utf8')
  const profiles = read(original)
  const profile = options.profile
  let scope = ['defaults']
  if (profile!==undefined) {
    const matches = (profiles.list||[]).flatMap((p,i)=>profile && (p.name===profile || p.guid===profile) ? [i] : [])
    if (matches.length!==1) throw Error('Specify one matching profile name or GUID')
    scope = ['list',matches[0]]
  }
  const select = p=>scope.reduce((value,k)=>value[k],p)
  const defaults = select(profiles)
  const identity = [path.basename(file),profile===undefined ? '' : defaults.guid || defaults.name]
  const suffix = identity[0]==='settings.json' && !identity[1] ? '' :
    '-'+require('node:crypto').createHash('sha256').update(JSON.stringify(identity)).digest('hex').slice(0,16)
  const backup = path.join(dir,'original'+suffix+'.json')
  const before = Object.fromEntries(keys.filter(k=>Object.hasOwn(defaults,k)).map(k=>[k,defaults[k]]))
  const image = path.basename(defaults.backgroundImage ?? profiles.defaults.backgroundImage ?? '')
  const current = modes.find(k=>(k==='drift'?'meteor-orbit.gif':assets[k])===image)
  const status = {file,profile:profile??null,current:current??null,backupAvailable:fs.existsSync(backup),before}
  if (mode==='status') return {...status,profiles:(profiles.list||[]).map(({name,guid})=>({name,guid}))}
  if (mode==='next') mode=modes[(modes.indexOf(current)+1)%modes.length]
  if (mode==='prev') mode=modes[Math.max(0,modes.indexOf(current))-1] || modes.at(-1)
  if (mode==='random') {
    const choices = modes.slice(0,6).filter(k=>k!==current)
    mode = choices[Math.floor(Math.random()*choices.length)]
  }
  if (!['restore','opacity',...modes].includes(mode)) throw Error('Unknown mode: '+mode)
  let values
  if (mode === 'restore') {
    if (!status.backupAvailable) throw Error('No saved background for this profile')
    values = JSON.parse(fs.readFileSync(backup,'utf8'))
    if (!values || typeof values!=='object' || Array.isArray(values)) throw Error('Invalid backup')
  } else if (mode==='opacity') {
    if (!String(opacity??'').trim() || !(Number(opacity)>=0 && Number(opacity)<=1)) throw Error('Opacity must be 0 to 1')
    values={...before,backgroundImageOpacity:Number(opacity)}
  } else {
    const level = opacity === undefined ? ({focus:.26,classic:.46,drift:.46,lite:.46}[mode] ?? .65) : Number(opacity)
    if (!(level >= 0 && level <= 1) || opacity === '') throw Error('Opacity must be 0 to 1')
    const asset = assets[mode]
    const target = path.join(dir,mode === 'drift' ? 'meteor-orbit.gif' : asset)
    const source = path.join(__dirname,asset)
    if (!options['dry-run']) {
      fs.mkdirSync(dir,{recursive:true})
      if (!fs.existsSync(target) || fs.statSync(target).size !== fs.statSync(source).size ||
          !fs.readFileSync(source).equals(fs.readFileSync(target))) fs.copyFileSync(source,target)
    }
    values = Object.fromEntries(keys.map((key,i)=>[key,[target,level,'right','uniformToFill'][i]]))
  }
  const bom = original.startsWith('\uFEFF') ? '\uFEFF' : ''
  let text = original.slice(bom.length)
  for (const key of keys) {
    if (defaults[key] === values[key]) continue
    const edits = json.modify(text,['profiles',...scope,key],values[key],{
      formattingOptions:{insertSpaces:true,tabSize:2,eol:text.includes('\r\n')?'\r\n':'\n'}
    })
    text = json.applyEdits(text,edits)
  }
  const result = select(read(text))
  if (keys.some(k=>result[k] !== values[k])) throw Error('Background verification failed')
  const report = {...status,mode,after:values,dryRun:!!options['dry-run'],settingsChanged:original!==bom+text}
  if (report.dryRun) return report
  if (mode !== 'restore' && !report.settingsChanged) return options.json ? report : mode
  if (original !== fs.readFileSync(file,'utf8')) throw Error('Settings changed. Retry.')
  if (!status.backupAvailable) {
    fs.mkdirSync(dir,{recursive:true})
    fs.writeFileSync(backup,JSON.stringify(before,null,2),{flag:'wx'})
  }
  const temp = file+'.orbit-'+process.pid
  fs.writeFileSync(temp,bom+text,{flag:'wx'})
  fs.renameSync(temp,file)
  if (mode === 'restore') fs.unlinkSync(backup)
  return options.json ? report : mode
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
const quietFile=path.join(home,'quiet')
const quiet=()=>process.env.ORBITERM_QUIET==='1' || fs.existsSync(quietFile)
const interactive = process.stdout.isTTY && !process.env.CI && process.env.TERM!=='dumb' && !quiet()
function push(args) {
  const watch = interactive && eligible(args)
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
async function spark(out=process.stdout) {
  if (!out.isTTY || out.columns<4 || process.env.TERM==='dumb') return
  for (const dot of ['·','✦','·']) {
    out.write('\r'+(process.env.NO_COLOR ? dot : '\x1b[96m'+dot+'\x1b[0m'))
    await new Promise(resolve=>setTimeout(resolve,60))
  }
  out.write('\r\x1b[K')
}
function commit(args) {
  const result=require('node:child_process').spawnSync('git',['commit',...args],{stdio:'inherit'})
  if (result.error) console.error(result.error.message)
  process.exitCode=result.status ?? 1
  const silent=args.some(a=>/^(--(dry-run|short|porcelain|long|branch|quiet|help|null)(=|$)|-[qzh])/.test(a))
  if (interactive && !silent && result.status===0) spark()
}
function test(args) {
  const result = require('node:child_process').spawnSync(process.execPath,['--test',...args],{stdio:'inherit'})
  process.exitCode = result.status ?? 1
  if (!process.exitCode && interactive) fly(sky[14])
}

module.exports = run
module.exports.spark = spark
module.exports.draw = draw
module.exports.updated = (status,text,args)=>status===0 && eligible(args) && hasUpdate(text)
module.exports.atlas = atlas
module.exports.planet = planet
if (require.main === module) {
  const [mode,...args] = process.argv.slice(2)
  if (mode === 'push') push(process.argv.slice(3))
  else if (mode === 'commit') commit(args)
  else if (mode === 'test') test(process.argv.slice(3))
  else if (mode === 'planet') {
    try { console.log(planet()) } catch { console.error('Check your Git repository and planet data'); process.exitCode=1 }
  }
  else if (mode === 'atlas') console.log(atlas().join('\n'))
  else if (mode==='quiet') {
    if (args[0]==='on') {fs.mkdirSync(home,{recursive:true}); fs.writeFileSync(quietFile,'')}
    else if (args[0]==='off') fs.rmSync(quietFile,{force:true})
    else if (args.length) {console.error('quiet [on|off]');process.exitCode=1}
    console.log('Quiet · '+(quiet()?'on':'off'))
  }
  else if (mode==='events') console.log(sky.map(([, ,icon,name],i)=>String(i+1).padStart(2)+'  '+icon+'  '+name).join('\n'))
  else if (mode==='demo') {
    if (args[0]==='commit') spark()
    else if (!args.length) sky.reduce((seq,event)=>seq.then(()=>fly(event,true)),Promise.resolve())
    else if (sky[Number(args[0])-1]) fly(sky[Number(args[0])-1],true)
    else {console.error('demo [1-15]');process.exitCode=1}
  }
  else if (!mode || ['preview','help','--help','-h'].includes(mode)) {
    if (mode==='preview') require('node:child_process').spawn('explorer.exe',[path.join(__dirname,'preview.html')],{stdio:'ignore',detached:true}).unref()
    else console.log([
      'Orbiterm  /  Windows Terminal','',
      '  orbiterm cat 0.45               Apply a scene at 45% opacity',
      '  orbiterm focus --profile Work   Target one profile',
      '  orbiterm restore                Restore the original background','',
      '  Scenes    '+modes.join('  '),
      '  Adjust    next  prev  random  opacity <0-1>  restore',
      '  Inspect   status  list  preview  help',
      '  Events    events  demo [1-15|commit]  atlas  planet  quiet [on|off]',
      '  Run       commit [git args]  push [git args]  test [node test args]','',
      '  Settings  --profile <name|GUID>  --settings <file>  --dry-run  --json'
    ].join('\n'))
  } else {
    try {
      const {values,positionals} = require('node:util').parseArgs({args,allowPositionals:true,options:{
        settings:{type:'string'},profile:{type:'string'},json:{type:'boolean'},'dry-run':{type:'boolean'}
      }})
      if (positionals.length>(['restore','status','list'].includes(mode)?0:1)) throw Error('Unexpected argument')
      if (mode==='list') console.log(values.json?JSON.stringify(assets):Object.keys(assets).join('\n'))
      else {
        const file = values.settings ? path.resolve(values.settings) : path.join(process.env.LOCALAPPDATA,
          'Packages','Microsoft.WindowsTerminal_8wekyb3d8bbwe','LocalState','settings.json')
        const result = run(file,mode,positionals[0],values)
        if (typeof result==='string') console.log('Orbiterm · '+result+' · '+(values.profile||'defaults'))
        else if (mode==='status' && !values.json) console.log([
          'Orbiterm · '+(result.current || 'custom')+' · '+(values.profile||'defaults'),
          '  Opacity   '+(result.before.backgroundImageOpacity??'inherited'),
          '  Backup    '+(result.backupAvailable?'ready':'none'),
          ...result.profiles.map(p=>'  Profile   '+(p.name||'')+'  '+(p.guid||''))
        ].join('\n'))
        else console.log(JSON.stringify(result,null,values.json?0:2))
      }
    } catch (error) {
      console.error(args.includes('--json')?JSON.stringify({error:error.message}):error.message)
      process.exitCode = 1
    }
  }
}
