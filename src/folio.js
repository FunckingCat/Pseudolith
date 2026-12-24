import { press } from './press.js'
import { city, hall } from './city.js'
import { relic } from './relic.js'
import { writing } from './script.js'
import { stream } from './score.js'

// A district keeps the same star, even when it appears on another folio.
function observatory(c,book,id,w,h,t,sign) {
  const {pages,basalt,haze,fire,sky} = book
  const page = pages[id], r = stream(pages[page.district].seed)
  const unit = Math.min(w,h)
  c.fillStyle = basalt; c.fillRect(0,0,w,h)
  c.fillStyle = haze
  for (let j=0;j<390;j++) {
    c.globalAlpha = r()
    c.fillRect(r()*w,r()*h,1+r(),1+r())
  }
  c.globalAlpha = 1
  c.save()
  c.translate(w*page.axis,h*(.45+.08*page.scale))
  c.rotate(page.tilt*.48+t*.35)
  const count = 2+page.branches
  for (let j=0;j<count;j++) {
    const radius = unit*(.22+.25*j/count)
    c.lineWidth = j===0 ? 2 : .65
    c.strokeStyle = haze
    c.beginPath(); c.ellipse(0,0,radius*1.35,radius,0,0,Math.PI*2); c.stroke()
    const angle = r()*Math.PI*2+t*(count-j)*.23
    const x = radius*1.35*Math.cos(angle), y = radius*Math.sin(angle)
    c.fillStyle = j%2 ? fire : haze
    c.beginPath(); c.arc(x,y,unit*(r()*.029+.007),0,Math.PI*2); c.fill()
  }
  const radius = unit*(.096+.082*page.scale)
  const globe = c.createRadialGradient(-radius*.6,-radius*.6,0,0,0,radius*1.23)
  globe.addColorStop(0,fire); globe.addColorStop(.52,sky); globe.addColorStop(.93,basalt)
  c.fillStyle = globe
  c.beginPath(); c.arc(0,0,radius,0,Math.PI*2); c.fill()
  c.strokeStyle = fire; c.lineWidth = 1; c.stroke()
  sign(page.district,0,0,radius*.57,fire)
  c.restore()
}

