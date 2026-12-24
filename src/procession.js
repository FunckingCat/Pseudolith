import { stream } from './score.js'

const {min,max,sin,cos} = Math

// A district can be read lengthways as a procession, or by descending
// through the terraces. Each stop is the actual relief on the linked leaf.
export function procession(c,book,page,w,h,progress,phase,parallax,specimen,word) {
  const {links,direction,spine,seed} = page
  const {ink,dye,foil,paper,hand,imprint} = book
  const vertical = hand===1 || (hand===3 && imprint%2===1) || w<h*.83
  const unit=min(w,h), length=vertical ? h : w, width=vertical ? w : h
  const flip=hand===2 ? -1 : direction
  const scale=unit*(.26+.26*book.bend)
  const spacing=max(length*.53,scale*1.14)
  const travel=progress*(links.length-1)
  const step=Math.floor(travel), fraction=travel-step
  const cursor=step+fraction*fraction*(3-2*fraction)
  const r=stream(seed)
  const screen = (along,across)=> vertical ? [across,along] : [along,across]
  const anchor = i => {
    const arm=spine[i%spine.length]
    const [,v]=arm.at(-1)
    const depth=.65+.35*cos((cursor-i)*.94)
    const along=length*.5+flip*(i-cursor)*spacing
    const across=width*(.48+v*.19+.08*sin(i*1.32+page.tilt+progress))
    return {along,across,depth}
  }
  c.save()
  c.fillStyle=paper; c.fillRect(0,0,w,h)
  const sky=c.createLinearGradient(0,0,vertical ? w : 0,vertical ? 0 : h)
  sky.addColorStop(0,paper); sky.addColorStop(.64,book.haze);sky.addColorStop(1,paper)
  c.fillStyle=sky; c.globalAlpha=.33; c.fillRect(0,0,w,h); c.globalAlpha=1

  // Distant fragments traverse the window much more slowly than the route.
  for(let i=0;i<links.length+3;i++) {
    const dest=links[i%links.length]
    const lengthwise=length*(i*.31-.46-progress*.81)
    const radial=width*(.23+.6*r())
    const [x,y]=screen(lengthwise,radial)
    const d=unit*(.31+.51*r())
    c.globalAlpha=.095+r()*.082
    if (x+d>0 && x-d<w && y+d>0 && y-d<h) {
      specimen(dest,x-d/2-parallax[0],y-d/2-parallax[1],d,d,0,0,true)
    }
  }
  c.globalAlpha=1
  const tracks=links.map((_,i)=>anchor(i))
  for(let i=1;i<tracks.length;i++) {
    const a=tracks[i-1],b=tracks[i]
    for(let j=0;j<(vertical ? 5 : 2);j++) {
      const shift=(j-2)*unit*.014
      const path=new Path2D()
      path.moveTo(...screen(a.along,a.across+shift))
      const middle=(a.along+b.along)/2
      if (vertical) {
        path.lineTo(...screen(middle+shift,a.across+shift))
        path.lineTo(...screen(middle+shift,b.across+shift))
        path.lineTo(...screen(b.along,b.across+shift))
      } else {
        const sag=width*(.19+book.spread*.26)
        path.bezierCurveTo(...screen(middle,a.across+sag),...screen(middle,b.across+sag),...screen(b.along,b.across+shift))
      }
      c.strokeStyle=j ? dye : ink; c.lineWidth=j ? .9 : 2.4; c.stroke(path)
      c.save(); c.setLineDash([2,19]); c.lineDashOffset=-phase*20
      c.lineWidth=4; c.strokeStyle=foil; c.stroke(path); c.restore()
    }
  }
  let focus
  const index=links.map((dest,i)=>{
    const {along,across,depth}=tracks[i]
    const [x,y]=screen(along,across)
    const d=scale*(.44+depth*1.17)
    const near=i===Math.round(cursor)
    if (x+d>0 && x-d<w && y+d>0 && y-d<h) {
      const zoom=parallax.map(v=>v*depth)
      c.save()
      c.globalAlpha=near ? 1 : .65
      if (near && vertical) {
        c.save()
        c.translate(x,y+d*.17)
        for (let j=0;j<4;j++) {
          const span=d*(.42+.049*j)
          c.fillStyle=j%2 ? paper : ink
          c.beginPath(); c.moveTo(-span,0); c.lineTo(0,d*.12); c.lineTo(span,0)
          c.lineTo(span,d*.021); c.lineTo(0,d*.146); c.lineTo(-span,d*.021); c.fill()
          c.translate(0,d*.022)
        }
        c.restore()
      }
      specimen(dest,x-d/2+zoom[0],y-d/2+zoom[1],d,d,0,0,true)
      c.restore()
    }
    if (near) focus=dest
    // When the stop is in sight, attach its seal to the relief. Beyond the
    // viewport, it stays on the connecting wire in the direction of travel.
    const distance=Math.abs(i-cursor)
    const f=(i+.5)/links.length
    const pad=unit*.115
    const cross=across+(across>width*.5 ? -1 : 1)*d*.32
    const off=along<0 ? pad : length-pad
    const k=min(1,max(0,distance-.34))
    const away=width*(.14+.72*f)
    const [u,v]=screen(along*(1-k)+off*k,cross*(1-k)+away*k)
    const below = u<w*.49 ? max(v,unit*.29) : v
    const hit = min(d*.72,spacing*.89)
    const left=max(0,x-hit*.5), top=max(0,y-hit*.5)
    const region={x:left,y:top,w:min(w,x+hit*.5)-left,h:min(h,y+hit*.5)-top}
    return [u,below,region.w>44 && region.h>44 ? region : null]
  })
  const name=focus
  const size=min(unit*.085,46)
  word(name,unit*.068,unit*.118,size,ink,3+book.pages[name].seed%3,w*.47)
  c.fillStyle=dye; c.fillRect(unit*.07,unit*.185,unit*.17,2)

  c.restore()
  return index
}
