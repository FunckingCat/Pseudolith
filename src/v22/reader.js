import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// The clicked leaf is the hinge of the new one. Its normal turns through
// the reader's plane before the inner folds settle against the paper.
function unfold(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const box=link.getBoundingClientRect()
  const x=(box.left+box.right)/2, y=(box.top+box.bottom)/2
  const side=seed%2===0, axis=side ? 'Y' : 'X'
  const turn=(side ? x<innerWidth/2 : y>innerHeight/2) ? 1 : -1
  layer.style.transformOrigin=`${x}px ${y}px`
  const timing={duration:600,easing:'cubic-bezier(.27,.01,.23,1)'}
  const fold=(angle,scale)=>`perspective(2200px) rotate${axis}(${turn*angle}deg) scale(${scale})`
  next.main.querySelector('.model').animate([
    {transform:`rotate(${turn*18}deg) scaleY(.1)`},
    {transform:'rotate(0) scaleY(1.05)',offset:.77},{transform:'none'}],timing)
  return layer.animate([
    {transform:fold(89,.09),filter:'brightness(.5)'},
    {transform:fold(62,.79),filter:'brightness(1.5)',offset:.38},
    {transform:fold(-3,1.02),filter:'brightness(.95)',offset:.83},
    {transform:fold(0,1),filter:'none',offset:.97},
    {transform:fold(0,1),filter:'none'}],timing)
}

read(publication,style,unfold)
