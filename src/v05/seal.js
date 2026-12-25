import { nibs } from '../v01/nibs.js'

// The same counterseal follows a reference into its own page.
export function print(c,book,child,w,h,t) {
  const {pen,bend,orbit,ink,dye,foil}=book
  const {sign}=nibs(c,book)
  const {joints} = book.pages[child]
  const tips = 3+joints.length
  const contour = new Path2D()
  const points = []
  const rotation = book.pages[child].tilt
  for (let i=0;i<tips*2;i++) {
    const joint = joints[i%joints.length]
    const angle = i*Math.PI/tips+rotation
    const radius = i%2 ? 34+joint.x*10 : Math.min(48,42+joint.weight*3)
    points.push([50+radius*Math.cos(angle),50+radius*Math.sin(angle)])
  }
  if (pen+.56*bend<.53) {
    // The press cuts notches in the block instead of rounding its edge.
    contour.rect(15,9,70,82)
    for (const {x,y} of joints) contour.rect(x<0 ? 6 : 84,46+y*63,10,9)
  } else if (orbit>.58) {
    const [x,y] = points.at(-1)
    contour.moveTo((x+points[0][0])/2,(y+points[0][1])/2)
    for (const [i,[u,v]] of points.entries()) {
      const [a,b] = points[(i+1)%points.length]
      contour.quadraticCurveTo(u,v,(a+u)/2,(b+v)/2)
    }
  } else {
    for (const point of points) contour.lineTo(...point)
  }
  contour.closePath()
  c.scale(w/100,h/100)
  for(let i=4;i>=0;i--) {
    c.save()
    c.translate(i*6*t,-i*4)
    c.fillStyle=i%2 ? dye : ink
    c.fill(contour)
    c.restore()
  }
  c.strokeStyle=foil;c.lineWidth=2;c.stroke(contour)
  sign(child,50,50,58,book.paper)
}
