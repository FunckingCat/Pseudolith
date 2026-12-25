import {stream} from '../base.js'

const {sin,cos,PI}=Math
const tau=2*PI

// A transmitter emits a sheet of rays. Two travelling waves fold that
// sheet, so light pools at the turning points, not along a painted outline.
export function refraction(book,subject,canvas) {
  const page=book.pages[subject], r=stream(page.seed^0x320a)
  const c=canvas.getContext('2d')
  const frequency=1+Math.floor(6*book.orbit+r()*2), phase=r()*tau
  const curl=book.bend*book.bend, aspect=.27+book.spread*.67
  const lobes=1+Math.floor(r()*r()*5), bank=(r()-.5)*PI*book.stock
  const sweep=book.tone<.42 ? 0 : 1+(book.tone-.42)*6+r()*1.6
  const reverse=book.rtl ? -1 : 1, turbulence=.06+.24*r(), crest=r()*tau
  const hue=165+book.stock*80, flare=(hue+70+book.orbit*153)%360
  const fans=book.orbit<.6 ? 1 : 2+Math.floor((book.orbit-.6)*12)
  const motes=Array.from({length:760},()=>[r(),r(),r()**5,r()*tau])
  const bloom=document.createElement('canvas'), b=bloom.getContext('2d')
  return (rect,time,mouse,side,focus,drift)=>{
    const scale=Math.min(1.5,1450/Math.max(rect.width,rect.height))
    const width=Math.round(rect.width*scale),height=Math.round(rect.height*scale)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;canvas.height=height
      bloom.width=Math.ceil(width/7);bloom.height=Math.ceil(height/7)
    }
    const large=width*height>350000
    const count=large ? 298 : 142, steps=large ? 162 : 96
    const t=time*(.22+.25*book.pen)*reverse+phase+side*2.7+drift*.6
    const axis=page.cast[side]%5, fan=large ? fans : 1
    const angle=(bank+mouse[0]*.15+sin(t*.53)*.09+side*1.1)/(fan>1 ? 2 : 1)
    const radius=Math.min(.67*width,.88*height+.15*width)*(focus ? 1.07 : 1)
    const ox=width*(.5+.09*cos(crest)+mouse[0]*.08),oy=height*(.5+.09*sin(crest)+mouse[1]*.08+drift*.12)
    c.clearRect(0,0,width,height)
    c.save();c.translate(ox,oy);c.rotate(angle)
    c.globalCompositeOperation='lighter'
    const cols=[]
    for(let i=0;i<=steps;i++) {
      const u=i/steps*2-1, a=PI*u+phase
      const envelope=.64+.3*sin(a*lobes+t*.4)+.14*cos(3*a-t)
      const bend=sin(a+t*.35)*.27+sin(a*frequency+t)*(.044+curl*.095)
      const turn=u*sweep+crest+side*sin(a*axis)*.8
      cols.push([u,envelope,bend,cos(turn),sin(turn),sin(a*2-t),cos(a*3+phase)])
    }
    for(let j=0;j<count;j++) {
      const lane=Math.floor(j*fan/count), u0=(lane+.5)/fan-.5
      const v=2*(j*fan/count-lane)-1, wave=v*PI, h=sin(wave*2+t)
      const x0=fan>1 ? u0*width*1.1 : 0, y0=fan>1 ? sin(lane*frequency+phase+t)*height*.24 : 0
      const lens=fan>1 ? (.48+.24*sin(lane+phase+t))/Math.sqrt(fan) : 1
      const tint=cos(wave*1.46+crest+t*.37+lane)
      const color=tint>.64 ? flare+16*h : hue+48*tint
      const hot=j%47===0 || j===count-1
      c.strokeStyle=`hsla(${color},100%,${hot ? 80 : 49+15*h}%,${hot ? .56 : .095+.04*cos(wave*9)})`
      c.lineWidth=hot ? 1.25 : .9
      c.beginPath()
      for(const [u,g,bend,ca,sa,p,q] of cols) {
        const wobble=sin(wave*1.5+t+q*1.22+u*5)+.46*cos(9*u+wave*3.1-t*.58+p)
        const x=u*(1+.11*h)+g*(turbulence*wobble+.072*sin(wave*4+p+t+lane))
        const y=bend+g*aspect*(v*.8+.38*h+.2*sin(wave*3+q-t)+curl*.5*wobble)
        const d=sweep ? .84/sweep : 0
        const X=sweep ? (d+y)*sa+x*.19 : x
        const Y=sweep ? (d+y)*ca : y
        c.lineTo(x0+X*radius*lens,y0+Y*radius*lens)
      }
      c.stroke()
    }
    c.restore()
    b.clearRect(0,0,bloom.width,bloom.height)
    b.drawImage(canvas,0,0,bloom.width,bloom.height)
    c.save();c.globalCompositeOperation='lighter'
    if(large) {c.filter='blur(10px)';c.globalAlpha=.61;c.drawImage(bloom,0,0,width,height)}
    c.filter='none';c.globalAlpha=.42;c.drawImage(bloom,0,0,width,height)
    c.fillStyle=`hsl(${hue} 96% 87%)`
    for(const [px,py,m,a] of motes) {
      const x=((px+.017*cos(a+t)+mouse[0]*.14*m+1)%1)*width
      const y=((py+.012*sin(t+a)+mouse[1]*.12*m+drift*.11+1)%1)*height
      c.globalAlpha=(.16+.75*m)*(.62+.38*sin(a+2*t))
      const size=(.7+m*1.6)*scale
      c.fillRect(x,y,size,size)
      if(m>.94) c.fillRect(x-size*2,y,size*5,scale*.6)
    }
    c.restore()
  }
}
