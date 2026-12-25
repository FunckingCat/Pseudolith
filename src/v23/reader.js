import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// Wind carries the headline away from its source. The far pressure field
// arrives first; words lag behind according to their vertical distance.
function blow(link,next,layer) {
  const wind=book.pages[Number(link.dataset.target)].fronts[0].wind
  const box=link.getBoundingClientRect()
  const y=(box.top+box.bottom)/2, x=(box.left+box.right)/2
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.24,1)'}
  for(const node of next.main.querySelectorAll('.lead>*,.back')) {
    const dy=(node.getBoundingClientRect().top-y)/innerHeight
    const shift=wind*(.3+Math.abs(dy))*innerWidth
    node.animate([{transform:`translate(${shift}px,${dy*115}px) skewX(${wind*41}deg)`,opacity:0},
      {transform:'none',opacity:1,offset:.94},{transform:'none',opacity:1}],timing)
  }
  next.main.querySelector('.sky').animate([{transform:`scale(1.7) translateX(${wind*15}%)`,filter:'blur(24px)'},
    {transform:'none',filter:'none'}],timing)
  const wave=radius=>`ellipse(${radius}% ${radius*(.18+Math.abs(wind))}% at ${x}px ${y}px)`
  return layer.animate([{clipPath:wave(0),opacity:.2},{clipPath:wave(180),opacity:1,offset:.64},
    {clipPath:wave(650),opacity:1}],timing)
}

read(publication,style,blow)
