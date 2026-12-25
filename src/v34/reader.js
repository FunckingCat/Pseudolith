import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// The clicked word is thrown onto the boards, then the curtain opens
// along the direction of print. The new name has landed before the cut.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const x=box.left+box.width/2,y=box.top+box.height/2
  const title=next.main.querySelector('h1'), dest=title.getBoundingClientRect()
  const dx=x-dest.left-dest.width/2,dy=y-dest.top-dest.height/2
  const wide=dest.width>dest.height
  const entrance=wide ? `inset(${y}px 0 ${innerHeight-y}px 0)` : `inset(0 ${innerWidth-x}px 0 ${x}px)`
  const direction=book.rtl ? -1 : 1
  const timing={duration:600,easing:'cubic-bezier(.5,0,.2,1)'}
  title.animate([
    {translate:`${dx}px ${dy}px`,scale:'.19',rotate:`${direction*105}deg`},
    {translate:`${dx*.18}px ${dy*.18}px`,scale:'1.2',rotate:`${direction*-8}deg`,offset:.56},
    {translate:'0px 0px',scale:'1',rotate:'0deg',offset:.91}
  ],timing)
  return layer.animate([{clipPath:entrance},{clipPath:'inset(0 0 0 0)'}],timing)
}

read(publication,style,cut)
