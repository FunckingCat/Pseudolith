import { seedKey, stream } from './base.js'
import { compose as v17 } from './v17/score.js'
import { compose as v18 } from './v18/score.js'
import { compose as v19 } from './v19/score.js'
import { compose as v20 } from './v20/score.js'
import { compose as v21 } from './v21/score.js'
import { compose as v22 } from './v22/score.js'
import { compose as v23 } from './v23/score.js'
import { compose as v24 } from './v24/score.js'
import { compose as v25 } from './v25/score.js'
import { compose as v26 } from './v26/score.js'
import { compose as v27 } from './v27/score.js'
import { compose as v28 } from './v28/score.js'
import { compose as v29 } from './v29/score.js'
import { compose as v30 } from './v30/score.js'
import { compose as v31 } from './v31/score.js'
import { compose as v32 } from './v32/score.js'
import { compose as v33 } from './v33/score.js'
import { compose as v34 } from './v34/score.js'
import { compose as v35 } from './v35/score.js'

const publications=[v17,v18,v19,v20,v21,v22,v23,v24,v25,v26,v27,v28,v29,v30,v31,v32,v33,v34,v35]

export function pairing(phrase) {
  const choose=stream(seedKey(phrase)^0x36ed)
  return {version:17+Math.floor(choose()*publications.length),plate:1+Math.floor(choose()*16)}
}

export function compose(phrase) {
  const {version,plate}=pairing(phrase)
  const book=publications[version-17](phrase)
  book.plate=plate
  return book
}
