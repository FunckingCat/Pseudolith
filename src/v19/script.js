import { stream } from '../base.js'
import { threads } from '../v18/loom.js'
import { stamps } from '../v18/weft.js'

const {min,max,sin,cos,PI,hypot,floor,abs} = Math

// Each community builds a writing tool and a set of gestures. Each letter
// inherits parts from two roots, not a complete model from a font family.
function alphabet(book) {
  const seed=book.pages[0].seed^0xb732
  const r=stream(seed)
  const ruled=r(), wheel=r(), bind=r(), run=r(), split=r(), size=.29+.42*r()
  const steps=2+floor(3*r()), tilt=r()*PI, xHeight=.45+.55*r()
  const tension=r()**1.8*.92, nib=4.4+r()**1.6*4.1
  const angle=PI*r(), contrast=r(), swell=r(), cut=r(), slant=(r()-.5)*.81
  const width=.59+r()*.61
  const ligature=r()>.71, cell=r(), breakAt=r(), pivot=r()
  const baseline=.19+book.bend*.6
  function root(i) {
    const q=stream(seed+1777*i)
    const count=2+floor(q()*3+book.pen*2)
    const points=[]
    const phi=tilt+floor(q()*steps)*PI*2/steps
    const sweep=(.52+1.44*q())*PI*(q()<.5 ? -1 : 1)
    for (let j=0;j<=count;j++) {
      const a=j/count
      let x=a,y=Math.round(q()*steps)/steps
      if (cell<.24) {
        // A broad nib cuts successively shorter chords across the stem.
        const level=(j+(i%3)*.33)/(count+.7)
        x=level
        const side=i>>(j%4)&1
        y=(side ? .14 : .86)+.26*(q()-.5)
        if (j && i%2) points.push([a,y])
      } else if (wheel>.65) {
        const rad=.5-q()**2*.31
        x=.5+rad*cos(phi+a*sweep);y=.5+rad*sin(phi+a*sweep)
      } else if (ruled>.53) {
        if (j) points.push([a,points.at(-1)[1]])
      } else {
        x+=sin(phi+a*PI)*book.spread*.34
        y=.5+(y-.5)*xHeight+sin(a*sweep+phi)*.24
      }
      if (!points.length || hypot(points.at(-1)[0]-x,points.at(-1)[1]-y)>.03) points.push([x,y])
    }
    if (q()<run*.57) points.push(points[0])
    return points
  }
  const roots=Array.from({length:16},(_,i)=>root(i+1))
  function gestures(n) {
    const q=stream(seed^((n+11)*7919))
    const parts=[]
    const level=.19+size*.7+.093*((n%3)-1)
    for(let i=0;i<2;i++) {
      const index=i ? (n>>3)+8 : n&7
      const root=roots[index]
      // Neighbouring signs may exchange an upper and a lateral radical.
      // A repeated word keeps its spelling even when the measure changes.
      const invert=q()<.5, hinge=((n>>i)^(n>>4))&1
      const span=.61+q()*.39
      const bearing=(1-span)*q()
      const points=root.map(([x,y],j)=>{
        if (cell>.66 && i) {
          x=.12+(.24+.54*pivot)*x
          y=.5+(y-.5)*.51+sin(j*PI/steps)*.19
        }
        if (hinge) [x,y]=[1-y,x]
        if (invert) y=1-y
        y=y*span+bearing
        if (split>.57) [x,y]=[y,x]
        if (bind<.35) x=i ? level+x*(1-level) : x*level
        else if (bind<.72) y=i ? level+y*(1-level) : y*level
        else if (i) { x=.2+x*.68; y=(n%2 ? .51 : -.06)+y*.55 }
        if (run<.35) [x,y]=[y,1-x]
        return [7+x*86+slant*(.5-y)*68,7+y*86]
      })
      if (breakAt>.68 && points.length>=4) {
        const k=1+floor(q()*(points.length-2))
        parts.push({points:points.slice(0,k+1),weight:1})
        const tail=points.slice(k).map(([x,y])=>[x+7*(n%2 ? -1 : 1),y+9])
        parts.push({points:tail,weight:.63})
      } else parts.push({points,weight:i ? .57+q()*.58 : 1})
    }
    if (bind>.8 || q()<book.bend*.35) {
      const a=parts[0].points.at(-1), b=parts[1].points[0]
      parts.push({points:[a,[q()*76+12,12+q()*76],b],weight:.78})
    }
    if (ligature) {
      parts[0].points.unshift([2,100*baseline])
      parts.at(-1).points.push([98,100*baseline])
    }
    return parts
  }
  function pressure(t,dx,dy) {
    const drag=abs(cos(angle)*dy-sin(angle)*dx)
    const thin=1-contrast*.94*(1-drag)
    const flow=swell<.3 ? 1 : swell<.65 ? (1-t)*1.58+.08 : .09+1.28*sin(PI*t)**.66
    return 1.15+(nib-1.15)*thin*flow
  }
  return {gestures,width,pressure,tension,cut,ligature,baseline}
}

