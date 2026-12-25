import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// The act grows out of its own billing. Stop with the new page at its
// natural size so browser navigation and preview settle at the same place.
function changeCast(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const source=link.getBoundingClientRect()
  const x=source.left+source.width/2,y=source.top+source.height/2
  const pivot=`${x}px ${y}px`
  const timing={duration:600,easing:'cubic-bezier(.36,.04,.13,1)'}
  const sign=seed%2 ? 1 : -1
  const film=next.main.querySelector('.venue')
  const head=next.main.querySelector('h1 .word')
  const dest=head.getBoundingClientRect()
  const dx=x-dest.left-dest.width/2,dy=y-dest.top-dest.height/2
  head.animate([
    {transform:`translate(${dx}px,${dy}px) rotate(${sign*25}deg) scale(.14)`},
    {transform:`translate(${dx*.2}px,${dy*.2}px) rotate(${-sign*7}deg) scale(1.17,.85)`,offset:.56},
    {transform:'scale(.96,1.05)',offset:.79},{transform:'none',offset:.94},{transform:'none'}
  ],timing)
  film.animate([{transform:`translateY(${sign*82}vh) scale(1.5,.4)`},
    {transform:'scale(.86,1.15)',offset:.62},{transform:'scale(1.07,.91)',offset:.8},{transform:'none'}],timing)
  for(const [i,node] of next.main.querySelectorAll('.lead .role,.lead p,.admit,.back,.body').entries()) {
    node.animate([{opacity:0,transform:`translateY(${sign*60}px)`},
      {opacity:0,offset:.36+.04*i},{opacity:1,transform:'none'}],timing)
  }
  layer.style.transformOrigin=pivot
  return layer.animate([{transform:`rotate(${sign*12}deg) scale(.05,.01)`,borderRadius:'80%'},
    {transform:`rotate(${-sign*3}deg) scale(1.12,.78)`,borderRadius:'30%',offset:.47},
    {transform:'scale(.98,1.07)',borderRadius:'0',offset:.7},
    {transform:'none',offset:.91},{transform:'none'}],timing)
}

read(publication,style,changeCast)
