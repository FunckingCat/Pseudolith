import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// Develop the negative outwards from the selected impression.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const center=`${box.left+box.width/2}px ${box.top+box.height/2}px`
  const timing={duration:600,easing:'ease-in-out'}
  next.main.style.background=book.paper
  next.main.animate([
    {filter:'invert(1)'},{filter:'invert(1)',offset:.52},{filter:'invert(0)'}
  ],timing)
  layer.style.maskImage=`radial-gradient(circle at ${center}, black var(--radius), transparent calc(var(--radius) + 2px))`
  return layer.animate([{'--radius':'0px'},{'--radius':'145vmax'}],timing)
}

read(publication,style,cut)
