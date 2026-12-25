import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// The sightline of the selected word becomes the axis of the next mirror.
function reflect(link,next,layer) {
  const offset=book.pages[Number(document.body.dataset.page)].articles.find(a=>a.subject===Number(link.dataset.target)).offset
  const box=link.getBoundingClientRect()
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.19,1)'}
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const side=Math.sign(offset)
  const title=next.main.querySelector('h1')
  const dest=title.getBoundingClientRect()
  const delta=`translate(${x-dest.left-dest.width/2}px,${y-dest.top-dest.height/2}px)`
  title.animate([{transform:`${delta} scale(.25)`},{transform:'none',offset:.91},{transform:'none'}],timing)
  const surface=next.main.querySelector('.reflection')
  surface.style.transformOrigin=`${x}px ${y}px`
  surface.animate([{transform:`scale(2.7) rotate(${offset}rad)`},{transform:'none'}],timing)
  const split=t=>{
    const dx=innerWidth*t*1.5,dy=innerHeight*t*1.5
    return `polygon(${x-dx}px ${y-side*dy}px, ${x+dx}px ${y-side*dy}px, ${x+dx}px ${y+side*dy}px,${x-dx}px ${y+side*dy}px)`
  }
  return layer.animate([{clipPath:split(0),opacity:.1},{clipPath:split(.34),opacity:.87,offset:.46},
    {clipPath:split(1),opacity:1}],timing)
}

read(publication,style,reflect)
