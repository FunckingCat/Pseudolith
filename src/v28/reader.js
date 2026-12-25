import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A warm patch bleeds across the old page, revealing the next colourway
// at a slightly different rate along each of the two paper axes.
function bleed(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const box=link.getBoundingClientRect()
  const timing={duration:600,easing:'cubic-bezier(.39,.02,.22,1)'}
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const ground=next.main.querySelector('.thermal')
  ground.animate([{filter:'saturate(3) blur(32px)',scale:'1.52'},
    {filter:'saturate(1.7) blur(6px)',scale:'.93',offset:.65},{filter:'none',scale:'1'}],timing)
  const petals=3+seed%9, direction=seed%2 ? 1 : -1
  const edge=t=>{
    const points=[]
    for(let i=0;i<60;i++) {
      const a=i/30*Math.PI
      const length=t*(1.9+.3*Math.cos(a*petals+t*direction*4)+.17*Math.sin(a*7))
      points.push(`${x+length*innerWidth*Math.cos(a)}px ${y+length*innerHeight*Math.sin(a)}px`)
    }
    return `polygon(${points.join(',')})`
  }
  return layer.animate(Array.from({length:12},(_,i)=>({clipPath:edge(i/11)})),timing)
}

read(publication,style,bleed)
