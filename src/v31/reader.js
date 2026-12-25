import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// Two halves of a diagonal section pull apart at the chosen detail.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const timing={duration:600,easing:'cubic-bezier(.49,.07,.17,1)'}
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const slope=(book.rtl ? -1 : 1)*(.18+.5*book.tone)
  const start=y-slope*x,end=start+slope*innerWidth
  function aperture(width) {
    return `polygon(0 ${start-width}px,100% ${end-width}px,100% ${end+width}px,0 ${start+width}px)`
  }
  const extent=Math.max(innerHeight-Math.min(start,end),start,end)
  for(const image of next.main.querySelectorAll('.casting')) {
    image.animate([{transform:`translate(${slope*60}vw, -48vh) scale(1.7)`},
      {transform:'translate(0,0) scale(1)',offset:.91}],timing)
  }
  const title=next.main.querySelector('h1')
  const rect=title.getBoundingClientRect()
  title.animate([{transform:`translate(${x-rect.left-rect.width/2}px,${y-rect.top-rect.height/2}px) scale(.24)`},
    {transform:'none',offset:.84}],timing)
  return layer.animate([
    {clipPath:aperture(0),background:book.dye},
    {clipPath:aperture(extent*.23),background:book.paper,offset:.46},
    {clipPath:aperture(extent+2),background:book.paper}
  ],timing)
}

read(publication,style,cut)
