import {stream} from '../base.js'

// A loose facing sheet: the punches that cut the name let the pleats
// shine through. The opposite edge is left irregular by the same die.
export function stencil(book,script,id) {
  const sheet=document.createElement('canvas'), name=book.vocabulary[id]
  const r=stream(book.pages[0].seed^0x5ee7), width=1240, height=800
  sheet.width=width;sheet.height=height;sheet.className='stencil'
  const c=sheet.getContext('2d'), n=name.length, step=width/n
  const tilt=(r()-.5)*.37, bias=r()*.19, clean=r()<.5
  const notches=r()>.5
  c.beginPath();c.moveTo(0,0)
  const holes=[]
  for(const [i,mark] of name.entries()) {
    const x=(i+.5)*step, cut=height*(.36+bias+tilt*(x/width-.5)+.23*(mark%7)/6)
    const y=Math.min(height,cut)*(notches && i%2 ? .54 : .91), h=Math.min(step,y*.81)
    c.lineTo(i*step,y)
    if(clean) c.lineTo(x,y-h*.13)
    else c.quadraticCurveTo(x,y-h*.4,x+step*.25,y)
    c.lineTo((i+1)*step,y)
    holes.push([mark,x,y-h*.63,h*.93])
  }
  c.lineTo(width,0);c.closePath();c.clip()
  const wash=c.createLinearGradient(0,0,0,height)
  const stock=book.pen<.37 ? book.paper : book.ink
  const dye=book.orbit>.52 ? book.dye : book.foil
  wash.addColorStop(0,stock);wash.addColorStop(.052,stock)
  wash.addColorStop(.054,dye);wash.addColorStop(.074,stock)
  wash.addColorStop(.98,book.spread>.55 ? dye : stock)
  c.fillStyle=wash;c.fillRect(0,0,width,height)
  c.fillStyle=dye
  for (let i=0;i<n;i++) {
    const x=i*step
    c.fillRect(x+step*.1,81,step*.8,6+name[i]%8)
    if(book.bend>.55) c.fillRect(x+step*.1,103,step*(.08+name[i]%7*.09),9)
  }
  c.globalCompositeOperation='destination-out'
  for(const hole of holes) script.sign(...hole,'black',1,c)
  for(let i=12;i<width;i+=17) c.fillRect(i,23,10,5)
  return sheet
}
