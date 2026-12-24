// A punch leaves a quadrant for a second cut. The other hands pair
// folded uprights, hang cuts from a continuous fold, or share a diagonal.
const hands = [
  [[
    'M46 4V27Q27 27 27 49Q27 79 58 79V54H96Q96 96 49 96Q4 96 4 51Q4 6 46 4Z',
    'M5 5H45V44A28 28 0 0 0 73 72V53H95V95H46V83Q15 77 19 43L27 25H5Z',
    'M45 4Q45 57 4 57V28Q24 28 24 4ZM5 68Q49 68 51 54H96L77 74H54V96Q16 96 5 68Z',
    'M4 96V47Q4 5 45 5V47H24V64Q52 47 96 55Q94 94 58 96L69 74Q23 77 4 96Z',
    'M7 5H45L22 54H73L95 92H64Q64 68 39 68V96Q-10 87 7 5Z',
    'M4 6Q45 6 45 42Q19 27 19 51H96V74H48Q48 95 18 95L30 74H4Z',
    'M4 5H44V23H23V42Q52 43 52 96H23V65H4ZM62 95V54Q95 54 95 78Z',
    'M44 4L34 34Q4 47 34 68L45 52H95Q95 96 42 96Q4 96 4 56V24Z'
  ],[
    'M55 5A40 40 0 0 1 95 45H55Z', 'M55 4H95V44Q55 44 55 4Z',
    'M55 45V5H95V20H72V45Z', 'M55 45Q55 5 95 5V25L75 45Z',
    'M55 5L95 24L55 45Z', 'M55 5H71V44H55ZM82 5H95V31H82Z',
    'M55 25A20 20 0 1 1 95 25A20 20 0 1 1 55 25Z', 'M55 5H95L79 20V45H63V20Z'
  ]],
  [[
    'M5 4H43V23Q23 23 23 45V78L5 96Z',
    'M5 5Q44 5 44 45L24 36V96L5 76V54L15 41Z',
    'M5 31L43 4V42Q21 42 21 64L43 52V75L5 95Z',
    'M6 4L25 20V64Q25 84 44 66V96Q6 96 6 63ZM36 5H45V36H36Z',
    'M5 5H43Q43 30 23 39V95H5V63L15 52H5ZM34 60L44 48V82H34Z',
    'M5 4L43 29V53L23 40V56L43 70Q43 96 5 96Z',
    'M44 5V27H23V47H43V63H23V79L5 96V26Z',
    'M5 6H22V49H5ZM44 5V95L5 68Q27 68 27 39V23Z'
  ],null],
  [[
    'M0 34H100V46H72Q72 81 24 96L44 65V46H0Z',
    'M0 34H24L63 70V34H100V46H85V96Q38 96 14 46H0Z',
    'M0 34H100V46H49V72L75 55V78L22 96V46H0Z',
    'M0 34H35V61L67 34H100V46H84L58 70L82 96H52L35 79L10 93V46H0Z',
    'M0 34Q48 34 48 73Q62 65 62 34H100V46H86Q86 96 22 96Q38 46 0 46Z',
    'M0 34H22L49 52V34H100V46H77V79L57 96V71L10 46H0Z',
    'M0 34H100V46H67L84 77Q42 77 42 46H32V96L11 77V46H0Z',
    'M0 34H48V53L75 34H100V46H90L20 96V46H0Z'
  ],[
    'M15 24L48 3H78L50 24Z', 'M23 3H78V24H55Z',
    'M15 24V4H41V24ZM55 24L84 3V24Z', 'M22 24L49 3L79 24Z',
    'M17 3L46 13L75 3V24H42Z', 'M20 3H44V24H20Z',
    'M17 24V3H83L65 14H40V24Z', 'M20 3H46V24ZM57 3H83V24Z'
  ]],
  [[
    'M4 90V35Q4 4 35 4H90L70 24H36Q24 24 24 36V70Z',
    'M4 4H89Q54 39 22 22Q39 54 4 89Z',
    'M4 4H32L56 28L42 51L24 33V70L4 90ZM50 4H90L70 24Z',
    'M5 5H89L49 45V24H25V69L5 89Z',
    'M5 89V40L40 5H65L25 45V69ZM5 5H24L5 24ZM37 57L85 9Q85 38 37 57Z',
    'M4 4Q54 4 54 40H38Q19 40 4 60ZM65 29V4H90Z',
    'M4 4H90L72 22H22V34H60L37 57H4ZM4 69H25L4 90Z',
    'M4 48Q40 48 40 4H89L67 26H51Q49 61 4 90ZM4 4H28Q28 28 4 28Z'
  ],null]
]

export function writing(c,book) {
  const {hand,pen,bend,spread,orbit,lean} = book
  const [roots,marks] = hands[hand]
  const angle = hand===2 ? (orbit>.5 ? Math.PI : 0) : Math.PI/2*Math.floor(4*spread)
  const split = .75+.5*pen
  const left = new DOMMatrix(), right = new DOMMatrix()
  if (hand===1) {
    left.scaleSelf(split,1)
    right.translateSelf(100,lean<0 ? 100 : 0).scaleSelf(split-2,lean<0 ? -1 : 1)
  } else if (hand===2) {
    const fold = 28+24*spread
    left.translateSelf(0,fold).scaleSelf(1,(96-fold)/62).translateSelf(0,-34)
    right.scaleSelf(1,(fold-10)/24)
  } else if (hand===3) {
    right.translateSelf(100,100).scaleSelf(-1,-1)
    if (lean<0) right.rotateSelf(90).scaleSelf(1,-1)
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
    ctx.fillStyle = color
    ctx.fill(types[id&63])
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

  function word(id,x,y,size,color,count=4,limit=count*size,ctx=c) {
    const run = []
    let advance = 0
    for (let i=0;i<count;i++) {
      const glyph = letter(id,i)
      const width = [.96,.66+spread*.18,.62+(glyph%4)*.11,.86][hand]
      const current = profile(glyph)
      const prev = run.at(-1)
      // Lap the connecting fold slightly to prevent hairlines at large sizes.
      if (prev && hand===2) advance = prev.start+prev.width*.99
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
      draw(letter.glyph,x+(rtl ? units*em-center : center),y,letter.width*em,em,color,1,ctx)
    }
    return units*em
  }
  return {sign,word}
}
