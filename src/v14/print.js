import { writing } from './script.js'
import { publication } from './publication.js'
import { specimen } from '../v13/print.js'

export function print(c,book,id,w,h,t) {
  const leaf=publication(c,book,writing(c,book),specimen(c,book))
  leaf(id,w,h,0,t,t*6,[0,0])
}
