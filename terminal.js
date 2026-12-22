// Draw the same indexed pixel strips used by the Windows overlay directly in a TTY.
const fs = require('node:fs')
const path = require('node:path')
const {inflateSync} = require('node:zlib')
const {once} = require('node:events')
const {setTimeout: delay} = require('node:timers/promises')

const W=144, H=72, stride=W+1
const at=(row,col)=>'\x1b8'+(row>1?'\x1b['+(row-1)+'B':'')+'\x1b['+col+'G'

// effects.py emits unfiltered 8-bit palette PNGs with transparent index zero.
function load(id) {
  if(!/^(commit|[0-9]|1[0-4])$/.test(String(id))) throw Error('Unknown effect')
  const buf=fs.readFileSync(path.join(__dirname,'effects',id+'.png'))
  const frames=id==='commit'?12:48
  if(buf[24]!==8 || buf[25]!==3 || buf.readUInt32BE(16)!==W || buf.readUInt32BE(20)!==frames*H)
    throw Error('Unexpected sprite format. Rebuild with effects.py.')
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
  return {id,pixels,palette,frames,ms:id==='commit'?60:40}
}

// A half-block encodes two independently colored pixels on non-SIXEL terminals.
function blocks(sprite,frame,cols,rows) {
  const {pixels,palette}=sprite
  const t=frame/(sprite.frames-1)
  const moving=![10,14,'commit'].includes(sprite.id)
  const step=Math.max(1,Math.ceil(H/(2*rows)),Math.ceil(W/(cols-1)))
  const x0=Math.floor((cols-1-W/step)*(moving?1-t:.5))
  const y0=Math.floor((rows-H/(2*step))*.5)
  let s=''
  for(let y=0;y<H;y+=step*2) {
    const row=y0+y/(2*step)+1
    if(row<1 || row>rows) continue
    for(let x=0;x<W;x+=step) {
      const col=x0+x/step+1
      if(col<1 || col>=cols) continue
      const p=(frame*H+y)*stride+1+x
      const a=pixels[p],b=y+step<H?pixels[p+stride*step]:0
      if(!a&&!b) continue
      s+=at(row,col)+'\x1b[0;38;2;'+palette[a||b].join(';')
      if(a&&b) s+=';48;2;'+palette[b].join(';')
      s+=a?'m▀':'m▄'
    }
  }
  return s+'\x1b[0m'
}

async function demo(ids,useBlocks=false,out=process.stdout,play=require('./auto').play) {
  if(!out.isTTY) throw Error('Run the demo in an interactive terminal without redirection.')
  let stop=false,clear=''
  const interrupt=()=>{stop=true}
  const {columns:cols,rows:height}=out
  const rows=Math.min(8,Math.max(2,Math.floor(height/3)))
  process.on('SIGINT',interrupt)
  try {
    for(const id of ids) {
      if(stop) break
      if(!useBlocks) {
        try { if(await play(id,true)) continue } catch { /* no local compiler */ }
        useBlocks=true
      }
      if(cols<16 || height<6) throw Error('Please enlarge the terminal to at least 16 × 6.')
      const sprite=load(id)
      if(!clear) {
        // Reserve only new lines below the command, then save their origin.
        out.write('\r\n'.repeat(rows-1)+'\x1b['+(rows-1)+'F\x1b7\x1b[?25l')
        clear='\x1b8\x1b[2K'+('\x1b[1E\x1b[2K').repeat(rows-1)+'\x1b8'
      }
      const start=performance.now()
      for(let i=0;i<sprite.frames && !stop;i++) {
        if(cols!==out.columns || height!==out.rows) return
        if(!out.write(clear+blocks(sprite,i,cols,rows)+'\x1b8')) await once(out,'drain')
        await delay(Math.max(0,start+(i+1)*sprite.ms-performance.now()))
      }
    }
  } finally {
    process.off('SIGINT',interrupt)
    if(clear) out.write((cols===out.columns && height===out.rows?clear:'\r\n')+'\x1b[0m\x1b[?25h')
  }
}
module.exports={demo}
