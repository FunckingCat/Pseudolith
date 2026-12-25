import {stream} from './score.js'

// Read the actual ink at the windward edge of each row. Turbulence carries
// some rows away as filaments and compresses others against the stem.
export function plume(source,book,id) {
  const {width:w,height:h}=source
  const out=document.createElement('canvas'), c=out.getContext('2d')
  out.className=source.className
  out.width=w;out.height=h
  const r=stream(book.pages[id].seed^0xaa4)
  const ink=source.getContext('2d').getImageData(0,0,w,h).data
  const scale=Math.min(w,h), freq=(2+book.orbit*8)/scale
  const wisps=[]
  const density=1+Math.floor(book.pen*5), axis=r()*6
  for(let y=1;y<h;y+=density) {
    let last=false
    for(let x=0;x<w;x+=2) {
      const inside=ink[(y*w+x)*4+3]>125
      if(inside!==last && r()<.65) wisps.push([x,y,.04+r()**3*.49,r()])
      last=inside
    }
  }
  const band=2+Math.floor(10*book.stock)
  function expose(wind) {
    const bend=y=>wind*scale*.075*Math.sin(axis+y*freq)
    c.resetTransform();c.clearRect(0,0,w,h)
    c.translate(w*.08,0);c.scale(.84,1)
    c.lineWidth=scale*.0036
    for(const [x,y,length,heat] of wisps) {
      const d=wind*length*scale
      c.strokeStyle=heat<.4 ? book.foil : heat<.8 ? book.ink : book.dye
      c.globalAlpha=.35+heat*.57
      c.beginPath();c.moveTo(x+bend(y),y)
      c.quadraticCurveTo(x+bend(y)+d*.74,y,x+bend(y)+d,y+d*.17*Math.cos(y*freq*2))
      c.stroke()
    }
    c.globalAlpha=1
    for(let y=0;y<h;y+=band) c.drawImage(source,0,y,w,band,bend(y),y,w,band)
  }
  return {out,expose}
}
