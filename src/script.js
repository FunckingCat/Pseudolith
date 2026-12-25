import {stream} from './score.js'

// A printing sort is also a puppet pattern. Its load-bearing joint is the
// pivot for the eyes, and the same outline survives at paragraph scale.
export function writing(book) {
  const r=stream(book.pages[0].seed^0xad34)
  const family=Math.floor(r()*10), weight=r(), slant=(r()-.5)*.37
  const spread=.42+.59*r(), gap=2+12*r(), cadence=r(), flip=r()<.5
  const shift=Math.floor(64*r()), odd=Math.floor(32*r())*2+1
  const sorts=Array.from({length:64},(_,i)=>{
    const n=(shift+i*odd)%64, a=n&3,b=n>>2&3,d=n>>4
    const parts=[]
    let x=50,y=40
    function mark(data,width=0,cap='butt') {
      parts.push({path:new Path2D(data),width,cap})
    }
    function dot(u,v,rx,ry=rx) {
      const p=new Path2D();p.ellipse(u,v,rx,ry,0,0,7);parts.push({path:p})
    }
    const fat=13+weight*11
    switch(family) {
      case 0: { // a compressed arch with divided feet
        x=22;y=28
        mark(`M22 ${94-11*d}V${23+a*10}Q22 12 51 12Q80 12 80 ${22+b*13}V${a===2 ? 31 : 92-b*9}`,fat)
        mark(`M${d*11} ${38+a*10}H${94-b*8}`,9+weight*7)
        if(d&1) dot(51,80,10,14)
        if(d&2) mark('M5 89H40',10)
        break
      }
      case 1: { // inflated lower-case; the inner hole drifts independently
        x=30;y=45
        mark(`M${24+a*9} 94C-10 87 1 ${3+b*10} ${25+a*7} ${7+b*6}C110 -7 110 ${78-d*12} ${56+d*8} ${84-d*8}ZM${31+a*6} ${20+b*6}q${-12-d*6} 48 9 45q${44-a*6} -32 -9 -45`)
        if(d&1) dot(79,79,14,18)
        if(d&2) dot(19,15,12)
        if(b&1)mark(`M${28+a*10} 52L${89-b*6} ${10+d*3}`,fat*.59,'round')
        if(a&1)mark(`M${75-d*6} 72L${27+a*8} 96H82`,9)
        break
      }
      case 2: { // three chisel bites from a thick upright
        x=30;y=30
        mark(`M5 ${a*8+5}L${34+b*5} 4L${24+a*6} 95L10 ${82-b*6}Z`)
        for(const [j,k] of [a,b,d].entries()) {
          if(j===d && b!==2)continue
          const v=15+31*j
          mark(`M21 ${v}L${92-k*12} ${v-12+k*4}L${72+k*7} ${v+14}Z`)
        }
        if(d===3) mark('M84 9V91',9)
        break
      }
      case 3: { // forked standard with a pendant and a crosspiece
        x=38+8*a;y=46
        mark(`M8 ${7+b*7}L${x} 48L90 ${6+d*9}M${x} 48L${25+d*13} 93`,fat*.7)
        mark(`M${a*12+4} ${66+b*5}L${94-d*7} ${56+a*11}`,10)
        if(b&1) dot(x,16,11)
        if(d&1) dot(15,76,10)
        if(a===3) mark(`M8 ${7+b*7}L90 ${6+d*9}`,8)
        break
      }
      case 4: { // looped signing, a single changing pressure stroke
        x=40;y=54
        const exit=d&1 ? `Q${46+b*8} 95 92 ${87-a*11}` : `C1 91 91 ${107-b*14} 92 ${17+a*22}`
        mark(`M5 ${84-a*18}C${7+b*9} ${a===2?108:-17} 84 ${4+d*12} 40 56`+exit,8+weight*9,'round')
        if(b!==2)mark(`M${21+a*12} ${90-b*8}Q${67-d*9} 35 ${75+d*5} 9`,5+weight*5,'round')
        dot(14+a*10,12+d*6,7)
        break
      }
      case 5: { // interlocking square brackets
        x=16;y=32
        mark(`M${46+a*15} 14H16V${86-b*12}H${29+d*10}M${35+a*9} 86H84V${34+b*12}H${45-d*10}`,fat*.87)
        mark(`M${41+a*5} ${7+12*d}V${76-b*9}`,9+weight*8)
        break
      }
      case 6: { // folded lightning with a return barb
        x=56;y=44
        mark(`M${a*11} 20L${83-b*6} 4L${45+a*4} ${54-d*8}L96 ${33+d*9}L${23+b*12} 98L${45+a*5} 63L4 ${80-b*10}L${40+d*6} 26Z`)
        if(a&1) dot(86,15,9)
        if(b&1) mark('M3 92L32 80',8)
        break
      }
      case 7: { // a stack of open bowls
        x=51;y=47
        for(const [j,k] of [a,b,d].entries()) {
          const v=16+32*j, s=(k&1)?1:-1
          mark(`M${9+5*k} ${v-s*9}Q${44+k*8} ${v+s*24} ${91-4*k} ${v-s*9}`,10+weight*6,'round')
        }
        mark(`M${18+b*14} 13L${32+d*16} 89`,9)
        break
      }
      case 8: { // broad-nib minims, mixed ascenders and short descenders
        x=49;y=30+b*8
        for(const [j,k] of [a,b,d].entries()) {
          const u=6+30*j,v=k*11+4
          if(k===3 && j!==1)dot(u+9,13,9,10)
          const low=k===2 ? 53 : 79
          mark(`M${u} ${v+10}l18 -10l${5-k*3} ${low-v}l${-17+k*2} 12Z`)
        }
        if(b!==0)mark(`M8 ${55+a*10}L90 ${18+b*10}`,8+weight*6)
        if(d&1)mark(`M${22+a*6} 84L90 91`,9)
        break
      }
      case 9: { // two different lobes share one hinge
        x=45;y=48
        const top=a===2 ? 'L80 12L45 48' : `C${95-a*4} -4 105 ${42-b*7} 45 48`
        const foot=d===1 ? 'L76 93' : `C${7+a*10} 53 -3 ${102-d*7} ${90-b*10} ${86-d*8}`
        mark(`M${14+a*10} 91Q${90-b*8} 46 ${17+d*12} 10`+top+foot,fat*.71,'round')
        dot(13+a*6,20+d*6,9)
        if(b&1) dot(81,55+b*6,12)
      }
    }
    return {parts,x,y}
  })
  function sign(c,id,color,outline=0) {
    c.fillStyle=c.strokeStyle=color
    for(const {path,width,cap} of sorts[id].parts) {
      c.lineCap=cap;c.lineJoin=cap==='round'?'round':'bevel'
      if(!width) c.fill(path,'evenodd')
      if(width || outline) {c.lineWidth=(width||0)+outline*2;c.stroke(path)}
    }
  }
  function word(id,size,color) {
    const syllables=book.vocabulary[id].map((token,i)=>{
      const accent=cadence<.33 ? i%2 : cadence>.72 ? i>0 : false
      const h=accent ? .63 : .95
      return {token,h,w:h*spread*(.76+(token%5)*.12)}
    })
    const canvas=document.createElement('canvas'), em=size/110
    const width=syllables.reduce((v,s)=>v+s.w*100+gap,Math.abs(slant)*100+4)
    canvas.className='word';canvas.width=Math.ceil(width*em);canvas.height=size
    const c=canvas.getContext('2d');c.scale(em,em)
    c.translate(2+Math.max(0,slant*100),5);c.transform(1,0,-slant,1,0,0)
    if(book.rtl)syllables.reverse()
    if(gap<5 && family!==1 && syllables.length>1) {
      const level=family%2 ? 24 : 69
      c.fillStyle=color;c.fillRect(22,level,width-Math.abs(slant)*100-48,6)
    }
    for(const {token,h,w} of syllables) {
      c.save();c.translate(flip ? w*100 : 0,(1-h)*(cadence>.72 ? 95 : 10))
      c.scale(flip ? -w : w,h);sign(c,token,color);c.restore()
      c.translate(w*100+gap,0)
    }
    return canvas
  }
  return {word,sign,sorts}
}
