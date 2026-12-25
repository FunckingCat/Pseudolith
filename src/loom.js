import { stream } from './score.js'

const {PI,sin,cos,min,max,floor}=Math

// Six decisions about where to enter and leave a band are the character.
// A shared reed chooses which crossings are straight, knotted or doubled.
export function threads(book) {
  const seed=book.pages[0].seed^0xe6cc
  const r=stream(seed), rows=3+floor(r()*3), weave=r(), turned=r()<.5
  const pitch=.61+.57*r(), bend=(r()-.5)*.43, inset=.08+r()*.19
  const twist=(r()-.5)*4, knot=r(), braidWidth=.48+r()*.44
  const tie=r(), tuck=r(), threadAngle=r()*PI
  const curved=stream(seed^513)()
  const letters=[]
  function braid(n) {
    const path=new Path2D(),strokes=[]
    const left=Array(20).fill(1),right=Array(20).fill(0)
    const q=stream(seed+n*12345)
    const courses=rows-1+(n&1)+(n>>4&1)
    for (let j=0;j<courses;j++) {
      const level=(j+.5)/courses
      const a=n>>j&1, b=n>>((j+3)%6)&1
      const x0=.05+a*inset, x1=.95-b*inset
      const phase=j*twist+((n>>2)&3)*PI*.25+(n*13%17)*.104
      const drop=(q()-.5)*knot*.37
      const line=[],edge=[]
      const freq=1+(n>>((j*2)%6)&1)+floor(weave*2)
      for (let i=0;i<=24;i++) {
        const t=i/24,x=x0+(x1-x0)*t
        const d=sin(t*freq*PI+phase)*(.24+a*.38)*(b ? -1 : 1)
        const v=weave>.76 ? Math.round(d*2)*.5 : d
        const y=level+v/courses+bend*(t-.5)+drop
        const angle=(twist<0 ? -1 : 1)*(1.78+Math.abs(twist)*.4)*(x-.5)
        const w=(.2+.31*(a ? t : 1-t)+.025*q())/courses*(tie<.39 && book.pen<.58 ? 1.5 : 1)
        const point=y=>{
          let u=x,v=.18+y*.64
          if (tie<.39 && book.pen<.58) {
            // Offset the centres as the braid turns: distinguish the start
            // and finish of each gesture rather than stacking identical rings.
            const rad=.064+v*.43
            const a=angle*(.91+.59*curved)+phase*.67+threadAngle
            const lift=(a>0 ? 1 : -1)*.07*(n%3-1)
            u=.49+rad*cos(a)+lift+.15*(x-.5)
            v=.5+rad*sin(a)+(n%5-2)*.058*(level-.5)+tuck*.12*cos(phase)
            if (j%2===1 && knot>.36) [u,v]=[v,1-u]
            if (n&2) u=u*.78+.12
            if (n&8) v=v*.83+.16
          } else if (tie<.77) u=.5+(x-.5)*(braidWidth+.25*sin(PI*y))
          u=min(.99,max(.01,u));v=min(.99,max(.01,v))
          return turned ? [v,u] : [u,v]
        }
        line.push(point(y))
        edge.push([point(y-w),point(y+w)])
      }
      strokes.push(line)
      const loop=[...edge.map(p=>p[0]),...edge.reverse().map(p=>p[1])]
      path.moveTo(...loop[0])
      for(const [x,y] of loop) {
        const row=max(0,min(19,floor(y*20)))
        left[row]=min(left[row],x);right[row]=max(right[row],x)
        path.lineTo(x,y)
      }
      path.closePath()
    }
    return {path,strokes,left,right,width:pitch}
  }
  return {cut:r(),ligature:book.pen>.6,baseline:.28+.35*book.bend,type:n=>letters[n]??=braid(n*29&63)}
}
