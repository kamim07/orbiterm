const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const run = require('./orbit')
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
