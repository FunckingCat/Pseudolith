import {stream} from '../base.js'

// A shoot owns a strip of the parent stem. Its own branches may turn
// back into that strip, but cannot grow across the next shoot.
export function branch(book) {
  const {pen,bend,spread,orbit,stock,tone,rtl}=book
  const key=pen*2**32|0, cache=[]
  const vertical=orbit<.46, hand=rtl ? -1 : 1
  const wind=(stock-.5)*.70, flex=(bend-.5)*.94
  const split=.08+.72*spread, cut=.08+.58*tone
  const weight=7.8+pen*4, nib=orbit*2-1
  const knee=book.angle/Math.PI-1
  function letter(id) {
    const r=stream(key^Math.imul(id+1,0x714b7))
    const sign=()=>r()<.5 ? -1 : 1
    const paths=[]
    const dual=r()<1.56-pen*4
    const seam=39+22*r()
    const side=sign()
    if(dual) {
      grow(0,seam,side)
      grow(seam+9,100-seam,-side)
    } else grow(0,86+14*r(),side)

    function grow(start,span,dir) {
      const opposite=!dual && r()<split
      const count=dual ? 1 : 1+Math.floor(r()*2+spread*1.35)
      const both=opposite && count>1
      const lean=sign()*(.03+.16*r())
      const arc=flex*(.48+r()*.65)
      const bendAt=.28+.44*r()
      function point(x,y) {
        const t=x/span
        const fold=Math.min(t*(1-bendAt),bendAt*(1-t))
        const axis=span*(lean*(t-.5)+arc*t*(1-t)+knee*fold*.67)
        return [start+x,axis+dir*(y-(dual ? 39 : 0))]
      }
      carve(t=>point(t*span,0),weight)
      const first=both ? .42+.16*r() : 1
      for(let i=0;i<count;i++) {
        const s=both && i%2 ? -1 : 1
        const n=both ? Math.ceil((count-i%2)/2) : count
        const j=both ? i>>1 : i
        const w=span/n, mid=w*(j+.5)
        const length=(s>0 ? first : 1-first)*(dual ? 43+51*r() : 68+26*r())
        const gap=r()<cut && length>46 ? 20 : 0
        const q=sign(), drift=Math.min(w,(length-gap)*1.12)
        const a=mid+q*drift*(.06+r()*.26)
        const b=mid-q*drift*(.06+r()*.27)
        const crook=flex*1.6
        const shoot=t=>a+(b-a)*t*(1+crook*(1-t))
        const reach=t=>s*(gap+(length-gap)*t)
        carve(t=>point(shoot(t),reach(t)),weight*.84)
        const forks=w>42 && r()<.67 && length-gap>47 ? 2 : w>33 && length-gap>33 ? 1 : 0
        for(let k=0;k<forks;k++) {
          const t=forks===1 ? .55+.25*r() : .39+.31*k
          const u=shoot(t), v=reach(t)
          const outside=u<mid ? j===n-1 : j===0
          const reachX=w*(.36+.09*r())
          const end=mid+(u<mid ? 1 : -1)*(outside ? reachX : Math.min(reachX,w*.5-10))
          const along=(.01+r()*.095)*s*(length-gap)*(k===0 ? -1 : 1)
          const swept=stock<.26 && length-gap>45
          const rise=swept ? s*(length-gap)*(t<.5 ? .31-t : 1.08-t) : along
          const curl=swept ? -.91 : crook
          carve(z=>point(u+(end-u)*z,v+rise*z*(1+curl*(1-z))),weight*.68)
        }
      }
    }
    // Use one contour winding for all cuts, including reflected roots.
    function carve(line,width) {
      const left=[],right=[]
      for(let i=0;i<=10;i++) {
        const t=i/10, [x,y]=line(t), [u,v]=line(t+.001)
        const dx=u-x, dy=v-y, d=Math.hypot(dx,dy)
        const taper=1+nib*(2*t-1)*.84
        const h=width*.5*taper/d, rake=h*(tone-.5)*1.25
        const a=-dy*h+dx*rake, b=dx*h+dy*rake
        left.push([x+a,y+b]);right.push([x-a,y-b])
      }
      paths.push(left.concat(right.reverse()).map(([x,y])=>vertical ? [hand*(y+wind*x),x] : [hand*(x+wind*y),y]))
    }
    const points=paths.flat(), xs=points.map(p=>p[0]), ys=points.map(p=>p[1])
    const l=Math.min(...xs), b=Math.min(...ys), w=Math.max(...xs)-l, h=Math.max(...ys)-b
    const path=new Path2D()
    const sx=.93/Math.max(w,h*.69), sy=.93/Math.max(h,w*.68)
    for (const ring of paths) {
      path.moveTo((ring[0][0]-l-w/2)*sx,(ring[0][1]-b-h/2)*sy)
      for (const [x,y] of ring) path.lineTo((x-l-w/2)*sx,(y-b-h/2)*sy)
      path.closePath()
    }
    return path
  }
  return (ctx,id,x,y,size,color)=>{
    ctx.save()
    ctx.translate(x,y);ctx.scale(size,size)
    ctx.fillStyle=color
    ctx.fill(cache[id]??=letter(id))
    ctx.restore()
  }
}
