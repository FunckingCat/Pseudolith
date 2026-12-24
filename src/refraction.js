// A moving, refractive boundary carries ink from one leaf of the site to
// the next. Both textures are real rendered pages, including their lettering.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p*2.-1.,0.,1.);
  uv = vec2(p.x,1.-p.y);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D beforePage, afterPage;
uniform float time, aspect;
uniform vec2 origin;
uniform vec4 pen;
vec3 glass(sampler2D image, vec2 p, vec2 offset) {
  vec3 a = texture(image,p).rgb;
  return vec3(texture(image,p+offset).r,a.g,texture(image,p-offset).b);
}
void main() {
  vec2 q = uv-origin;
  vec2 metric = vec2(aspect,1.);
  vec2 p = q*metric;
  float angle = atan(p.y,p.x+.00001);
  float d = length(p);
  float reach = length(max(origin,1.-origin)*metric);
  float pulse = sin(3.14159265*time);
  float arc = pen.x*6.28 + pen.y*angle;
  vec2 axis = vec2(cos(arc),sin(arc));
  float crosscut = dot(p,vec2(-axis.y,axis.x));
  float ridge = mix(abs(crosscut)+.14*d,d,pen.z);
  float swell = sin(8.*dot(p,axis)+arc+time*8.)*.057 + sin(15.*crosscut-time*5.)*.022;
  float edge = ridge-time*reach*1.22+.06*(1.-time)+pulse*swell;
  float field = exp(-abs(edge)*(7.+pen.w*15.))*pulse;
  vec2 normal = mix(axis,normalize(p+vec2(.0001)),pen.z)/metric;
  vec2 flow = normal*field*(.11+.08*sin(edge*29.+arc));
  vec2 fringe = field*normal*(.012+pen.y*.024);
  vec3 a = glass(beforePage,uv-flow,fringe);
  vec3 b = glass(afterPage,uv+.52*flow,-fringe);
  vec3 veil = .5+.5*cos(vec3(0.,2.1,4.2)+edge*86.+time*9.+arc);
  float fade = smoothstep(-.032,.032,edge);
  vec3 ground = mix(b,a,fade);
  vec3 iridescence = (veil-.28)*field*(.33+.36*sin(edge*140.+pen.w*5.));
  pixel = vec4(ground+iridescence+.28*exp(-abs(edge)*220.)*pulse,1.);
}`

export function lens() {
  const surface = document.createElement('canvas')
  const gl = surface.getContext('webgl2',{alpha:false,antialias:false})
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const slot = name => gl.getUniformLocation(program,name)
  for (const [i,name] of ['beforePage','afterPage'].entries()) {
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
    gl.uniform1i(slot(name),i)
  }
  const time = slot('time')
  return (before,after,book,x,y,duration) => {
    if (gl.isContextLost()) return null
    surface.width = before.width
    surface.height = before.height
    gl.viewport(0,0,surface.width,surface.height)
    for (const [i,source] of [before,after].entries()) {
      gl.activeTexture(gl.TEXTURE0+i)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
    }
    gl.uniform2f(slot('origin'),x,y)
    gl.uniform1f(slot('aspect'),surface.width/surface.height)
    gl.uniform4f(slot('pen'),book.lean,book.bend,book.orbit,book.pen)
    document.body.append(surface)
    const clock = surface.animate([],{duration,fill:'forwards'})
    function draw() {
      if (clock.playState==='idle' || !surface.isConnected) return
      gl.uniform1f(time,clock.currentTime/duration)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if (clock.currentTime<duration) requestAnimationFrame(draw)
    }
    draw()
    return clock
  }
}
