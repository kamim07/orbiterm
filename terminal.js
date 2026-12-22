// Draw the same indexed pixel strips used by the Windows overlay directly in a TTY.
const fs = require('node:fs')
const path = require('node:path')
const {inflateSync} = require('node:zlib')
const {once} = require('node:events')
const {setTimeout: delay} = require('node:timers/promises')

const W=144, H=72, stride=W+1
const at=(row,col)=>'\x1b['+row+';'+col+'H'
const enter='\x1b[?1049h\x1b[?25l'
const leave='\x1b[0m\x1b[?25h\x1b[?1049l'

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

function sixel(sprite,frame,scale) {
  const {pixels,palette}=sprite
  const width=W*scale, height=H*scale
  let text='\x1bP0;1;0q"1;1;'+width+';'+height
  const defined=new Set()
  for(let y=0;y<height;y+=6) {
    const planes=new Map()
    for(let bit=0;bit<6;bit++) {
      const row=(frame*H+Math.floor((y+bit)/scale))*stride+1
      for(let x=0;x<W;x++) {
        const c=pixels[row+x]
        if(!c) continue
        if(!planes.has(c)) planes.set(c,new Uint8Array(W))
        planes.get(c)[x]|=1<<bit
      }
    }
    for(const [c,line] of planes) {
      text+='$#'+c
      if(!defined.has(c)) {
        text+=';2;'+palette[c].map(n=>Math.round(n*100/255)).join(';')
        defined.add(c)
      }
      for(let i=0,j;i<W;i=j) {
        j=i+1
        while(j<W && line[i]===line[j]) j++
        if(j===W && !line[i]) break
        const n=(j-i)*scale, ch=String.fromCharCode(63+line[i])
        text+=n>3?'!'+n+ch:ch.repeat(n)
      }
    }
    if(y+6<height) text+='-'
  }
  return text+'\x1b\\'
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

function paint(sprite,i,cols,rows,graphics) {
  if(cols<16 || rows<6) throw Error('Please enlarge the terminal to at least 16 × 6.')
  const scale=Math.min(4,Math.floor(cols*8/W),Math.floor((rows-2)*16/H),Math.max(1,Math.round(cols/50)))
  let image
  if(graphics && scale>=1) {
    const t=i/(sprite.frames-1)
    const track=sprite.id==='commit' ? .26 : sprite.id===10 ? .53 : sprite.id===14 ? .68 : 1-t
    const col=1+Math.round(Math.max(0,cols-Math.ceil(W*scale/8)-1)*track)
    const row=1+Math.floor((rows-Math.ceil(H*scale/16))*.44)
    image=at(row,col)+sixel(sprite,i,scale)
  } else image=blocks(sprite,i,cols,rows)
  return '\x1b[?2026h\x1b[H\x1b[2J'+image+'\x1b[?2026l'
}

async function demo(ids, useBlocks=false, out=process.stdout) {
  if(!out.isTTY) throw Error('Run the demo in an interactive terminal without redirection.')
  const graphics=!!process.env.WT_SESSION && !useBlocks
  let stop=false
  const interrupt=()=>{stop=true}
  process.on('SIGINT',interrupt)
  try {
    out.write(enter)
    for(const id of ids) {
      if(stop) break
      const sprite=load(id), start=performance.now()
      for(let i=0;i<sprite.frames && !stop;i++) {
        const output=paint(sprite,i,out.columns,out.rows,graphics)
        if(!out.write(output)) await once(out,'drain')
        await delay(Math.max(0,start+(i+1)*sprite.ms-performance.now()))
      }
    }
  } finally {
    process.off('SIGINT',interrupt)
    out.write(leave)
  }
}
module.exports={load,sixel,paint,demo,enter,leave}
