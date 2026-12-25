import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A picked thread releases its neighbours. Alternate bundles enter from
// opposite selvedges; their order follows the point that was pulled.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const across=book.pages[0].seed%2===0
  const origin=Math.min(1,Math.max(0,across?(box.top+box.height/2)/innerHeight:(box.left+box.width/2)/innerWidth))
  const count=26+book.pages[0].use*5
  const point=(x,y)=>across?`${x}% ${y}%`:`${y}% ${x}%`
  const frames=Array.from({length:13},(_,step)=>{
    const path=[]
    for(let i=0;i<count;i++) {
      const a=i*100/count,b=(i+1)*100/count+.08
      const delay=.37*Math.abs(i/count-origin)+.12*Math.abs(Math.sin(i*53))
      const amount=100*Math.max(0,Math.min(1,step/8-delay))
      const start=i%2?100:0,end=i%2?100-amount:amount
      path.push(point(0,0),point(start,a),point(end,a),point(end,b),point(start,b),point(start,a),point(0,0))
    }
    return {clipPath:`polygon(${path.join(',')})`}
  })
  return layer.animate(frames,{duration:600,easing:'ease-in-out',fill:'forwards'})
}

read(publication,style,cut)
