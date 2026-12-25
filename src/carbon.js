import {stream} from './score.js'

// A carbon copy takes ink only where a rippled comb crosses a moving pad.
// A reply strikes the same word again with displaced teeth and a new ink.
function matrix(book,id,word) {
  const r=stream(book.pages[id].seed^0x26c0)
  const w=1080,h=820, c=new OffscreenCanvas(w,h).getContext('2d')
  const image=word(id,280), angle=(r()-.5)*Math.PI
  const teeth=1+Math.floor(r()**2*16), wave=2+Math.floor(10*r())
  const slant=(r()-.5)*.81, drift=r()*240, breakage=.04+.37*r()
  const frequency=1+Math.floor(r()**3*16), pressure=.5+r()*.4
  const width=380+r()*620,height=170+540*r(), signature=r()<.5
  c.translate(w*.5,h*.5);c.rotate(angle)
  for(let i=0;i<teeth;i++) {
    const offset=(i+.5)/teeth-.5
    c.save();c.translate(width*slant*offset,h*offset*.99)
    c.transform(1,slant*.36,0,1,0,0)
    c.globalAlpha=pressure
    for(let n=0;n<3;n++) c.drawImage(image,-width/2+n*3,-height/teeth*.64,width,height/teeth*1.28)
    c.restore()
  }
  c.resetTransform();c.globalCompositeOperation='source-in'
  c.fillStyle=[book.dye,book.foil,book.ink][Math.floor(r()*3)];c.fillRect(0,0,w,h)
  c.globalCompositeOperation='source-over'
  const copy=c.canvas.transferToImageBitmap()
  const rows=50+Math.floor(100*r()),step=h/rows
  for(let i=0;i<rows;i++) {
    const y=i*step
    if(r()<breakage*.41) continue
    const x=drift*Math.sin(y/h*wave+angle)+slant*(y-h/2)+65*(r()-.5)*breakage
    c.drawImage(copy,0,y,w,step,x,y,w,step+.4)
    if (signature && i%frequency===0) {
      c.globalAlpha=.6
      c.drawImage(copy,0,y,w,step,x-61,y+16,w,step)
      c.globalAlpha=1
    }
  }
  copy.close()
  return c.canvas.transferToImageBitmap()
}

const copies=new WeakMap()
export function carbon(c,book,id,w,h,time,mouse,word) {
  if(!copies.has(book)) copies.set(book,new Map())
  const cache=copies.get(book)
  if(!cache.has(id)) cache.set(id,matrix(book,id,word))
  const t=time*.47+id*3
  c.save()
  c.translate((.5+.029*Math.sin(t)+mouse[0]*.05)*w,(.5+.024*Math.cos(t*.7)+mouse[1]*.03)*h)
  c.rotate(.05*Math.cos(t+2))
  c.drawImage(cache.get(id),-w*.56,-h*.56,w*1.12,h*1.12)
  c.restore()
}