// Cardinal spline through the brush positions. The exposed centre lines
// and the edges of the ink use the very same samples.
function trace(points,tension) {
  const line=[points[0]]
  for(let i=1;i<points.length;i++) {
    const p=points[i-1], q=points[i], a=points[i-2]||p, b=points[i+1]||q
    const steps=max(4,Math.ceil(hypot(q[0]-p[0],q[1]-p[1])/4))
    for(let j=1;j<=steps;j++) {
      const t=j/steps, s=1-t
      line.push(p.map((value,k)=>value+(q[k]-value)*t*t*(1+2*s)+
        tension*t*s*(s*(q[k]-a[k])-t*(b[k]-value))))
    }
  }
  return line
}

function glyph(n,tool,small) {
  const {width,gestures,tension,pressure}=tool
  const lines=gestures(n).map(({weight,points})=>{
    const line=trace(points,tension)
    const lengths=[0]
    for (const [i,p] of line.entries()) {
      if(i) lengths.push(lengths[i-1]+hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]))
    }
    return line.map(([x,y],i)=>{
      const a=line[i-1]||line[i], b=line[i+1]||line[i]
      const dx=b[0]-a[0], dy=b[1]-a[1], length=hypot(dx,dy)||1
      const t=lengths[i]/lengths.at(-1)
      const load=pressure(t,dx/length,dy/length)*weight
      const r=(small ? 2.6+load*.51 : load)*(points.length>6 ? .82 : 1)
      return {x,y,X:-dy/length*r,Y:dx/length*r}
    })
  })
  const path=new Path2D(), left=Array(20).fill(1), right=Array(20).fill(0)
  let extent=50
  for(const line of lines) for(const {x,y,X,Y} of line) {
    extent=max(extent,Math.abs(x-50)+Math.abs(X),Math.abs(y-50)+Math.abs(Y))
  }
  const unit=1/(2*extent)
  const strokes=lines.map(line=>{
    const edge=[]
    for(const sign of [1,-1]) {
      for(const {x,y,X,Y} of line) {
        const u=.5+(x-50+sign*X)*unit, v=.5+(y-50+sign*Y)*unit
        const row=min(19,max(0,floor(v*20)))
        left[row]=min(left[row],u); right[row]=max(right[row],u)
        edge.push([u,v])
      }
      line.reverse()
    }
    path.moveTo(...edge[0])
    for(let i=1;i<edge.length;i++) {
      const [x,y]=edge[i], [u,v]=edge[i+1]||edge[i]
      if (i===line.length-1 || i===line.length) path.lineTo(x,y)
      else path.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2)
    }
    path.closePath()
    return line.map(({x,y})=>[.5+(x-50)*unit,.5+(y-50)*unit])
  })
  return {path,left,right,width,strokes}
}

