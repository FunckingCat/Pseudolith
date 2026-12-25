import { writing } from '../v14/script.js'
import { nacre } from './nacre.js'
import { strata } from './strata.js'

export function print(c,book,id,w,h,t) {
  const page=book.pages[id]
  page.cut??=writing(c,book).opening(id)
  const draw=book.printed || (page.use+book.hand)%5===0 ? strata : nacre
  draw(c,book,id,w,h,t,t*6)
}
