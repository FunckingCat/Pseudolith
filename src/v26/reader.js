import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A reply arrives in separate passes; the borrowed ink settles first.
function deliver(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const box=link.getBoundingClientRect()
  const timing={duration:600,easing:'cubic-bezier(.3,.17,.22,1)'}
  const sign=seed%2 ? 1 : -1
  for(const [i,node] of next.main.querySelectorAll('.lead .impression, .lead .copy, .heading, .back').entries()) {
    const rect=node.getBoundingClientRect()
    const x=box.left-rect.left,y=box.top-rect.top
    const off=(i%2 ? -1 : 1)*sign
    node.animate([{translate:`${x}px ${y}px`,rotate:`${off*23}deg`,scale:'.28'},
      {translate:`${off*6}vw ${i%3*3}vh`,rotate:`${off*5}deg`,scale:'1',offset:.39},
      {translate:'0px 0px',rotate:'0deg',scale:'1',offset:.94},
      {translate:'0px 0px',rotate:'0deg',scale:'1'}],timing)
  }
  return layer.animate([{opacity:0,translate:`${sign*32}vw 0px`,rotate:`${sign*8}deg`},
    {opacity:.94,translate:'0px 0px',rotate:'0deg',offset:.57},
    {opacity:1,translate:'0px 0px',rotate:'0deg'}],timing)
}

read(publication,style,deliver)