export function writing(c,book) {
  const {rtl,orbit,bend}=book
  const tool=book.woven ? threads(book) : book.punched ? stamps(book) : alphabet(book)
  const strides=[5,13,19,27], cache=[]
  const s=stream(book.pages[0].seed^0x45b2)
  const compact=s(), register=s(), weight=s()*.17
  // A named root can carry its inflections above or below the syllable.
  // Enclitics share a cell; the root remains at the full writing size.
  function clusters(stem,count,small) {
    const syllables=[]
    for (let i=0;i<count;) {
      const a=type(stem[i]??i,small)
      const pair=i>0 && i+1<count && (compact<.26 || stem[i]>=48)
      const b=pair ? type(stem[i+1]??i+1,small) : null
      const width=b ? max(a.width,b.width)*.79 : a.width
      syllables.push({a,b,width})
      i+=pair ? 2 : 1
    }
    return rtl ? syllables.reverse() : syllables
  }
  function type(id,small=false) {
    if (tool.type) return tool.type(id)
    const n=(id*strides[floor(orbit*4)]+floor(bend*64))&63
    return cache[n+64*small]??=glyph(n,tool,small)
  }
  function draw(ctx,letter,x,y,w,h,color,opacity=1) {
    ctx.save()
    ctx.translate(x,y-h/2);ctx.scale(w,h)
    ctx.globalAlpha*=opacity
    ctx.fillStyle=color
    ctx.fill(letter.path,book.punched ? 'evenodd' : 'nonzero')
    ctx.restore()
  }
  function sign(id,x,y,size,color,opacity=1) {
    draw(c,type(id,size<=52),x-size/2,y,size,size,color,opacity)
  }
  function word(id,x,y,size,color,count=4,limit=count*size,ctx=c) {
    const stem=book.vocabulary[id&63]
    if (compact<.43 && !tool.ligature) {
      const unit=clusters(stem,count,size<=52)
      const gap=.09+weight+1/size
      const length=unit.reduce((n,cell)=>n+cell.width+gap,-gap)
      const em=min(size,limit/length)
      if (color) for (const {a,b,width} of unit) {
        if (b) {
          const d=.32+.27*register
          draw(ctx,a,x,y-(1-d)*em*.5,width*em,em*(d-.04),color)
          draw(ctx,b,x,y+d*em*.5,width*em,em*(.96-d),color)
        } else draw(ctx,a,x,y,width*em,em,color)
        x+=em*(width+gap)
      }
      return length*em
    }
    const run=[]
    let units=0
    for(let k=0;k<count;k++) {
      const i=rtl ? count-k-1 : k
      const letter=type(stem[i]??(id+strides[i%4]*i),size<=52)
      const {width,left,right}=letter, prev=run.at(-1)
      let start=-width*min(...left)
      if(prev) {
        let fit=book.punched ? prev.letter.width*(1-tool.lock*.48) : 0
        for(let j=0;j<20;j++) {
          const near=min(left[j],left[j-1]??1,left[j+1]??1)
          fit=max(fit,prev.letter.right[j]*prev.letter.width-near*width)
        }
        const space=book.punched ? tool.tracking+(size<=52 ? .064 : 0) : (size<=52 ? .09 : .034)+tool.cut*.14
        start=prev.start+fit+max(1.8/size,space)
      }
      run.push({letter,start})
      units=max(units,start+width*max(...right))
    }
    const em=min(size,limit/units)
    if (color && tool.ligature) {
      ctx.save();ctx.translate(x,y-em*.5);ctx.scale(em,em)
      ctx.beginPath()
      for(let i=1;i<run.length;i++) {
        const a=run[i-1],b=run[i]
        // Join only across clear space between actual contours. Never
        // draw through a counter just to reach the next letter's origin.
        const row=floor(tool.baseline*20)
        for (const j of [row,row-1,row+1,row-2,row+2]) {
          const l=a.letter.right[j], r=b.letter.left[j]
          if (!l || r===1) continue
          const u=a.start+l*a.letter.width, v=b.start+r*b.letter.width
          if (v-u<.08 || v-u>.43) continue
          const y=(j+.5)/20
          ctx.moveTo(u-.012,y)
          ctx.quadraticCurveTo((u+v)/2,tool.baseline,v+.012,y)
          break
        }
      }
      ctx.lineWidth=size>52 ? .039 : .083;ctx.strokeStyle=color;ctx.stroke();ctx.restore()
    }
    if(color) for(const {letter,start} of run) draw(ctx,letter,x+start*em,y,letter.width*em,em,color)
    return units*em
  }
  return {sign,word,strokes:id=>type(id).strokes}
}
