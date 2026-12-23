const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const run = require('./orbit')
test('push demo selects the same UFO as demo 7 and never runs Git',()=>{
  assert.deepEqual(run.demoEvents('commit'),['commit'])
  assert.deepEqual(run.demoEvents('push'),run.demoEvents('7'))
  assert.equal(run.demoEvents('push')[0][3],'Visitor')
  assert.equal(run.demoEvents().length,15)
})
const terminal=require('./terminal')
test('one background launch for the entire demo, no terminal writes or waiting',()=>{
  const out={isTTY:true,write(){assert.fail('unexpected terminal write')}}
  const calls=[]
  const result=terminal.demo([6,'commit'],false,out,ids=>{calls.push(ids);return true})
  assert.deepEqual(calls,[[6,'commit']])
  assert.equal(result,undefined)
})
test('fallback prints one still without cursor movement, screen clearing or timers',()=>{
  for(const forced of [true,false]){
    const output=[]
    let attempts=0
    const out={isTTY:true,columns:100,rows:30,write(chunk){output.push(chunk)}}
    assert.equal(terminal.demo([6,7],forced,out,()=>{attempts++;return false}),undefined)
    assert.equal(attempts,forced?0:1)
    assert.equal(output.length,1)
    assert.match(output[0],/[▀▄]/)
    assert.doesNotMatch(output[0].replace(/\x1b\[[0-9;]+m/g,''),/\x1b/)
    assert.ok(output[0].endsWith('\n'))
  }
  assert.throws(()=>terminal.demo([6],true,{isTTY:true,columns:10,rows:24}),/enlarge/)
  assert.throws(()=>terminal.demo([6],true,{isTTY:false}),/interactive/)
})
test('next, prev and opacity preserve the original image and other fields',t=>{
  const file=setup(t,'{"profiles":{"defaults":{"backgroundImage":"old.gif","font":{"size":14}}}}')
  assert.equal(run(file,'next'),'classic')
  assert.equal(run(file,'status').before.backgroundImageOpacity,.46)
  assert.equal(run(file,'prev'),'focus')
  run(file,'opacity','0.31')
  const status=run(file,'status')
  assert.equal(status.current,'focus')
  assert.equal(status.before.backgroundImageOpacity,.31)
  assert.throws(()=>run(file,'opacity'))
  run(file,'restore')
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).profiles.defaults,{backgroundImage:'old.gif',font:{size:14}})
})
test('only the selected asset is required',t=>{
  const file=setup(t,'{"profiles":{"defaults":{}}}')
  run(file,'cat')
  assert.deepEqual(fs.readdirSync(path.join(path.dirname(file),'Orbiterm')).sort(),['cat.gif','original.json'])
})
test('profile dry run, independent backups and restore after rename',t=>{
  const source={defaults:{backgroundImage:'default.gif'},list:[
    {name:'Work',guid:'{abc}',font:{size:12}},{name:'Play',guid:'{xyz}'}]}
  const file=setup(t,JSON.stringify({profiles:source}))
  const dir=path.dirname(file)
  const profile={profile:'Work'}
  const read=()=>JSON.parse(fs.readFileSync(file)).profiles
  const plan=run(file,'focus','.2',{...profile,'dry-run':true})
  assert.equal(plan.after.backgroundImageOpacity,.2)
  assert.deepEqual(fs.readdirSync(dir),['settings.json'])
  assert.deepEqual(read(),source)
  run(file,'cat')
  run(file,'focus','.2',profile)
  const changed=read()
  assert.match(changed.defaults.backgroundImage,/cat.gif$/)
  assert.equal(changed.list[0].backgroundImageOpacity,.2)
  assert.deepEqual(changed.list[1],source.list[1])
  changed.list.reverse()
  changed.list[1].name='New'
  fs.writeFileSync(file,JSON.stringify({profiles:changed}))
  run(file,'restore',undefined,{profile:'{abc}'})
  run(file,'restore')
  source.list.reverse()
  source.list[1].name='New'
  assert.deepEqual(read(),source)
})
test('ambiguous and unknown profiles fail before any writes',t=>{
  const file=setup(t,'{"profiles":{"defaults":{},"list":[{"name":"dev"},{"name":"dev"}]}}')
  for(const profile of ['dev','missing','']) assert.throws(()=>run(file,'cat',undefined,{profile}))
  assert.deepEqual(fs.readdirSync(path.dirname(file)),['settings.json'])
})
test('PowerShell activation is reversible and preserves existing bytes',()=>{
  const {editProfile}=require('./auto')
  for(const initial of [Buffer.alloc(0), Buffer.from('\ufeff# 設定\r\n'), Buffer.from('\ufeff# abc','utf16le')]){
    const on=editProfile(initial,'on')
    assert.deepEqual(editProfile(on,'on'),on)
    assert.deepEqual(editProfile(on,'off'),initial)
  }
  assert.throws(()=>editProfile(Buffer.from('# >>> Orbiterm animation >>>'),'on'))
})
test('direct PowerShell Git commands only',{skip:process.platform!=='win32'},()=>{
  const src=path.join(__dirname,'Prompt.ps1').replaceAll("'","''")
  const cmd=". '"+src+"'; @('git commit -m ok','git push origin main','git push --dry-run','git commit --short','git push | Out-Null','git push; echo hi','git status','git push > out','orbiterm push','git push -n') | ForEach-Object { Get-OrbitermAction $_ }"
  const out=require('node:child_process').execFileSync('powershell.exe',['-NonInteractive','-NoProfile','-Command',cmd],{encoding:'utf8'})
  assert.deepEqual(out.trim().split(/\r?\n/),['commit','push'])
})
test('Prompt.ps1 keeps the BOM required by Windows PowerShell 5.1',()=>{
  assert.deepEqual([...fs.readFileSync(path.join(__dirname,'Prompt.ps1')).subarray(0,3)],[0xef,0xbb,0xbf])
})
test('hints explain known PowerShell errors and ignore others',{skip:process.platform!=='win32'},()=>{
  const src=path.join(__dirname,'Prompt.ps1').replaceAll("'","''")
  const cases=[
    ['orbiterm-no-such-command','「orbiterm-no-such-command」'],
    ['Get-Item .\\orbiterm-no-such-file -ErrorAction Stop','ファイルかフォルダ'],
    ['Get-Date -NoSuchOption','そのオプション'],
    ['Set-Location a b c','引数が多すぎる'],
    ['Get-Date -Year','値が抜けている'],
    ['echo a && echo b','&&'],
    ['$n=$null; $n.Foo()','$null'],
    ['if (1) {','} が足りない'],
    ["throw 'custom'",'none'],
  ]
  const list=cases.map(([code])=>"'"+code.replaceAll("'","''")+"'").join(',')
  const cmd="[Console]::OutputEncoding=[Text.Encoding]::UTF8; . '"+src+"'; @("+list+") | ForEach-Object { "+
    "try { Invoke-Expression $_ | Out-Null; 'no error' } catch { $h=Get-OrbitermHint $_; if ($h) { $h[0] } else { 'none' } } }"
  const out=require('node:child_process').execFileSync('powershell.exe',['-NonInteractive','-NoProfile','-Command',cmd],{encoding:'utf8'})
  const lines=out.trim().split(/\r?\n/)
  assert.equal(lines.length,cases.length,out)
  cases.forEach(([code,text],i)=>assert.ok(lines[i].includes(text),code+' -> '+lines[i]))
})
test('sprite strips are complete and no history files are created',t=>{
  const dir=path.dirname(setup(t,'{}'))
  for(const key of ['commit',...Array.from({length:15},(_,i)=>i)]){
    const png=fs.readFileSync(path.join(__dirname,'effects',key+'.png'))
    assert.equal(png.readUInt32BE(16),144)
    assert.equal(png.readUInt32BE(20),72*(key==='commit'?12:48))
  }
  require('node:child_process').execFileSync(process.execPath,[require.resolve('./orbit'),'events'],
    {env:{...process.env,LOCALAPPDATA:dir}})
  assert.deepEqual(fs.readdirSync(dir),['settings.json'])
})
test('commit forwards arguments and exit status without decorating redirected output',t=>{
  const cwd=path.dirname(setup(t,'{}'))
  const {execFileSync,spawnSync}=require('node:child_process')
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
  git('init','-b','main')
  git('config','user.name','Test')
  git('config','user.email','test@example.org')
  git('add','settings.json')
  const invoke=(...args)=>spawnSync(process.execPath,[require.resolve('./orbit'),'commit',...args],{cwd,encoding:'utf8'})
  assert.equal(invoke('--dry-run').status,0)
  const ok=invoke('-m','first change')
  assert.equal(ok.status,0,ok.stderr)
  assert.doesNotMatch(ok.stdout,/\x1b|✦/)
  assert.equal(git('log','-1','--format=%s'),'first change')
  assert.notEqual(invoke('-m','nothing').status,0)
})
test('push against a temporary local bare repository',t=>{
  const cwd = path.dirname(setup(t,'{}'))
  const {execFileSync,spawnSync} = require('node:child_process')
  const git = (...args)=>execFileSync('git',args,{cwd})
  git('init','-b','main')
  git('init','--bare','remote.git')
  git('-c','user.name=Test','-c','user.email=test@example.org','commit','--allow-empty','-m','test')
  function push(...args){
    return spawnSync(process.execPath,[require.resolve('./orbit'),'push',...args,'./remote.git','main'],{cwd,encoding:'utf8'})
  }
  const dry = push('--dry-run')
  assert.equal(dry.status,0,dry.stderr)
  assert.match(dry.stdout,/^\*\t/m)
  assert.match(push().stdout,/^\*\t/m)
  assert.match(push().stdout,/^=\t/m)
  assert.notEqual(push('--bad-option').status,0)
})
test('day and night odds per thousand',()=>{
  for(const hour of [0,4,5,23]){
    const counts = new Map()
    for(let i=0;i<1000;i++){
      const name = run.draw(i/10,hour)[3]
      counts.set(name,(counts.get(name)||0)+1)
    }
    assert.deepEqual([...counts.values()],[1,20,30,...(hour<5?[30,139]:[169]),180,150,120,100,80,60,50,30,10])
  }
})
test('all point-art scenes switch, shuffle without repeats, and restore',t=>{
  const file=setup(t,'{"profiles":{"defaults":{"backgroundImage":"old.gif"}}}')
  const read=()=>JSON.parse(fs.readFileSync(file)).profiles.defaults.backgroundImage
  for(const name of ['dots','smooth','cat','rover','ufo']){
    run(file,name)
    assert.equal(path.basename(read()),name+'.gif')
    assert.notEqual(run(file,'random'),name)
  }
  run(file,'restore')
  assert.equal(read(),'old.gif')
})
test('dots skips redundant writes and repairs stale assets',t=>{
  const file=setup(t,'{"profiles":{"defaults":{}}}')
  run(file,'dots')
  const defaults=JSON.parse(fs.readFileSync(file)).profiles.defaults
  const asset=defaults.backgroundImage
  assert.equal(defaults.backgroundImageOpacity,.65)
  const epoch = new Date('2020-01-01')
  for(const f of [asset,file]) fs.utimesSync(f,epoch,epoch)
  run(file,'dots')
  for(const f of [asset,file]) assert.equal(fs.statSync(f).mtimeMs,epoch.getTime())
  const bytes=fs.readFileSync(asset)
  fs.writeFileSync(asset,Buffer.alloc(bytes.length))
  run(file,'dots')
  assert.deepEqual(fs.readFileSync(asset),bytes)
})
test('lite stays below 1/20 of the standard GIF',t=>{
  const file=setup(t,'{"profiles":{"defaults":{}}}')
  run(file,'lite')
  const asset=JSON.parse(fs.readFileSync(file)).profiles.defaults.backgroundImage
  assert.ok(fs.statSync(asset).size*20 <= fs.statSync(path.join(__dirname,'orbit.gif')).size)
  run(file,'restore')
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).profiles.defaults,{})
})
test('celebrate only actual successful pushes',()=>{
  for(const flag of [' ','*','+','=','!','-'])
    assert.equal(run.updated(0,'To origin\n'+flag+'\tref:ref\tmsg',[]),' *+'.includes(flag))
  for(const option of ['-n','--dry-run','--porcelain'])
    assert.equal(run.updated(0,'*\tref',[option]),false)
  assert.equal(run.updated(1,'*\tref',[]),false)
})
const parse = text => require('jsonc-parser').parse(text,[],{allowTrailingComma:true})
function setup(t,source) {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'orbit-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const file = path.join(dir,'settings.json')
  fs.writeFileSync(file,source)
  return file
}
for (const defaults of ['{}','{"backgroundImage":"jelly.gif","backgroundImageOpacity":0.7,}']) {
  test('drift > focus > restore '+defaults,t=>{
    const source = '// keep\n{"profiles":{"defaults":'+defaults+',"list":[]},"other":1}'
    const file = setup(t,source)
    const read = ()=>fs.readFileSync(file,'utf8')
    run(file,'drift')
    assert.match(parse(read()).profiles.defaults.backgroundImage,/orbit\.gif$/)
    run(file,'focus','0.25')
    assert.equal(parse(read()).profiles.defaults.backgroundImageOpacity,.25)
    fs.writeFileSync(file,read().replace(/"other":\s*1/,'"other":2'))
    assert.equal(parse(read()).other,2)
    run(file,'restore')
    assert.match(read(),/keep/)
    assert.deepEqual(parse(read()),parse(source.replace('"other":1','"other":2')))
  })
}
test('reject malformed settings and invalid opacity',t=>{
  for(const source of ['{','{"profiles":{"defaults":{}}}']) {
    const file = setup(t,source)
    assert.throws(()=>run(file,'drift','2'))
    assert.equal(fs.readFileSync(file,'utf8'),source)
  }
})

test('version needs no settings and missing settings show a recovery command',()=>{
  const cli=(...args)=>require('node:child_process').spawnSync(process.execPath,[require.resolve('./orbit'),...args],{encoding:'utf8'})
  for(const flag of ['--version','-v','version']){
    const result=cli(flag)
    assert.equal(result.status,0)
    assert.equal(result.stdout.trim(),require('./package.json').version)
  }
  const missing=cli('status','--settings',path.join(__filename,'missing.json'),'--json')
  assert.equal(missing.status,1)
  assert.match(JSON.parse(missing.stderr).error,/--settings/)
})
