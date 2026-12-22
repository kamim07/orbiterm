const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const run = require('./orbit')
test('discoveries use two bytes and handle duplicates',t=>{
  const dir = path.dirname(setup(t,'{}'))
  const discover = roll=>run.atlas(run.draw(roll),dir)
  assert.equal(discover(99),true)
  assert.equal(discover(99),false)
  assert.equal(discover(0),true)
  assert.equal(fs.statSync(path.join(dir,'sky.bin')).size,2)
  const list = run.atlas(null,dir)
  assert.match(list[0],/Ice/)
  assert.match(list[9],/royalty/)
  assert.equal(list.filter(x=>x.includes('???')).length,8)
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
test('100 rolls match the advertised odds',()=>{
  const counts = new Map()
  for(let i=0;i<100;i++){
    const name = run.draw(i)[3]
    counts.set(name,(counts.get(name)||0)+1)
  }
  assert.deepEqual([...counts.values()],[22,18,15,12,10,8,6,5,3,1])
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
