import {stream} from './score.js'

// Contact can erase a wall, graft a tooth, pinch a grain or join two branches.
// A world sets the rule for its growing ends separately from the interior.
export function cell(book) {
  const r=stream(book.pages[0].seed^0x63656c6c), int=n=>Math.floor(r()*n)
  const body=int(4), columns=3+int(2), rows=columns===3 ? 4 : 3+int(2)
  const skew=int(3)-1, axis=.15+.7*r(), drift=r(), split=.02+.08*r(), weight=r(), corner=int(4)
  const turn=int(2), flip=int(2), lift=int(2), tip=int(4)
  const lattice=int(5), offset=lattice===1, slope=lattice===0 && (r()<.5 ? -1 : 1)
  const pitch=columns===3 ? 3 : 2, step=rows===3 ? 3 : 2
  const w=pitch*columns+1+(slope ? 3 : offset ? 1 : 0), h=step*rows+1
  const dx=[1,0,-1,0], dy=[0,1,0,-1]
  function grow() {
    const colony=new Set(), buds=[]
    const target=5+int(columns*rows*.41)
    let x=int(columns),y=int(rows),d=int(4)
    // Staggered rows touch across alternating diagonals instead of straight up.
    const across=k=>offset && k%2 ? (y%2 ? 1 : -1) : dx[k]
    function near(k) {
      const a=x+across(k)
      return a>=0 && a<columns && colony.has(a+(y+dy[k])*columns)
    }
    for(let i=0;i<48 && buds.length<target;i++) {
      const pos=x+y*columns
      if(!colony.has(pos)) {
        colony.add(pos);buds.push([x,y])
      }
      if(r()<split) {x=int(columns);y=int(rows);continue}
      if(r()>drift*.64) d=(r()<axis ? 1 : 0)+2*int(2)
      const a=x+across(d), b=y+dy[d]
      if(a<0 || b<0 || a>=columns || b>=rows || near(d)) {
        ;[x,y]=buds[int(buds.length)];d=int(4)
      } else {
        x=a;y=b
      }
    }
    const mask=new Uint16Array(h)
    function ink(x,y) {
      if(slope) x+=Math.floor((slope<0 ? h-1-y : y)*4/h)
      if(x>=0 && x<w && y>=0 && y<h) mask[y]|=1<<x
    }
    for([x,y] of buds) {
      const u=x*pitch+(offset ? y%2 : 0),v=y*step
      const mode=near(0)+near(1)+near(2)+near(3)<2 ? tip : body
      if(mode===0) {
        // Two pools erase their common wall. One side drains away.
        for(let k=0;k<4;k++) if(!near(k)) {
          const horizontal=k%2, length=horizontal ? pitch : step
          for(let t=0;t<=length;t++) if(k!==corner || t!==1)
            ink(u+(horizontal ? t : k===0 ? pitch : 0),v+(horizontal ? k===1 ? step : 0 : t))
        }
        if(near(corner) && !near((corner+1)%4) && r()<weight) ink(u+1,v+1)
      } else if(mode===1) {
        // Columns sprout lateral teeth only at a break.
        const a=u+1+skew*(y%2)
        for(let t=0;t<step;t++) ink(a,v+t)
        if(near(0) && (!near(1) || near(3))) {
          for(let t=0;t<pitch;t++) ink(a+t,v+lift)
        } else if(!near(3)) ink(a-1,v)
        if(!near(1)) {ink(a,v+step);ink(a+1,v+step)}
        if(r()<weight) ink(a+1,v+1)
      } else if(mode===2) {
        // Diamond grains swell into exposed space.
        const b=v+1+skew*(x%2)
        ink(u+1,b);ink(u+2,b);ink(u+1,b-1)
        if(!near(2)) ink(u,b)
        if(!near(1) || r()<weight) ink(u+1,b+1)
        if(near(0) && near(3)) ink(u+2,b-1)
      } else {
        // Branches share a joint, leaving spurs on the free side.
        ink(u+1,v+1)
        for(let k=0;k<4;k++) if(near(k)) {
          const reach=k<2 ? (k%2 ? step : pitch)-1 : 1
          for(let t=1;t<=reach;t++) ink(u+1+t*dx[k],v+1+t*dy[k])
        }
        if(!near(corner)) {
          ink(u+1+dx[corner]+skew*dy[corner],v+1+dy[corner]+skew*dx[corner])
          if(r()<weight) ink(u+1+dx[corner],v+1+dy[corner])
        }
      }
    }
    // Compare the actual shapes, not their positions in the growth field.
    let left=w,right=0,top=h,bottom=0
    for(let j=0;j<h;j++) if(mask[j]) {
      top=Math.min(top,j);bottom=j
      left=Math.min(left,31-Math.clz32(mask[j]&-mask[j]))
      right=Math.max(right,31-Math.clz32(mask[j]))
    }
    const width=right-left+1,height=bottom-top+1
    const glyph=new Uint16Array(h)
    for(let j=0;j<height;j++) glyph[j+((h-height)>>1)]=(mask[j+top]>>left)<<((w-width)>>1)
    return glyph
  }

  const letters=[], paths=[]
  for(let id=0;id<64;id++) {
    let best, separation=3
    for(let trial=0;trial<24 && separation<12;trial++) {
      const g=grow()
      let distance=bits(g)-6
      for(const other of letters) {
        if(distance<=separation) break
        distance=Math.min(distance,bits(g,other))
      }
      if(distance>separation) {separation=distance;best=g}
    }
    if(!best) throw Error('Could not separate cell glyphs')
    letters.push(best)
  }
  function bits(mask,other) {
    let n=0
    for(let y=0;y<h;y++) {
      let v=mask[y]^(other ? other[y] : 0)
      while(v) {n++;v&=v-1}
    }
    return n
  }
  function shape(mask) {
    const path=new Path2D()
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(mask[y]&(1<<x)) {
      path.rect(x-w/2,y-h/2,1,1)
    }
    return path
  }
  return (ctx,id,x,y,size,color)=>{
    const path=paths[id]??=shape(letters[id])
    ctx.save();ctx.translate(x,y)
    if(turn)ctx.rotate(Math.PI/2)
    ctx.scale((flip ? -1 : 1)*size*.94/w,size*.94/h)
    ctx.fillStyle=color;ctx.fill(path);ctx.restore()
  }
}
