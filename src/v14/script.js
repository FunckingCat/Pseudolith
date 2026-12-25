// Each hand has its own joints: enclosure and heart, paired cuts,
// a travelling brush and its drops, or two tiers of a carved block.
const hands = [
  [[
    'M19 48C-3 15 23 7 50 7Q93 7 93 48T50 93Q7 93 7 68Q7 57 17 61',
    'M53 8Q92 8 92 44V92H49Q8 92 8 51Q8 25 33 8V18',
    'M9 33Q50 -17 91 33Q98 48 78 77Q50 109 22 77Q7 59 9 33ZM17 10H8',
    'M70 85Q50 102 30 85Q-10 53 24 22Q50 -5 76 22Q100 43 85 61M92 79V92H81',
    'M8 80V29Q8 8 32 8H68Q92 8 92 29V51Q92 92 54 92Q31 92 25 80',
    'M12 12Q36 22 54 11C99 -7 108 85 57 85Q7 101 12 12ZM81 90H91',
    'M26 92Q7 83 7 50T43 17Q87 -10 92 53Q92 89 47 92V82',
    'M7 67Q21 60 12 39Q1 8 50 8T88 39Q79 60 93 67Q50 113 7 67Z'
  ],[
    'M34 41Q49 20 65 42V64H40V55', 'M36 34V51Q36 76 64 58V34',
    'M35 50Q47 15 65 50Q47 85 35 50Z', 'M35 44H65M44 63H56',
    'M37 64Q37 33 64 33M59 60V62', 'M33 53Q46 25 54 50T68 48',
    'M35 36Q66 36 66 64L38 58', 'M38 40V60M62 36V51'
  ]],
  [[
    'M4 13L46 6L20 30L15 94ZM44 32L35 80L29 50Z',
    'M5 8L44 43L9 34L44 58L5 92L16 59Z',
    'M6 22L39 5L28 63L9 82ZM19 95L45 51L43 81Z',
    'M6 6L24 15L12 78ZM26 20L47 10L32 94Z',
    'M4 17L46 6L20 28ZM6 32L45 28L24 46L18 95Z',
    'M4 46L42 5L23 43L46 91L8 70L21 65Z',
    'M6 5L46 25L21 26L45 53L8 92L20 51Z',
    'M5 8L42 15L12 38ZM5 43L42 42L10 62ZM5 71L45 58L20 95Z'
  ],null],
  [[
    'M0 56C75 68 19 5 64 4C51 19 81 60 100 56V61C62 66 55 42 54 31Q51 72 0 61Z',
    'M0 56C69 56 48 1 32 25C24 39 74 61 100 56V61C12 66 4 12 40 9C83 5 56 66 0 61Z',
    'M0 56Q24 54 23 9Q40 17 36 46Q60 41 74 4Q68 58 100 56V61Q66 65 59 39Q37 61 0 61Z',
    'M0 56C36 61 9 17 42 13L87 5C73 23 35 14 35 32Q39 60 100 56V61C48 68 31 52 27 41Q25 64 0 61Z',
    'M0 56Q28 56 54 5C59 26 24 48 56 49Q77 48 88 16Q89 55 100 56V61Q75 62 76 46Q44 66 32 47Q19 63 0 61Z',
    'M0 56Q47 56 67 5Q90 26 51 41Q64 57 100 56V61Q60 66 37 47Q15 63 0 61Z',
    'M0 56Q22 57 28 23Q44 29 38 47Q56 28 54 5Q74 9 63 43Q72 59 100 56V61Q65 64 54 40Q30 66 0 61Z',
    'M0 56C48 57 6 2 65 6Q38 14 45 38Q75 19 82 30Q51 39 49 48Q61 59 100 56V61Q62 65 36 52Q20 65 0 61Z'
  ],[
    'M34 70Q48 73 43 95Q25 83 34 70', 'M35 93Q55 85 57 70L71 73Q62 94 35 93',
    'M26 73Q56 89 74 71Q63 106 26 73', 'M28 75L43 70L38 86ZM52 79L69 73L62 91Z',
    'M32 89Q41 58 68 80Q49 77 32 89', 'M25 77L38 69L45 81L32 90ZM54 77L66 71L63 84Z',
    'M30 80Q62 61 63 94Q54 79 30 80', 'M33 71L66 73Q47 78 46 97Z'
  ]],
  [[
    'M6 45V6H65V20H83V6H94V45H51V32H67V27H40V45Z',
    'M6 45V26H22V6H53V19H37V32H66V6H94V45Z',
    'M6 6H94V20H54V45H37V20H24V45H6ZM67 30H94V45H67Z',
    'M6 45V6H27V31H41V16H57V31H73V6H94V45Z',
    'M6 6H36V18H63V6H94V32H77V45H21V32H6Z',
    'M6 45V6H94V45H74V19H59V34H44V19H29V45Z',
    'M6 6H55V20H34V45H6ZM66 6H94V45H47V32H66Z',
    'M6 6H22V22H36V6H94V32H78V45H60V21H47V45H6Z'
  ],null]
]

