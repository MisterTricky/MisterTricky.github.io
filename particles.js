const canvas=$('#art'), stage=$('aside'), mobile=matchMedia('(max-width:900px)')
const gl=canvas.getContext('webgl',{alpha:true,antialias:false})
const ctx=gl?null:canvas.getContext('2d')
const N=gl?(mobile.matches?21000:49000):11000
const {sin,cos,PI,random,sqrt}=Math
const names=['Torus knot','Cortex','Neural mesh','Globe','Double helix','LK']
const shapes=Array.from({length:7},()=>new Float32Array(N*3))
const put=(s,i,x,y,z)=>shapes[s].set([x,y,z],3*i)
const nodes=Array.from({length:66},()=>[random()*1.45-.725,random()*1.24-.62,random()-.5])
const edges=nodes.flatMap(a=>nodes.filter(b=>a!==b&&Math.hypot(...a.map((v,i)=>v-b[i]))<.44).map(b=>[a,b]))
for(let i=0;i<N;i++){
  const u=2*PI*(i%350)/350,v=2*PI*Math.floor(i/350)/Math.ceil(N/350)+3*u
  const d=.55+random()**16*.52,r=2+.8*cos(3*u)+d*cos(v)
  const x=r*cos(2*u),y=r*sin(2*u),z=1.26*sin(3*u)+d*sin(v)
  put(0,i,x*.252,(y*.71-z*.7)*.252,(y*.7+z*.71)*.252)
  const a=random()*PI*2,h=2*random()-1,w=sqrt(1-h*h),side=i%2?1:-1
  const folds=1+.055*sin(19*h+3*cos(6*a))+.045*cos(15*a+5*h)
  put(1,i,side*(.39+.36*w*cos(a)*folds),h*.63*folds,.64*w*sin(a)*folds)
  const [p,q]=edges[i%edges.length],t=random()**1.65
  put(2,i,...p.map((val,k)=>val+(q[k]-val)*t+(random()-.5)*.012))
  const lat=PI*(Math.round(h*27)/54),radius=.71+.015*random()
  put(3,i,radius*cos(lat)*cos(a),radius*sin(lat),radius*cos(lat)*sin(a))
  const phase=8*h+i%2*PI,rad=i%5?.32+.045*cos(a):random()*.32
  put(4,i,h*.68-rad*sin(phase)*.5,h*.4+rad*sin(phase)*.86,rad*cos(phase))
  const [x1,y1,x2,y2]=[[-.63,.48,-.63,-.45],[-.63,-.45,-.17,-.45],[.04,.48,.04,-.45],[.04,-.04,.54,.48],[.24,.13,.59,-.45]][i%5]
  const f=random()
  put(5,i,x1+(x2-x1)*f+.088*cos(a),y1+(y2-y1)*f+.088*sin(a),.08*h)
  put(6,i,random()*4-2,random()*4-2,h)
}
let pos=shapes[reduced?0:6].slice(),shape=0,angle=0,spin=0,playing=!reduced,drag=false,dirty=true
let mx=5,my=5,scale=1
if(gl){
  const program=gl.createProgram()
  function shader(type,source){
    const s=gl.createShader(type)
    gl.shaderSource(s,source);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program,s)
  }
  shader(gl.VERTEX_SHADER,`
  attribute vec3 p;
  uniform vec2 mouse;
  uniform float rot,clock,size;
  varying vec4 color;
  void main(){
    float c=cos(rot),s=sin(rot);
    vec3 q=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
    vec2 xy=q.xy*vec2(1.,1.13)*(1.+.12*q.z);
    vec2 delta=mouse-xy;
    xy+=delta*.59*exp(-dot(delta,delta)*24.);
    float light=clamp(.54+q.z*.74+.18*sin(8.*q.y+clock*2.+q.x*4.),0.,1.);
    gl_Position=vec4(xy,0.,1.);
    gl_PointSize=size*(1.2+1.45*light);
    color=vec4(mix(vec3(.86,.14,.018),vec3(1.,.55,.2),light),.24+.53*light);
  }`)
  shader(gl.FRAGMENT_SHADER,`
  precision mediump float;
  varying vec4 color;
  void main(){
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(color.rgb,color.a*(1.-smoothstep(.1,.5,d)));
  }`)
  gl.linkProgram(program);gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  const loc=gl.getAttribLocation(program,'p')
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
  const uniform=k=>gl.getUniformLocation(program,k)
  const rot=uniform('rot'),mouse=uniform('mouse'),size=uniform('size'),clock=uniform('clock')
  canvas.render=rotation=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bufferData(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_DRAW)
    gl.uniform1f(rot,rotation);gl.uniform2f(mouse,mx,my);gl.uniform1f(clock,angle)
    gl.uniform1f(size,canvas.width/(N>25000?565:360))
    gl.drawArrays(gl.POINTS,0,N)
  }
}else{
  canvas.render=rotation=>{
    const width=canvas.width,height=canvas.height,c=cos(rotation),s=sin(rotation)
    ctx.clearRect(0,0,width,height)
    ctx.globalCompositeOperation='lighter'
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i]*c+pos[i+2]*s,z=pos[i+2]*c-pos[i]*s,y=pos[i+1]*1.13
      const pull=.55*Math.exp(-24*((mx-x)**2+(my-y)**2))
      ctx.fillStyle=z>.25?'#ff9944':'#ff5719'
      ctx.globalAlpha=.55+.4*z
      ctx.fillRect(width*(1+x+(mx-x)*pull)/2,height*(1-y-(my-y)*pull)/2,width/335,width/335)
    }
  }
}
function choose(index){
  shape=index;spin=0;dirty=true
  $('#next').textContent='0'+(shape+1)+' / '+names[shape]+'　→'
}
$('#next').onclick=()=>choose((shape+1)%names.length)
function label(){
  $('#motion').textContent=playing?'Ⅱ':'▶'
  $('#motion').setAttribute('aria-label',playing?'Pause animation':'Play animation')
}
$('#motion').onclick=()=>{playing=!playing;label()}
label()
canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture=()=>drag=false
canvas.onpointermove=e=>{
  const r=canvas.getBoundingClientRect()
  mx=(e.clientX-r.left)*2/r.width-1;my=1-(e.clientY-r.top)*2/r.height
  if(drag){spin+=e.movementX*.009;dirty=true}
}
canvas.onpointerleave=()=>mx=my=5
const sections=all('[data-shape]')
let active
function scrollScene(){
  $('#progress').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%'
  const current=sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.52).pop()||sections[0]
  if(active===current)return
  active=current
  const demo=!!current.closest('#work,#lab')
  stage.classList.toggle('dim',demo)
  if(mobile.matches){
    const slot=current.id==='contact'?$('#endSlot'):$('#startSlot')
    if(stage.parentElement!==slot)slot.append(stage)
  }
  choose(+current.dataset.shape)
}
function resize(){
  if(!mobile.matches)$('header').after(stage)
  active=null;scrollScene()
  const width=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio))
  canvas.width=width;canvas.height=Math.round(width/1.13);dirty=true
}
addEventListener('resize',resize)
addEventListener('scroll',scrollScene,{passive:true})
resize()
let last=0,rotation=0
function frame(now){
  requestAnimationFrame(frame)
  if(!dirty&&(!playing||now-last<(mobile.matches||!gl?32:16)))return
  const dt=Math.min(.06,(now-last)/1000)
  last=now
  if(playing)angle+=dt
  const speed=playing?1-Math.exp(-5*dt):1
  const target=shapes[shape]
  for(let i=0;i<pos.length;i++)pos[i]+=(target[i]-pos[i])*speed
  const goal=shape===5?0:shape===0?.45*sin(angle*.45):angle*.24
  rotation+=Math.atan2(sin(goal-rotation),cos(goal-rotation))*speed
  canvas.render(rotation+spin)
  dirty=false
}
requestAnimationFrame(frame)


if(!mobile.matches&&!reduced){
  all('.pair').forEach(pair=>{
    pair.addEventListener('pointerenter',()=>{if(stage.classList.contains('dim'))choose(+pair.dataset.shape)})
    pair.addEventListener('pointerleave',()=>{if(active)choose(+active.dataset.shape)})
  })
}
