import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// Approach a reference through the exact projection it previewed. The
// outgoing plane passes the eye while the new writing comes into focus.
function enterField(link,next,layer,current) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const source=link.getBoundingClientRect()
  const x=source.x+source.width/2, y=source.y+source.height/2
  const timing={duration:600,easing:'cubic-bezier(.49,.04,.22,1)',fill:'forwards'}
  const dir=seed%2 ? -1 : 1
  const slant=(seed%9-4)*9
  const aperture=seed%3===0 ? (r,x,y)=>`ellipse(${r*2}px ${r*.53}px at ${x}px ${y}px)`
    : seed%3===1 ? (r,x,y)=>`ellipse(${r*.48}px ${r*2}px at ${x}px ${y}px)`
    : (r,x,y)=>`circle(${r}px at ${x}px ${y}px)`
  const range=Math.hypot(innerWidth,innerHeight)
  const skyBefore=current.main.querySelector('.space')
  skyBefore.style.transformOrigin=`${x}px ${y}px`
  skyBefore.animate([{transform:'none'},
    {transform:`perspective(850px) translateZ(490px) rotateZ(${dir*11}deg)`,opacity:.14}],timing)
  const sky=next.main.querySelector('.space')
  sky.animate([{transform:`scale(.48) rotate(${slant}deg)`,filter:'saturate(240%) brightness(3)'},
    {transform:'scale(1.13)',filter:'brightness(1.4)',offset:.73},
    {transform:'none',filter:'none'}],{...timing,fill:'none'})
  const title=next.main.querySelector('h1 .word')
  const dest=title.getBoundingClientRect()
  const dx=x-(dest.x+dest.width/2),dy=y-(dest.y+dest.height/2)
  title.animate([{transform:`translate(${dx}px,${dy}px) scale(.15)`,opacity:0},
    {transform:`translate(${dx*.4}px,${dy*.4}px) scale(.69)`,opacity:.9,offset:.49},
    {transform:'none',opacity:1,offset:.94},{transform:'none'}],{...timing,fill:'none'})
  next.main.querySelectorAll('.lead p,.lead .call,.body,.back').forEach(node=>{
    node.animate([{opacity:0,transform:`translateY(${dir*25}px)`},{opacity:0,offset:.42},
      {opacity:1,transform:'none'}],{...timing,fill:'none'})
  })
  return layer.animate([{clipPath:aperture(1,x,y)},
    {clipPath:aperture(range*.27,x,y),offset:.4},
    {clipPath:aperture(range*1.2,innerWidth/2,innerHeight/2)}],timing)
}

read(publication,style,enterField)