export function writing(c,book) {
  const {hand,pen,bend,spread,orbit,lean} = book
  const [roots,marks] = hands[hand]
  const angle = hand===2 ? (lean<0 ? Math.PI : 0) : Math.PI/2*Math.floor(4*spread)
  const split = .75+.5*pen
  const left = new DOMMatrix(), right = new DOMMatrix()
  if (hand===1) {
    left.scaleSelf(split,1)
    right.translateSelf(100,lean<0 ? 100 : 0).scaleSelf(split-2,lean<0 ? -1 : 1)
  } else if (hand===3) {
    left.scaleSelf(1,split)
    right.translateSelf(lean<0 ? 100 : 0,100).scaleSelf(lean<0 ? -1 : 1,split-2)
  }
  // Use two three-bit components; their combination distinguishes 64 pages.
  const strides = [5,13,19,27]
  const index = id => (id*strides[Math.floor(orbit*4)]+Math.floor(bend*64)) & 63
  const types = Array.from({length:64}, (_,n) => {
    const root = (n+4*(n>>3)) & 7, mark = ((n>>3)^root^Math.floor(pen*8))&7
    const path = new Path2D()
    path.addPath(new Path2D(roots[root]),left)
    path.addPath(new Path2D((marks || roots)[mark]),right)
    return path
  })

  function draw(id,x,y,width,height,color,opacity=1,ctx=c) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(width/100,height/100)
    ctx.rotate(angle)
    ctx.translate(-50,-50)
    ctx.globalAlpha *= opacity
    if (hand===0) {
      ctx.setLineDash([])
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.lineWidth = 7+pen*3
      ctx.strokeStyle = color
      ctx.stroke(types[id&63])
    } else {
      ctx.fillStyle = color
      ctx.fill(types[id&63])
    }
    ctx.restore()
  }

  function sign(id,x,y,size,color,opacity=1) {
    draw(index(id),x,y,size,size,color,opacity)
  }

  // Cut the side bearings from actual ink, not from the one-em construction
  // square. Sixteen horizontal bands preserve the clearance around diagonals.
  const profiles = []
  function profile(glyph) {
    if (profiles[glyph]) return profiles[glyph]
    const tile = document.createElement('canvas')
    tile.width=tile.height=64
    const probe = tile.getContext('2d')
    draw(glyph,32,32,64,64,'black',1,probe)
    const data = probe.getImageData(0,0,64,64).data
    const left=Array(16).fill(1), right=Array(16).fill(0)
    for (let i=0;i<4096;i++) {
      if (data[i*4+3]<8) continue
      const row = i>>8, x = (i%64)/64
      left[row]=Math.min(left[row],x)
      right[row]=Math.max(right[row],x+1/64)
    }
    return profiles[glyph]={left,right}
  }

  function letter(id,i) {
    const stem=book.vocabulary[id&63]
    return index(stem[i] ?? (id+strides[i%4]*i)&63)
  }

  function arc(id,cx,cy,rx,ry,size,color,count) {
    // Leave room for the corners of a rotated glyph, including its diacritic.
    const top = cy+ry*Math.min(...opening(id).map(([,y])=>y))
    const gap = Math.max(6,size*.19)
    const em = Math.min(size,(top-2*gap)/1.82)
    for (let j=0;j<count;j++) {
      const a = (j-(count-1)/2)*em*1.23/rx
      const rise = .32*em*Math.cos(Math.PI*(j/(count-1)-.5))
      c.save()
      c.translate(cx+rx*Math.sin(a),top-gap-em*.71-rise)
      c.rotate(a*.55)
      draw(letter(id,j),0,0,em,em,color)
      c.restore()
    }
  }

  function word(id,x,y,size,color,count=4,limit=count*size) {
    const run = []
    let advance = 0
    for (let i=0;i<count;i++) {
      const glyph = letter(id,i)
      const width = [.96,.66+spread*.18,.62+(glyph%4)*.11,.86][hand]
      const current = profile(glyph)
      const prev = run.at(-1)
      if (prev && hand===2) advance = prev.start+prev.width
      else if (prev) {
        let fit = 0
        for (let j=0;j<16;j++) {
          const near = Math.min(current.left[j],current.left[j-1]??1,current.left[j+1]??1)
          fit = Math.max(fit,prev.profile.right[j]*prev.width-near*width)
        }
        const gap = Math.max(1.7/size, size>32 ? .075 : .14)
        advance = prev.start+fit+gap
      } else advance = -width*Math.min(...current.left)
      run.push({glyph,width,profile:current,start:advance})
    }
    const last = run.at(-1)
    const units = last.start+last.width*Math.max(...last.profile.right)
    const em = Math.min(size,limit/units)
    if (!color) return units*em
    for (const letter of run) {
      const center = (letter.start+letter.width/2)*em
      const rtl = hand===2
      draw(letter.glyph,x+(rtl ? units*em-center : center),y,letter.width*em,em,color)
    }
    return units*em
  }
  // The cut of the first letter also defines the section of a vaulted room.
  // Retain a clear core through narrow strokes and gaps between diacritics.
  function opening(id) {
    const {left,right} = profile(index(id))
    const outline = []
    for (const side of [-1,1]) {
      const edge = side===1 ? right : left
      for (let i=0;i<16;i++) {
        const j = side===1 ? i : 15-i
        const y = (j+.5)/8-1
        const reach = Math.max(.28,side*(edge[j]-.5)*2)
        const x = side*(.35+.65*reach)
        if (hand===3) outline.push([x,y-1/16*side],[x,y+1/16*side])
        else outline.push([x,y])
      }
    }
    return outline
  }
  return {sign,word,opening,arc}
}
