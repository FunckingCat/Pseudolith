import { writing } from '../v14/script.js'
import { print as relief } from '../v11/relief.js'
import { procession } from './procession.js'

export function specimen(c,book) {
  return (id,x,y,w,h,t)=>{
    c.save();c.translate(x,y)
    relief(c,book,id,w,h,t)
    c.restore()
  }
}

export function print(c,book,id,w,h,t) {
  procession(c,book,book.pages[id],w,h,t,t*6,[0,0],specimen(c,book),writing(c,book).word)
}
