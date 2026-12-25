import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A clicked frame fills the sheet. The two actors enter from opposite
// edges, like successive cels sliding beneath a single aperture.
function cut(link,next,layer) {
  const box=link.getBoundingClientRect()
  const timing={duration:600,easing:'cubic-bezier(.51,.06,.15,1)'}
  const x=box.left+box.width*.5,y=box.top+box.height*.5
  const origin=`${x}px ${y}px`
  for(const [i,key] of next.main.querySelectorAll('.actor').entries()) {
    const sign=(i===0)!==book.rtl ? -1 : 1
    key.animate([{translate:`${sign*115}% 0`},{translate:`${-sign*7}% 0`,offset:.65},{translate:'0 0'}],timing)
  }
  return layer.animate([
    {transformOrigin:origin,transform:'scale(.06)',outline:'45px solid var(--ink)'},
    {transformOrigin:origin,transform:'scale(.8)',outline:'6px solid var(--ink)',offset:.52},
    {transformOrigin:origin,transform:'scale(1)',outline:'0 solid var(--ink)'}
  ],timing)
}

read(publication,style,cut)
