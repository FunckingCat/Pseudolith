import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A travelling highlight reads the next inscription from one edge. The
// angle chosen on the source plate determines the cut.
function expose(link,next,layer,current) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const rect=link.getBoundingClientRect()
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.24,1)'}
  const horizontal=seed%2===0
  const slant=(current.control.valueAsNumber/1000-.5)*68
  const opening=(lo,hi,tilt)=>{
    const points=[[lo,0],[hi,0],[hi+tilt,100],[lo+tilt,100]]
    return 'polygon('+points.map(([x,y])=>horizontal ? `${x}% ${y}%` : `${y}% ${x}%`).join(',')+')'
  }
  const origin=horizontal ? (rect.left+rect.width/2)/innerWidth*100 : (rect.top+rect.height/2)/innerHeight*100
  const plate=next.main.querySelector('.engraving')
  plate.animate([{transform:'scale(2.1)',filter:'contrast(2) brightness(2)'},
    {transform:'scale(1.02)',filter:'contrast(.86)',offset:.81},{transform:'none',filter:'none'}],timing)
  const title=next.main.querySelector('h1 .word')
  title.animate([{filter:'blur(8px)',opacity:0},
    {filter:'blur(0px)',opacity:1,offset:.87},{filter:'none',opacity:1}],timing)
  return layer.animate([{clipPath:opening(origin,origin,0)},
    {clipPath:opening(origin-20,origin+20,slant),offset:.39},
    {clipPath:opening(-10,110,0),offset:.95},{clipPath:opening(-10,110,0)}],timing)
}

read(publication,style,expose)
