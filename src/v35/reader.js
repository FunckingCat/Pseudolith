import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// The selected view opens along its horizon. The foreground falls past
// the reader while the distant plate and its inscription come into focus.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const x=box.left+box.width/2, y=box.top+box.height/2
  const timing={duration:600,easing:'cubic-bezier(.36,.02,.15,1)'}
  layer.style.transformOrigin=`${x}px ${y}px`
  next.main.querySelector('.horizon').animate([
    {transform:'scale(1.9)',filter:'brightness(1.7)'},{transform:'scale(1)',filter:'brightness(1)'}
  ],timing)
  next.main.querySelector('.log').animate([{transform:'translateY(12vh)'},{transform:'none'}],timing)
  return layer.animate([
    {clipPath:`inset(${y}px 0 ${innerHeight-y}px 0)`,transform:'scale(.42)'},
    {clipPath:'inset(0px 0px 0px 0px)',transform:'scale(1)'}
  ],timing)
}

read(publication,style,cut)
