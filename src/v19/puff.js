// A soft seal is inflated from its actual ink mask. Distances from the
// outside and the counters meet along the seam, which catches side light.
export function puff(canvas,book) {
  const {width:w,height:h}=canvas
  const c=canvas.getContext('2d',{willReadFrequently:true})
  const frame=c.getImageData(0,0,w,h), p=frame.data
  const distance=new Float32Array(w*h)
  for(let i=0;i<distance.length;i++) if (p[4*i+3]>99) distance[i]=w+h
  for (const dir of [1,-1]) {
    for (let y=1;y<h-1;y++) for(let x=1;x<w-1;x++) {
      const i=dir===1 ? y*w+x : w*h-y*w-x-1
      if (!distance[i]) continue
      const j=i-dir*w
      distance[i]=Math.min(distance[i],distance[i-dir]+1,distance[j]+1,
        distance[j-dir]+1.414,distance[j+dir]+1.414)
    }
  }
  const close=Math.min(w,h)*.07
  for(let i=0;i<distance.length;i++) distance[i]=Math.sqrt(1-Math.exp(-distance[i]/close))
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++) {
    const i=y*w+x
    if (!p[4*i+3]) continue
    const dx=(distance[i-1]-distance[i+1])*close*2.7
    const dy=(distance[i-w]-distance[i+w])*close*2.7
    const length=Math.hypot(dx,dy,1)
    const light=Math.max(0,(.64-.48*dx-.61*dy)/length)
    const shine=Math.pow(Math.max(0,(.88-.28*dx-.38*dy)/length),23)
    const edge=(1-1/length)**2
    for(let k=0;k<3;k++) {
      const pigment=p[4*i+k]
      p[4*i+k]=pigment*(.47+.71*light)+(.56+.42*book.bend)*shine*255+edge*62+light*17
    }
  }
  c.putImageData(frame,0,0)
}