export function folio(c,book) {
  const {pages,paper,ink,dye,fire,basalt,hand,orbit,spread} = book
  const {sign,word,opening,arc} = writing(c,book)

  function plate(use,id,x,y,w,h,t) {
    c.save()
    c.translate(x,y)
    c.beginPath(); c.rect(0,0,w,h); c.clip()
    let landmarks
    if (book.printed && use!=='port') {
      c.fillStyle=book.foil; c.fillRect(0,h*.12,w*.012,h*.63)
      c.fillStyle=dye; c.fillRect(w*.016,h*.07,w*.038,h*.63)
      c.translate(w*.06,0)
      w*=.94
    }
    if (book.printed && use==='port') press(c,book,id,w,h,t,sign)
    else if (use==='sky') observatory(c,book,id,w,h,t,sign)
    else if (use==='hall') {
      const [x,y] = hall(c,book,id,w,h,t,sign,opening(id))
      const subject = pages[id].links.find(j=>pages[j].use==='relic')
      if (subject!==undefined) {
        const size = Math.min(w,h)*(.22+.12*t)
        relic(c,book,subject,x,y-size*.44,size,t,sign)
      }
    } else if (use==='relic') {
      relic(c,book,id,w*.5,h*.5,Math.min(w,h)*.94,t,sign)
    } else if (use==='record') {
      const page = pages[id], size = Math.min(w,h)
      c.fillStyle=ink; c.fillRect(0,0,w,h)
      c.translate(w/2,h*.43)
      c.rotate(page.tilt*.05)
      sign(id,0,0,size*.31,paper)
      c.strokeStyle=dye; c.lineWidth=2
      for (let j=0;j<page.joints.length;j++) {
        c.beginPath(); c.arc(0,0,size*(.22+j*.025),j+t,j+4+t); c.stroke()
      }
      c.fillStyle=paper; c.fillRect(-size*.3,size*.325,size*.6,1)
      word(page.district,-size*.3,size*.386,size*.059,paper,4)
      word(id,size*.1,size*.384,size*.044,paper,4)
    } else landmarks = city(c,book,id,w,h,t,sign)
    c.restore()
    return landmarks
  }

  // Enclosed writing reads around the edge of a single cut-out. Follow its
  // perimeter, allowing a clear cap of paper above the image.
  function surround(id,w,h,t,slots=pages[id].links.length) {
    const page = pages[id], unit = Math.min(w,h)
    const portrait = h>w
    const cx = w*(portrait ? .5 : .41+.18*page.axis)
    const cy = h*(portrait ? .49 : .52)
    const rx = Math.min(.38*w,.52*h), ry = Math.min(.318*h,.49*w)
    const edge = opening(id).map(([x,y])=>[cx+rx*x,cy+ry*y])
    const loop = new Path2D()
    for (const [x,y] of edge) loop.lineTo(x,y)
    loop.closePath()
    c.save()
    c.clip(loop)
    plate(page.use,id,cx-rx,cy-ry,rx*2,ry*2,t)
    c.restore()
    c.lineWidth=unit*.003; c.strokeStyle=ink; c.stroke(loop)
    const count = 3+page.seed%3, step = Math.min(unit*.104,rx*1.35/count)
    arc(id,cx,cy,rx,ry,step,ink,count)
    const y = cy+ry+step*.65
    word(page.district+9,cx-step*1.1,y,step*.42,ink,4)
    return Array.from({length:slots},(_,j)=>{
      const side = j%2 ? 1 : -1
      const row = Math.floor(j/2)
      const y = cy+ry*(row ? .47 : -.28)
      const sideEdge = edge.filter(([x])=>(x-cx)*side>0)
      const nearest = sideEdge.reduce((a,b)=>Math.abs(a[1]-y)<Math.abs(b[1]-y) ? a : b)
      const x = nearest[0]+side*unit*.063
      return [x,y]
    })
  }

  function paint(id,w,h,t) {
    const page = pages[id], {links,use,district,depth} = page
    const unit = Math.min(w,h), narrow = w<h*.94
    const pad = Math.max(19,unit*(.042+book.pen*.045))
    const lift = Math.max(0,(t-.22)/.78)*h
    const wide = !book.printed && ((use==='port' && orbit>.55) || (use==='sky' && orbit<.5))
    const split = w>=h*1.1 && !wide && (book.printed || use!=='port' || spread<.53) && (depth<2 || page.axis>.39)
    const right = page.direction>0
    const inset = hand===1 || hand===3 ? pad : 0
    const pw = split ? w*(.53+.17*page.axis) : w-2*inset
    const ph = split ? h-2*inset : wide ? h : h*(narrow ? .63 : .72)-inset
    const px = split ? right ? w-pw-inset : inset : wide ? 0 : inset
    const py = split ? inset : wide ? 0 : h-ph-inset
    const imageW = wide ? w : pw
    const textX = split && !right ? px+pw+pad : pad
    const textW = split ? w-pw-2*pad-inset : w-2*pad
    const count = 3+page.seed%3
    const title = Math.min(unit*(split ? .15 : .13),(textW-(split ? 0 : 56))/(count*.85))
    const color = wide ? fire : ink
    c.fillStyle = paper; c.fillRect(0,0,w,h)
    c.save()
    c.translate(0,-lift)
    let landmarks
    const enclosed = hand===0
    const category = {port:3,hall:5,sky:9,relic:13,record:17}[use]
    if (enclosed) {
      landmarks = surround(id,w,h,Math.min(1,t*2.7))
    } else {
      landmarks = plate(use,id,px,py,imageW,ph,Math.min(1,t*2.7))
      if (book.printed) {
        c.fillStyle=dye
        c.fillRect(textX,pad*.47,Math.min(textW*.31,unit*.18),Math.max(3,unit*.008))
        c.fillStyle=ink
        c.fillRect(textX+Math.min(textW*.31,unit*.18)+6,pad*.47,unit*.028,Math.max(3,unit*.008))
      }
      if (wide) {
        const shade=c.createLinearGradient(0,0,0,h*.4)
        shade.addColorStop(0,basalt); shade.addColorStop(1,'transparent')
        c.fillStyle=shade; c.fillRect(0,0,w,h*.4)
      }
      // Names are stable. The colophon identifies the district and the class
      // of document, not another shortened copy of the page title.
      const headingY = split ? h*.345 : Math.min(h*.147,pad+title*.64)
      const vertical = hand===1 && split
      const caption = Math.max(13,Math.min(23,title*.36,textW/8))
      const line = (x,y,width) => {
        const first = word(id+category,x,y,caption,color,3,width*.44)
        word(id+category+11,x+first+caption*.84,y,caption,color,2,width*.31)
      }
      if (vertical) {
        c.save()
        c.translate(textX+title*.55,h*.235)
        c.rotate(Math.PI/2)
        word(id,0,0,title,color,count,h*.41)
        c.restore()
      } else word(id,textX,headingY,title,color,count,textW-(split ? 0 : 54))
      if (split) {
        if (depth) sign(district,textX+textW-17,pad+16,31,color)
        word(24+book.masonry,textX,pad+16,caption*.93,color,3,Math.max(28,textW-46))
        if (vertical) {
          const margin = textX+title*1.35
          c.fillStyle=ink; c.fillRect(margin,h*.235,1,h*.41)
          line(margin+caption,headingY,Math.max(36,textW-title*1.35-caption))
        } else {
          c.fillStyle = ink; c.fillRect(textX,h*.495,textW,1)
          line(textX,h*.56,textW)
        }
      } else {
        sign(district,textX+textW-20,headingY,Math.min(40,title*.75),color)
        if (wide || headingY+title*.69+caption<py) line(textX,headingY+title*.83,textW)
      }
    }
    c.restore()

    // Scrolling into the inventory changes the role of the selected landmark.
    // It becomes an imprint beside the linked instrument or the record of its use.
    const subject = links.find(k=>pages[k].depth>depth) ?? page.parent
    let inventory
    if (lift>0 && hand===0) {
      c.save()
      c.translate(0,h-lift)
      c.fillStyle=paper; c.fillRect(0,0,w,h)
      inventory = surround(subject,w,h,t,links.length)
      c.restore()
    } else if (lift>0) {
      c.save()
      c.translate(0,h-lift)
      c.fillStyle=paper; c.fillRect(0,0,w,h)
      const next = pages[subject]
      const insetW = narrow ? w-2*pad : w*.54
      const insetH = narrow ? h*.55 : h*.78
      const left = narrow || !right ? pad : w-pad-insetW
      const margin = narrow || right ? pad : insetW+pad*2
      const lineY = narrow ? h*.68 : h*.32
      const mark = Math.min(unit*.082,(w-insetW)/6+unit*.035)
      plate(next.use,subject,left,pad,insetW,insetH,t)
      word(subject,margin,lineY,mark,ink,3+next.seed%3,narrow ? w-2*pad : w-insetW-3*pad)
      word(subject+category,margin,lineY+mark,Math.min(20,mark*.53),ink,3)
      if (!narrow) {
        c.fillStyle=dye; c.fillRect(margin,lineY+mark*1.68,w-insetW-3*pad,3)
        sign(id,margin+mark*.6,h*.68,mark,ink)
      }
      c.restore()
    }
    const rail = split && textW>links.length*76
    return links.map((target,j)=>{
      const f = (j+.5)/links.length
      let x = rail ? textX+textW*f : w*(.09+.82*f)
      let y = rail ? h*.8 : h-pad-Math.min(unit*.07,53)
      if (enclosed) {
        [x,y] = landmarks[j]
      } else if (landmarks && !narrow && !id) {
        x = px+landmarks[j][0]
        y = py+landmarks[j][1]
      }
      const [tx,ty] = inventory ? inventory[j] : [w*(.07+.86*f),h*.91]
      x+=(tx-x)*lift/h; y+=(ty-y)*lift/h
      return [x,y,{guide:f=>[x+(w*page.axis-x)*f,y+(h*.43-y)*f]}]
    })
  }
  return {paint,opening}
}
