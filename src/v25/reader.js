import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A lit specimen stays sharp while successive focal planes come into view.
function dive(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const box=link.getBoundingClientRect()
  const x=(box.left+box.right)/2, y=(box.top+box.bottom)/2
  const timing={duration:600,easing:'cubic-bezier(.36,.1,.24,1)'}
  layer.style.transformOrigin=`${x}px ${y}px`
  const target=next.main.querySelector('.habitat')
  const portrait=target.getBoundingClientRect()
  const dx=x-portrait.left-portrait.width/2, dy=y-portrait.top-portrait.height/2
  if (next.main.classList.contains('interval')) {
    const strip=next.main.querySelector('.field')
    strip.animate([{transform:`translateX(${x<innerWidth*.5 ? -80 : 80}vw)`},{transform:'none'}],timing)
    return layer.animate([{clipPath:`inset(${y}px 0 ${innerHeight-y}px)`},
      {clipPath:'inset(0 0 0)',offset:.95},{clipPath:'inset(0 0 0)'}],timing)
  }
  if (next.main.classList.contains('encounter')) {
    const radial=r=>`circle(${r}vmax at ${x}px ${y}px)`
    target.animate([{transform:'scale(3)',filter:'blur(8px)'},{transform:'none',filter:'none'}],timing)
    return layer.animate([{clipPath:radial(0)},{clipPath:radial(150)}],timing)
  }
  target.animate([{transform:`translate(${dx}px,${dy}px) scale(.43)`},
    {transform:`rotate(${seed%29-14}deg) scale(1.16)`,offset:.63},
    {transform:'none'}],timing)
  next.main.querySelector('.cover').animate([{opacity:0,filter:'blur(20px)'},
    {opacity:1,filter:'none',offset:.91},{opacity:1,filter:'none'}],timing)
  return layer.animate([{opacity:0,transform:'scale(2.4)'},
    {opacity:.72,transform:'scale(1.46)',offset:.38},
    {opacity:1,transform:'none',offset:.95},{opacity:1,transform:'none'}],timing)
}

read(publication,style,dive)
