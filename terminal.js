// Draw the same indexed pixel strips used by the Windows overlay directly in a TTY.
const fs = require('node:fs')
const path = require('node:path')
const {inflateSync} = require('node:zlib')
// effects.py and pounce.py emit unfiltered 8-bit palette PNGs with transparent index zero.
function load(id) {
  if(!/^(commit|error|[0-9]|1[0-4])$/.test(String(id))) throw Error('Unknown effect')
  const buf=fs.readFileSync(path.join(__dirname,'effects',id+'.png'))
  const [W,H,frames]=id==='error'?[250,140,95]:[144,72,id==='commit'?12:48]
  const stride=W+1
  if(buf[24]!==8 || buf[25]!==3 || buf.readUInt32BE(16)!==W || buf.readUInt32BE(20)!==frames*H)
    throw Error('Unexpected sprite format. Rebuild with effects.py or pounce.py.')
  const palette=[],parts=[]
  for(let p=8;p<buf.length;) {
    const size=buf.readUInt32BE(p), tag=buf.toString('ascii',p+4,p+8)
    const data=buf.subarray(p+8,p+8+size)
    if(tag==='PLTE') for(let j=0;j<size;j+=3) palette.push([...data.subarray(j,j+3)])
    if(tag==='IDAT') parts.push(data)
    p+=size+12
  }
  const pixels=inflateSync(Buffer.concat(parts),{maxOutputLength:frames*H*stride})
  if(pixels.length!==frames*H*stride) throw Error('Incomplete sprite')
  for(let p=0;p<pixels.length;p+=stride) if(pixels[p]) throw Error('Unexpected PNG filter')
  return {pixels,palette,W,H,frames}
}

// A half-block encodes two independently colored pixels on non-SIXEL terminals.
function blocks({pixels,palette,W,H,frames},cols,rows) {
  const stride=W+1
  const step=Math.max(Math.ceil(H/(2*rows)),Math.ceil(W/(cols-1)))
  let s=''
  for(let y=0;y<H;y+=step*2) {
    for(let x=0;x<W;x+=step) {
      const p=(Math.floor(frames/2)*H+y)*stride+1+x
      const a=pixels[p],b=y+step<H?pixels[p+stride*step]:0
      if(!a&&!b) {s+=' ';continue}
      s+='\x1b[38;2;'+palette[a||b].join(';')
      if(a&&b) s+=';48;2;'+palette[b].join(';')
      s+=(a?'m▀':'m▄')+'\x1b[0m'
    }
    s+='\n'
  }
  return s
}

function demo(ids,useBlocks=false,out=process.stdout,play=require('./auto').play) {
  if(!out.isTTY) throw Error('Run the demo in an interactive terminal without redirection.')
  if(!useBlocks) {
    try { if(play(ids)) return } catch { /* no local compiler */ }
  }
  // A background writer would race the next prompt. Emit a single still instead.
  if(out.columns<16 || out.rows<6) throw Error('Please enlarge the terminal to at least 16 × 6.')
  out.write(blocks(load(ids[0]),out.columns,Math.min(10,Math.floor(out.rows/3))))
}
module.exports={demo}
