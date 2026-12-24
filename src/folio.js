import { passages,branches,bridge } from './passage.js'
import { writing } from './script.js'
import { nacre } from './nacre.js'
import { strata } from './strata.js'
import { stream } from './score.js'

const {PI,sin,cos,min,max,hypot,atan2} = Math

// A folio, its section through the material and its index are three views
// into the same branch. The index previews actual destinations, never samples.
export function folio(c,book) {
  const {pages,paper,ink,dye,foil,hand,orbit,pen,spread} = book
  const {sign,word,opening,arc} = writing(c,book)
  const previews = new Map()
  const paths = pages.map(passages)
  const form = id => book.printed || (pages[id].use+hand)%5===0 ? strata : nacre
  function specimen(id,x,y,w,h,t,phase,thumbnail=false) {
    const page = pages[id]
    page.cut ??= opening(id)
    c.save()
    c.translate(x,y)
    if (thumbnail) {
      if (!previews.has(id)) {
        const tile=document.createElement('canvas')
        tile.width=tile.height=320
        form(id)(tile.getContext('2d'),book,id,320,320,0,0)
        previews.set(id,tile)
      }
      const side=min(w,h)
      c.drawImage(previews.get(id),(w-side)/2,(h-side)/2,side,side)
    } else form(id)(c,book,id,w,h,t,phase)
    c.restore()
  }

  function paint(id,w,h,t,phase=0,parallax=[0,0],selected=-1) {
    const page=pages[id], {links,district,axis,direction,depth}=page
    const r=stream(page.seed), unit=min(w,h), narrow=w<h*1.04
    const pad=max(20,unit*(.048+.036*pen))
    const [dx,dy]=parallax.map(n=>n*unit*.045)
    const travel=min(1,t*1.72)
    const spreadTime=max(0,min(1,(t-.08)*2.65))
    const bloom=spreadTime**2*(3-2*spreadTime)
    const slip=max(0,(t-.69)/.31)*h
    const across=hand===2 || orbit>.67
    const high=hand===1 && !narrow
    const centered=hand===0 || page.use===0 || page.joints.length===1
    const lateral=!centered && !narrow && (hand===1 || !across)
    const count=3+page.seed%3
    const line=min(unit*.035,25)
    const main=min(unit*.17,w*(narrow ? .69 : .39)/count)
    const bias=direction*(1-travel)*unit*.07
    const x0=narrow || centered ? w*.5 : w*(direction>0 ? .66 : .34)
    const posX=x0+(w*axis-x0)*travel
    const posY=h*(narrow ? .5 : centered ? .51 : .47)+sin(travel*PI)*h*.05
    const width=w*(narrow ? .97 : centered ? .81 : lateral ? .53 : .56)*(1+travel*.48)
    const height=h*(narrow ? .51 : centered ? .54 : .76)*(1+travel*.43)
    const titleX=narrow ? pad : direction>0 ? pad : w-pad-min(w*.295,main*count)
    const titleY=narrow ? pad+main*.65 : h*(.26+.083*r())
    c.fillStyle=paper; c.fillRect(0,0,w,h)
    c.save()
    c.translate(0,-slip*.78)
    // The watermark is the last institution, in a plane behind the work.
    if (depth || book.printed) {
      const glyph = page.parent ?? district
      sign(glyph,posX-bias*2-dx,posY-dy,unit*(.47+spread*.63+travel*.32),ink,.045+.035*travel)
    }
    if (slip<h) {
      const shrink=1-.74*bloom
      c.globalAlpha=1-.22*bloom
      specimen(id,posX-width*shrink/2+dx,posY-height*shrink/2+dy,width*shrink,height*shrink,travel,phase)
    }
    c.restore()
    c.save()
    c.translate(0,-slip-travel*h*.94)
    if (centered) {
      const size=min(main*.84,unit*.087)
      arc(id,w*.5,h*.48,unit*.42,h*.246,size,ink,count)
      word(district+9,w*.5-line*1.6,h*.788,line,ink,3)
    } else {
      const mark=narrow ? 28 : unit*.062
      const margin = !narrow && direction<0 ? w-pad-mark : pad+mark*.5
      if (!narrow) {
        sign(district,margin,pad+mark*.5,mark,ink)
        const offset=direction>0 ? margin+mark : margin-mark-line*3
        word(book.imprint+50,offset,pad+mark*.5,line*.78,ink,3)
      }
      if (high) {
        c.save(); c.translate(titleX+main*.55,titleY); c.rotate(PI/2)
        word(id,0,0,main,ink,count,h*.43); c.restore()
        c.save(); c.translate(titleX+main*1.42,titleY); c.rotate(PI/2)
        word(9+district,0,0,line,ink,3)
        c.fillStyle=dye; c.fillRect(0,line*.82,h*.33,2); c.restore()
      } else {
        const y=titleY+main*.9
        const extent=word(id,titleX,titleY,main,ink,count,narrow ? w-2*pad-45 : w*.31)
        const subX=hand===2 ? titleX+max(0,extent-line*3) : titleX
        word(district+11,subX,y,line,ink,3)
        if (!narrow) {
          const detail = min(unit*.026,w*.022)
          const length = min(extent,w*.245)
          const start = hand===2 ? titleX+extent-length : titleX
          c.fillStyle=ink;c.fillRect(start,h*.567,length,1)
          const first=word(id+27,start,h*.625,detail,ink,4,length*.52)
          word(id+42,start+first+detail*.72,h*.625,detail,ink,2,length*.32)
        }
        if (book.printed) {
          c.fillStyle=dye; c.fillRect(titleX,y+line,extent,unit*.009)
          c.fillStyle=foil; c.fillRect(titleX,y+line+unit*.013,extent*.32,unit*.004)
        }
      }
      if (narrow) sign(district,w-pad-16,titleY,32,ink)
    }
    c.restore()

    const places=bloom ? branches(page,paths[id],w,h,travel,posX,posY) : []
    const root = [posX+dx,posY+dy-slip*.78]
    const guides=[]
    if (bloom && slip<h) {
      c.save()
      c.globalAlpha=bloom
      for (const [j,tip] of paths[id].entries()) {
        const [u,v] = places[j]
        const x = posX+(u-posX)*bloom, y = posY+(v-posY)*bloom-slip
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
        word(name,pad,h*.08-slip,line,ink,3+pages[name].seed%3)
      }
      c.restore()
    }
    const rows=narrow ? Math.ceil(links.length/2) : links.length>4 ? 2 : 1
    const cols=Math.ceil(links.length/rows)
    const stepX=(w-2*pad)/cols, stepY=(h*.72)/rows
    const index = links.map((dest,j)=>{
      const col=j%cols, row=Math.floor(j/cols)
      const x = pad+stepX*(col+.5)
      const y = h*.18+stepY*(row+.5)
      if (slip>0) {
        c.save()
        c.translate(0,h-slip)
        if (!j) {
          c.fillStyle=paper;c.fillRect(0,0,w,h)
          word(id,pad,h*.092,min(37,unit*.055),ink,count)
          c.fillStyle=ink;c.fillRect(pad,h*.159,w-2*pad,1)
        }
        const size=min(stepX*.86,stepY*.67)
        specimen(dest,x-size/2+dx*.38,y-size*.77,size,size,0,0,true)
        const font=min(stepX*.12,stepY*.11,25)
        word(dest,x-font*1.78,y+stepY*.135,font,ink,3+pages[dest].seed%3,font*3.56)
        c.restore()
      }
      return [x,y+stepY*.34,{x:x-stepX*.48,y:y-stepY*.49,w:stepX*.96,h:stepY*.95}]
    })
    return links.map((target,j)=>{
      const f=(j+.5)/links.length
      const theta=PI*(f*1.18-.09)+page.tilt*.11
      let x = w*(.06+.88*f), y = h-pad-max(28,.055*unit)
      if (centered) {
        x=w*.5+w*.406*cos(theta); y=h*.55+h*.34*sin(theta)
      } else if (lateral) {
        x=direction>0 ? w-pad-unit*.042 : pad+unit*.042
        y=h*(.08+.84*f)
      } else if (narrow && links.length>4) {
        x=w*(.16+.34*(j%3)); y=h*(j<3 ? .78 : .9)
      }
      const [u,v]=places[j] || [x,y], tip=paths[id][j]
      const offset=unit*.13
      const thetaOut=atan2(v-posY,u-posX)
      x+=(u+offset*cos(thetaOut)-x)*bloom
      y+=(v+offset*sin(thetaOut)-y)*bloom
      const [toX,toY,cell]=index[j]
      x+=(toX-x)*slip/h; y+=(toY-y)*slip/h
      const guide = bloom>.6 && !slip ? guides[j] : f=>[x+(posX-x)*f,y+(posY-y)*f]
      const side=unit*.205
      const hit = bloom===1 && slip===0 ? {x:u-side/2,y:v-side/2,w:side,h:side} : null
      return [x,y,{cell:t>.997 ? cell : hit,guide,tip}]
    })
  }
  return {paint,opening}
}
