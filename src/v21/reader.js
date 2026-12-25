import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// Successive strips catch the new viewpoint at different times. Both
// imprints stay on one surface; no duplicate DOM or speculative network.
function develop(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const box=link.getBoundingClientRect()
  const n=6+seed%11, vertical=seed%2===0
  const origin=vertical ? (box.left+box.width/2)/innerWidth : (box.top+box.height/2)/innerHeight
  const timing={duration:600,easing:'cubic-bezier(.36,.03,.24,1)'}
  const mask=t=>{
    const list=[]
    for(let i=0;i<n;i++) {
      const q=Math.max(0,Math.min(1,2.4*t-1.3*Math.abs((i+.5)/n-origin)))
      const a=i/n,b=(i+q)/n
      for (const [x,y] of [[a,0],[a,1],[b,1],[b,0]]) list.push(vertical ? `${100*x}% ${100*y}%` : `${100*y}% ${100*x}%`)
    }
    return `polygon(${list.join(',')})`
  }
  const stages=Array.from({length:11},(_,i)=>({clipPath:mask(i/10)}))
  next.main.querySelector('button.reverse').animate([{transform:'scale(1.3)',filter:'contrast(3) saturate(.1)'},
    {transform:'none',filter:'none'}],timing)
  return layer.animate(stages,timing)
}

read(publication,style,develop)
