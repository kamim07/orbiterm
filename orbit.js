const fs = require('node:fs')
const path = require('node:path')
const json = require('jsonc-parser')
const keys = ['backgroundImage','backgroundImageOpacity','backgroundImageAlignment','backgroundImageStretchMode']

function read(text) {
  const errors = []
  const obj = json.parse(text.replace(/^\uFEFF/,''),errors,{allowTrailingComma:true})
  const defaults = obj?.profiles?.defaults
  if (errors.length || !defaults || typeof defaults !== 'object' || Array.isArray(defaults))
    throw Error('Check settings.json and profiles.defaults')
  return defaults
}

function run(file, mode, opacity) {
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

module.exports = run
if (require.main === module) {
  const [mode,level] = process.argv.slice(2)
  if (!mode || mode === 'preview') {
    console.log('node orbit.js drift [0-1] | focus [0-1] | restore | preview')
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
