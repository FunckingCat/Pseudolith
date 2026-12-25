import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

function cut(link,next,layer) {
  // The title of the cited work opens at the word or print being read.
  const source=link.getBoundingClientRect()
  const {main}=next
  const edge=`inset(${Math.max(0,source.top)}px ${innerWidth-source.right}px ${Math.max(0,innerHeight-source.bottom)}px ${source.left}px)`
  const timing={duration:600,easing:'cubic-bezier(.58,.04,.2,1)',fill:'forwards'}
  const across=book.binding%2===0
  const seam=across ? `inset(${Math.max(0,source.top)*.62}px 0 ${Math.max(0,innerHeight-source.bottom)*.62}px 0)`
    : `inset(0 ${(innerWidth-source.right)*.55}px 0 ${source.left*.55}px)`
  const turn=layer.animate([{clipPath:edge},{clipPath:seam,offset:.46},{clipPath:'inset(0)'}],timing)
  const title=main.querySelector('h1 .word')
  const dest=title.getBoundingClientRect()
  const dx=source.x+source.width/2-dest.x-dest.width/2
  const dy=source.y+source.height/2-dest.y-dest.height/2
  title.animate([{transform:`translate(${dx}px,${dy}px) scale(${Math.min(1,source.height/dest.height)})`},{transform:'none'}],{...timing,fill:'none'})
  return turn
}

read(publication,style,cut)
