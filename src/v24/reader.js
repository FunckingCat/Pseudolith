import { read } from '../read.js'
import { publication } from './publication.js'
import style from './publication.css'

// A negative impression expands out of the selected word, then releases
// the two edges of the entry to expose its definitions in positive ink.
function invert(link,next,layer) {
  const seed=book.pages[Number(link.dataset.target)].seed
  const box=link.getBoundingClientRect()
  const vertical=seed%2===0, axis=vertical ? 'Y' : 'X'
  const centre=vertical ? box.top+box.height/2 : box.left+box.width/2
  const timing={duration:600,easing:'cubic-bezier(.44,.07,.17,1)'}
  layer.style.transformOrigin=vertical ? `50% ${centre}px` : `${centre}px 50%`
  for(const node of next.main.querySelectorAll('.lead>*,.back')) {
    const scale=vertical ? 'X' : 'Y'
    node.animate([{transform:`scale${scale}(.12)`},{transform:'none',offset:.91},{transform:'none'}],timing)
  }
  return layer.animate([{transform:`scale${axis}(.008)`,filter:'invert(1)'},
    {transform:`scale${axis}(.71)`,filter:'invert(1)',offset:.43},
    {transform:'none',filter:'invert(0)',offset:.88},
    {transform:'none',filter:'none'}],timing)
}

read(publication,style,invert)
