import {bloom} from './bloom.js'

// The drawing and its underprint have the same register. Only the mask
// changes between frames. Each touch warms a patch that slowly cools off.
export function print(book,id,word) {
  const trail=[]
  let cold,hot,coating,warmth=0,start=0,from=0,pinned=false
  function expose(w,h) {
    cold=new OffscreenCanvas(w,h)
    hot=new OffscreenCanvas(w,h)
    coating=new OffscreenCanvas(w,h).getContext('2d')
    bloom(cold.getContext('2d'),book,id,w,h,false)
    const layer=hot.getContext('2d')
    bloom(layer,book,id,w,h,true)
    // The title of the companion verse appears in the thermochromic ink.
    const scale=Math.min(.76*w/word.width,.48*h/word.height)
    const a=word.width*scale,b=word.height*scale
    layer.save();layer.translate(w/2,h/2)
    layer.rotate((book.pen-.5)*.24)
    layer.shadowColor=book.paper;layer.shadowBlur=b*.15
    layer.drawImage(word,-a/2,-b/2,a,b)
    layer.restore()
  }
  function rub(x,y) {
    if(pinned) return
    trail.push({x,y,born:performance.now()/1000})
    if(trail.length>80) trail.shift()
  }
  function pin(on,animate) {
    pinned=on;trail.length=0;from=warmth
    start=animate ? performance.now()/1000 : 0
    if(!animate) warmth=Number(on)
  }
  function draw(canvas,time,mouse,drift) {
    const width=canvas.clientWidth,height=canvas.clientHeight
    const ratio=Math.min(1.65,devicePixelRatio,1350/Math.max(width,height))
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(!cold || canvas.width!==w || canvas.height!==h) {
      canvas.width=w;canvas.height=h
      expose(w,h)
    } else if(!time && !start && canvas.fixed===pinned) return
    canvas.fixed=time ? null : pinned
    if(start) {
      const t=time ? Math.min(1,Math.max(0,(time-start)/.84)) : 1
      warmth=from+(Number(pinned)-from)*t*t*(3-2*t)
      if(t===1) {warmth=Number(pinned);start=0}
    }
    const c=canvas.getContext('2d')
    const dx=time ? w*(.018*mouse[0]+.012*Math.sin(time*.67+id)) : 0
    const dy=time ? h*(.028*mouse[1]+.034*drift+.017*Math.cos(time*.33+id)) : 0
    c.clearRect(0,0,w,h)
    c.drawImage(cold,dx,dy)
    if(time) {
      while(trail.length && time-trail[0].born>2.65) trail.shift()
    } else trail.length=0
    if(!warmth && !trail.length)return
    coating.clearRect(0,0,w,h)
    function warm(x,y,radius,alpha) {
      const gradient=coating.createRadialGradient(x,y,0,x,y,radius)
      gradient.addColorStop(0,'black');gradient.addColorStop(.58,'black');gradient.addColorStop(1,'transparent')
      coating.globalAlpha=alpha;coating.fillStyle=gradient
      coating.fillRect(x-radius,y-radius,radius*2,radius*2)
    }
    coating.save()
    if(warmth) warm(w/2,h/2,Math.hypot(w,h)*warmth,1)
    for (const point of trail) {
      const t=Math.max(0,(time-point.born)/2.65)
      warm(point.x*w,point.y*h,Math.min(w,h)*(.19+.15*t),1-t*t)
    }
    coating.restore()
    c.globalCompositeOperation='destination-out';c.drawImage(coating.canvas,0,0)
    c.globalCompositeOperation='source-over'
    coating.save();coating.globalCompositeOperation='source-in';coating.drawImage(hot,0,0);coating.restore()
    c.drawImage(coating.canvas,-dx*.43,-dy*.5)
  }
  return {draw,rub,pin}
}
