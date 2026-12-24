import { works } from './works.js'
import { concordance } from './concordance.js'
import { publication } from './publication.js'
import { settlement, stations } from './settlement.js'
import { procession } from './procession.js'
import { passages,branches,bridge } from './passage.js'
import { writing } from './script.js'
import { nacre } from './nacre.js'
import { strata } from './strata.js'

const {PI,sin,cos,min,max,hypot,atan2} = Math

// A folio, its unfolded branches and the long view show the same places.
// A preview is always generated from the destination, never a stand-in.
export function folio(c,book) {
  const {pages,paper,ink,hand} = book
  const script=writing(c,book)
  const {word,opening}=script
  const previews = new Map()
  const paths = pages.map(passages)
  const stops = new Map()
  // A world has one material; crossing a link never swaps between the old
  // relief and shell generators. A live site alternates plants and dispatches.
  const form = id => {
    const page=pages[id]
    const live=page.depth ? page.use%2===0 : book.imprint%3!==1
    return live ? works : book.printed ? strata : nacre
  }
  function specimen(id,x,y,w,h,t,phase,thumbnail=false) {
    const page = pages[id]
    page.cut ??= opening(id)
    c.save()
    c.translate(x,y)
    if (thumbnail) {
      if (!previews.has(id)) {
        const tile=document.createElement('canvas')
        tile.width=tile.height=320
        const ctx=tile.getContext('2d')
        form(id)(ctx,book,id,320,320,0,0,writing(ctx,book))
        previews.set(id,tile)
      }
      const side=min(w,h)
      c.drawImage(previews.get(id),(w-side)/2,(h-side)/2,side,side)
    } else form(id)(c,book,id,w,h,t,phase,script)
    c.restore()
  }

  const leaf=publication(c,book,script,specimen)
  function paint(id,w,h,t,phase=0,parallax=[0,0],selected=-1) {
    const page=pages[id], {links,axis,direction,flow}=page
    const unit=min(w,h), narrow=w<h*1.04
    const pad=max(20,unit*.057), line=min(unit*.035,25)
    const [dx,dy]=parallax.map(n=>n*unit*.045)
    const position=t*(flow.length-1)
    const travel=min(1,position)
    const spreads=flow.indexOf('fork')
    const spreadTime=max(0,min(1,position-spreads+1))
    const bloom=spreadTime**2*(3-2*spreadTime)
    const posX = w*axis, posY = h*.5
    const stage = min(flow.length-2,Math.floor(position))
    const network = page.spine.length>=links.length+2
    c.fillStyle=paper;c.fillRect(0,0,w,h)
    let sites=[]
    const middle = position-spreads
    const fork = max(0,1-Math.abs(middle))
    const sweep = hand===2 && !narrow
    // Text advances in page-sized measures. The direction of reading
    // determines whether leaves are pulled up or turned across the screen.
    let illustration, margin
    const refs=new Map()
    for (const i of [stage,stage+1]) {
      const part=flow[i]
      if (part==='fork' || part==='walk' || Math.abs(position-i)>=1) continue
      const offset=i-position
      c.save()
      c.translate(sweep ? -offset*w : 0,sweep ? 0 : offset*h)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      if (part==='detail') {
        c.fillStyle=paper;c.fillRect(0,0,w,h)
        const zoom=1.6+.35*sin(position*PI)
        specimen(id,w*(axis-.5*zoom)+dx,h*(.5-.5*zoom)+dy,w*zoom,h*zoom,.72,phase)
      } else {
        const gutter = !narrow && (book.binding===1 || book.binding===4) ? unit*.124 : 0
        if (book.binding===4) c.translate(gutter,0)
        const picture=leaf(id,w-gutter,h,part,Math.abs(offset),phase,[dx,dy],links[selected])
        const left=(book.binding===4 ? gutter : 0)-(sweep ? offset*w : 0)
        const top=sweep ? 0 : offset*h
        for (const [dest,rect] of picture.refs) {
          const x=rect.x+left,y=rect.y+top
          if (x>=0 && y>=0 && x+rect.w<=w && y+rect.h<=h) refs.set(dest,{...rect,x,y})
        }
        if (part && Math.abs(offset)<.43) {
          illustration=picture
          illustration.x+=left
          illustration.y+=top
        }
      }
      c.restore()
    }
    if (fork) {
      c.save()
      const offset=spreads-position
      c.translate(sweep ? -offset*w : 0,sweep ? 0 : offset*h)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      c.fillStyle=paper;c.fillRect(0,0,w,h)
      if (network) {
        const trunks=settlement(c,book,page,posX-dx,posY-dy,unit*.68,phase)
        const key = `${id}/${w}/${h}`
        if (!stops.has(key)) stops.set(key,stations(trunks,paths[id],[posX,posY],w,h,page.tilt*.37,direction))
        sites=stops.get(key)
      }
      const diameter=unit*(.74-.47*spreadTime)
      specimen(id,posX-diameter/2+dx,posY-diameter/2+dy,diameter,diameter,spreadTime,phase)
    }
    const places=fork ? branches(page,paths[id],w,h,travel,posX,posY,sites) : []
    const root = [posX+dx,posY+dy]
    const guides=[]
    if (fork) {
      for (const [j,tip] of paths[id].entries()) {
        const [u,v] = places[j]
        const x = posX+(u-posX)*bloom, y = posY+(v-posY)*bloom
        const extent = min(unit*.34,hypot(u-posX,v-posY)*.86,w*.38)
        const diameter = extent*bloom*(j===selected ? 1.24 : .67+.33*pages[tip.id].scale)
        const z=page.joints[j%page.joints.length].weight
        const front = 1.55-.82*z
        c.globalAlpha = bloom*(selected===-1 || selected===j ? 1 : .44)
        guides[j]=bridge(c,book,tip,root,[x,y],unit*.41,phase)
        specimen(tip.id,x-diameter*.5+dx*front,y-diameter*.5+dy*front,diameter,diameter,0,0,true)
      }
      c.globalAlpha = bloom
      if (!narrow) {
        const name = selected<0 ? id : links[selected]
        word(name,pad,h*.08,line,ink,3+pages[name].seed%3)
      }
      c.restore()
    }
    let index
    const walk=flow.indexOf('walk')
    const last=flow.lastIndexOf('walk')
    const offset=min(0,position-walk)+max(0,position-last)
    const slide=max(0,1-Math.abs(offset))
    if (slide>0) {
      c.save()
      c.translate(sweep ? w*offset : 0,sweep ? 0 : -h*offset)
      index=procession(c,book,page,w,h,max(0,min(1,(position-walk)/(last-walk))),phase,[dx,dy],specimen,word)
      c.restore()
    }
    const vertical=!narrow && (book.binding===1 || book.binding===4)
    if (refs.size && !fork && !slide) {
      margin=concordance(c,book,word,page,w,h,refs,selected,vertical)
    }
    return links.map((target,j)=>{
      const f=(j+.5)/links.length
      let x=w*(.06+.88*f), y=h-unit*.088
      if (narrow && links.length>4) {
        x=w*(.16+.34*(j%3)); y=h-(j<3 ? 1.65 : .55)*min(68,h*.1)
      }
      if (vertical) {
        const right=book.binding===1
        x=right ? w-unit*.068 : unit*.068
        y=h*(.12+.78*f)
      }
      const [u,v]=places[j] || [x,y], tip=paths[id][j]
      const offset=unit*.13
      const thetaOut=atan2(v-posY,u-posX)
      x+=(u+offset*cos(thetaOut)-x)*fork
      y+=(v+offset*sin(thetaOut)-y)*fork
      const [toX,toY,cell]=index?.[j] ?? [x,y,null]
      x+=(toX-x)*slide; y+=(toY-y)*slide
      const guide = fork>.9 ? guides[j] : f=>[x+(posX-x)*f,y+(posY-y)*f]
      const side=unit*.205
      const hit = fork>.99 ? {x:u-side/2,y:v-side/2,w:side,h:side}
        : illustration?.subject===target ? illustration : null
      if (margin) [x,y]=margin[j]
      return [x,y,{cell:slide>.99 ? cell : hit,guide,tip,ref:refs.get(target),margin:margin?.[j]}]
    })
  }
  return {paint,opening}
}
