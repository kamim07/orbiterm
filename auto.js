const fs = require('node:fs')
const path = require('node:path')
const {execFileSync,spawn} = require('node:child_process')
const home = path.join(process.env.LOCALAPPDATA || require('node:os').homedir(),'Orbiterm')
const exe = path.join(home,'Overlay.exe')
const start = '# >>> Orbiterm animation >>>'
const end = '# <<< Orbiterm animation <<<'
const block = [start,
  'if ($env:WT_SESSION -and (Test-Path -LiteralPath "$env:LOCALAPPDATA\\Orbiterm\\Prompt.ps1")) {',
  '    . "$env:LOCALAPPDATA\\Orbiterm\\Prompt.ps1"',
  '}',end].join('\r\n')

// Use ASCII-only profile additions. Preserve existing bytes including BOMs.
function editProfile(original, action) {
  const encoding = original[0]===255 && original[1]===254 ? 'utf16le':'latin1'
  const text = original.toString(encoding)
  const pos = text.indexOf(start)
  if (pos<0 && !text.includes(end)) {
    if (action==='off') return original
    return Buffer.from(text+'\r\n'+block+'\r\n',encoding)
  }
  const match = text.match(/\r?\n# >>> Orbiterm animation >>>\r?\n[\s\S]*?# <<< Orbiterm animation <<<\r?\n/)
  if (!match || match[0].trim().replace(/\r?\n/g,'\r\n')!==block || pos!==text.lastIndexOf(start))
    throw Error('Orbiterm profile section was edited. Check it before continuing.')
  return action==='on' ? original : Buffer.from(text.replace(match[0],''),encoding)
}
function build() {
  const compiler = path.join(process.env.SystemRoot,'Microsoft.NET',
    process.arch==='ia32'?'Framework':'Framework64','v4.0.30319','csc.exe')
  const temp=path.join(home,'Overlay-'+process.pid+'.exe')
  fs.mkdirSync(path.join(home,'effects'),{recursive:true})
  execFileSync(compiler,['/nologo','/optimize+','/target:winexe','/out:'+temp,
    '/reference:System.Drawing.dll','/reference:System.Windows.Forms.dll',path.join(__dirname,'Overlay.cs')],{windowsHide:true})
  for(const name of ['commit','error',...Array.from({length:15},(_,i)=>i)])
    fs.copyFileSync(path.join(__dirname,'effects',name+'.png'),path.join(home,'effects',name+'.png'))
  fs.renameSync(temp,exe)
}
function configure(action='status') {
  if (process.platform!=='win32' || !['on','off','status'].includes(action)) throw Error('Windows: orbiterm auto on|off|status')
  const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const docs=execFileSync(shell,['-NoProfile','-NonInteractive','-Command',
    "[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Environment]::GetFolderPath('MyDocuments')"],
    {encoding:'utf8',windowsHide:true}).trim()
  if (!path.isAbsolute(docs)) throw Error('Cannot locate PowerShell profiles')
  const plans=['WindowsPowerShell','PowerShell'].map(dir=>{
    const file=path.join(docs,dir,'Microsoft.PowerShell_profile.ps1')
    const data=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0)
    const active=data.includes(Buffer.from(start))||data.includes(Buffer.from(start,'utf16le'))
    if(action==='status') return {file,active}
    const next=editProfile(data,action)
    if (!next.equals(data) && data.toString().includes('# SIG # Begin signature block')) throw Error('Signed profile: '+file)
    return {file,data,next}
  })
  const prompt=path.join(home,'Prompt.ps1')
  if(action==='on'){
    build()
    fs.copyFileSync(path.join(__dirname,'Prompt.ps1'),prompt)
  }
  for(const {file,data,next,active} of plans) {
    if(action==='status'){
      console.log((active && fs.existsSync(prompt) && fs.existsSync(exe)?'on  ':'off ')+file)
    } else if(!data.equals(next)){
      fs.mkdirSync(path.dirname(file),{recursive:true})
      if(fs.existsSync(file) && !fs.readFileSync(file).equals(data)) throw Error('Profile changed: '+file)
      fs.writeFileSync(file,next)
    }
  }
  if(action==='off') fs.rmSync(prompt,{force:true})
  if(action!=='status') console.log('Orbiterm auto '+action+' · Open a new Windows Terminal tab')
}
function play(id) {
  if(process.platform!=='win32' || !process.env.WT_SESSION) return false
  const demo=Array.isArray(id)
  if(!fs.existsSync(exe) || !fs.existsSync(path.join(home,'effects','error.png')) || (demo && fs.statSync(path.join(__dirname,'Overlay.cs')).mtimeMs>fs.statSync(exe).mtimeMs)) build()
  const child=spawn(exe,(demo?id:[id]).map(String),{cwd:home,stdio:'ignore',detached:true})
  child.on('error',()=>{})
  child.unref()
  return true
}

module.exports={configure,play,editProfile,build}
