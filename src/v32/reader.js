import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A new transmission leaks through an expanding wavefront. Its call sign
// separates from the clicked phrase before settling into the new header.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const title=next.main.querySelector('h1 canvas'), target=title.getBoundingClientRect()
  const dx=x-target.left-target.width/2, dy=y-target.top-target.height/2
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.19,1)'}
  title.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${box.width/target.width},.1)`},
    {transform:`translate(${dx*.4}px,${dy*.4}px) skewX(18deg) scale(1.2,.7)`,offset:.52},
    {transform:'none',offset:.94},{transform:'none'}
  ],timing)
  function front(reach,depth,phase) {
    const points=[]
    if(book.tone<.42) {
      const radius=Math.hypot(innerWidth,innerHeight)*depth
      for(let i=0;i<100;i++) {
        const a=i*Math.PI/50
        const r=radius*(1+.26*Math.sin(7*a+phase)+.12*Math.cos(13*a-phase))
        points.push(`${x+Math.cos(a)*r}px ${y+Math.sin(a)*r}px`)
      }
      return `polygon(${points.join(',')})`
    }
    for(const side of [-1,1]) for(let i=0;i<=44;i++) {
      const u=side*(i/22-1), px=x+u*innerWidth*reach
      const wave=Math.sin(u*(8+16*book.orbit)+phase+side)*Math.sin(u*6-phase)
      const py=y+side*innerHeight*depth*(1+wave*.42)
      points.push(`${px}px ${py}px`)
    }
    return `polygon(${points.join(',')})`
  }
  return layer.animate([
    {clipPath:front(.05,.004,0),filter:'brightness(3) blur(6px)'},
    {clipPath:front(1,.08,2),filter:'brightness(1.9) blur(2px)',offset:.32},
    {clipPath:front(1,.59,4),filter:'brightness(1.2) blur(0px)',offset:.68},
    {clipPath:front(1,1.8,6),filter:'none'}
  ],timing)
}

read(publication,style,cut)
