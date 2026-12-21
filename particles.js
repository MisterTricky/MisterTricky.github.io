const canvas=$('#art'), stage=$('aside'), mobile=matchMedia('(max-width:900px)')
const gl=canvas.getContext('webgl',{alpha:true,antialias:false})
const ctx=gl?null:canvas.getContext('2d')
const N=gl?(mobile.matches?21000:49000):11000
const {sin,cos,PI,random,sqrt}=Math
const names=['Torus knot','Cortex','Neural mesh','Globe','Double helix','LK']
const shapes=Array.from({length:7},()=>new Float32Array(N*3))
const knotSpeed=.65, lanes=350, cross=new Float32Array(N*2), glow=new Float32Array(N)
const strokePhase=new Float32Array(N)
const strokes=[[-.63,.48,-.63,-.45],[-.63,-.45,-.17,-.45],[.04,.48,.04,-.45],[.04,-.04,.54,.48],[.24,.13,.59,-.45]]
// Sweep down the L, then trace the stem and arms of the K.
function breatheLK(time){
  const target=shapes[5],scale=1+.018*sin(time*1.65),lift=.02*sin(time*1.3)
  for(let j=0;j<lanes;j++){
    const phase=2*PI*j/lanes
    const c=cos(phase+time*1.45),s=sin(phase+time*1.45)
    for(let i=j;i<N;i+=lanes){
      const k=i*3,x=letterBase[k],y=letterBase[k+1]
      const drift=.011+.018*letterBase[k+2]/.08
      target[k]=x*scale+c*drift
      target[k+1]=y*scale+lift+s*drift
      target[k+2]=letterBase[k+2]+.045*s
    }
  }
}
// Transport each strand around the closed curve, with a slower twist in the tube.
function flowKnot(time){
  const target=shapes[0]
  for(let j=0;j<lanes;j++){
    const phase=2*PI*j/lanes,u=phase+time*.32
    const a=cos(2*u),b=sin(2*u),base=2+.8*cos(3*u),height=1.26*sin(3*u)
    const twist=3*u-time*.68+.2*sin(4*phase+time*.5)
    const swell=1+.09*sin(5*phase+time*.4)
    const c=cos(twist)*swell,s=sin(twist)*swell
    for(let i=j;i<N;i+=lanes){
      const dx=cross[2*i],dy=cross[2*i+1]
      const radius=base+dx*c-dy*s,y=radius*b,z=height+dx*s+dy*c
      target[3*i]=radius*a*.252
      target[3*i+1]=(y*.71-z*.7)*.252
      target[3*i+2]=(y*.7+z*.71)*.252
    }
  }
}
const put=(s,i,x,y,z)=>shapes[s].set([x,y,z],3*i)
const nodes=Array.from({length:66},()=>[random()*1.45-.725,random()*1.24-.62,random()-.5])
const edges=nodes.flatMap(a=>nodes.filter(b=>a!==b&&Math.hypot(...a.map((v,i)=>v-b[i]))<.44).map(b=>[a,b]))
// Stagger transmissions and share each arrival with every strand at that node.
const routes=edges.map(([a,b])=>({
  a,b,offset:random()*10,period:7+random()*5,
  duration:.36+Math.hypot(...a.map((v,k)=>v-b[k]))*1.45
}))
const along=new Float32Array(N),signal=new Float32Array(N)
function fireMesh(time){
  const flashes=new Map()
  for(const route of routes){
    const elapsed=(time+route.offset)%route.period
    route.head=elapsed/route.duration
    const age=elapsed-route.duration
    if(age>=0&&age<.55)flashes.set(route.b,Math.max(flashes.get(route.b)||0,Math.exp(-6*age)))
  }
  routes.forEach(({a,b,head},j)=>{
    const start=flashes.get(a)||0,end=flashes.get(b)||0
    for(let i=j;i<N;i+=routes.length){
      const t=along[i],lag=head-t
      const pulse=Math.max(0,1-Math.abs(lag)*(lag<0?18:3.8))
      signal[i]=Math.max(pulse*pulse,start*(1-t*14),end*(14*t-13))
    }
  })
}
for(let i=0;i<N;i++){
  const u=2*PI*(i%lanes)/lanes,v=2*PI*Math.floor(i/lanes)/Math.ceil(N/lanes)
  const d=.55+random()**16*.48
  cross[2*i]=d*cos(v)
  cross[2*i+1]=d*sin(v)
  glow[i]=(.5+.5*cos(3*u+.65*sin(v)))**9
  const a=random()*PI*2,h=2*random()-1,w=sqrt(1-h*h),side=i%2?1:-1
  const folds=1+.055*sin(19*h+3*cos(6*a))+.045*cos(15*a+5*h)
  put(1,i,side*(.39+.36*w*cos(a)*folds),h*.63*folds,.64*w*sin(a)*folds)
  const [p,q]=edges[i%edges.length],t=random()**1.65
  along[i]=t
  put(2,i,...p.map((val,k)=>val+(q[k]-val)*t+(random()-.5)*.012))
  const lat=PI*(Math.round(h*27)/54),radius=.71+.015*random()
  put(3,i,radius*cos(lat)*cos(a),radius*sin(lat),radius*cos(lat)*sin(a))
  const phase=8*h+i%2*PI,rad=i%5?.32+.045*cos(a):random()*.32
  put(4,i,h*.68-rad*sin(phase)*.5,h*.4+rad*sin(phase)*.86,rad*cos(phase))
  const [x1,y1,x2,y2]=strokes[i%5]
  const f=random()
  strokePhase[i]=2*PI*((i%5+f)/5+.012*cos(a))
  put(5,i,x1+(x2-x1)*f+.088*cos(a),y1+(y2-y1)*f+.088*sin(a),.08*h)
  put(6,i,random()*4-2,random()*4-2,h)
}
const letterBase=shapes[5].slice()
flowKnot(0)
let pos=shapes[reduced?0:6].slice(),shape=0,angle=0,spin=0,playing=!reduced,drag=false,dirty=true
let mx=5,my=5,scale=1
// Carry momentum through a change of destination, including rapid reversals.
const morphStart=pos.slice(),velocity=new Float32Array(pos.length),launch=velocity.slice()
const delays=Float32Array.from({length:N},()=>random()*.30)
const weights=[1,0,0,0,0,0],previous=weights.slice()
let elapsed=reduced?2:0,turnRate=0
const ease=t=>t*t*t*(10+t*(-15+6*t))
function morph(dt){
  elapsed=playing&&!reduced?Math.min(2,elapsed+dt):2
  const blend=ease(Math.min(1,elapsed/1.4))
  for(let s=0;s<weights.length;s++)weights[s]=previous[s]*(1-blend)+(shape===s?blend:0)
  const target=shapes[shape],carry=elapsed*Math.exp(-7*elapsed)
  for(let i=0;i<N;i++){
    const t=Math.min(1,Math.max(0,(elapsed-delays[i])/1.14))
    const mix=ease(t)
    for(let k=3*i;k<3*i+3;k++){
      const start=morphStart[k]+launch[k]*carry
      const next=start+(target[k]-start)*mix
      velocity[k]=playing&&dt>0?(next-pos[k])/dt:0
      pos[k]=next
    }
  }
}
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
  attribute float glow;
  attribute float tracePhase;
  attribute float spark;
  uniform float mesh;
  uniform float letters;
  uniform float knot;
  uniform vec2 mouse;
  uniform float rot,clock,size;
  varying vec4 color;
  void main(){
    float c=cos(rot),s=sin(rot);
    vec3 q=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
    vec2 xy=q.xy*vec2(1.,1.13)*(1.+.12*q.z);
    vec2 delta=mouse-xy;
    xy+=delta*.59*exp(-dot(delta,delta)*24.);
    float wave=mix(sin(8.*q.y+clock*2.+q.x*4.),sin(8.*q.y+clock*1.3+q.x*4.),knot);
    float light=clamp(.54+q.z*.74+.18*wave,0.,1.);
    gl_Position=vec4(xy,0.,1.);
    float trace=letters*pow(max(0.,cos(tracePhase-clock*1.35)),36.);
    gl_PointSize=size*(1.2+1.45*light+.65*knot*glow+.85*trace);
    color=vec4(mix(vec3(.86,.14,.018),vec3(1.,.55,.2),light),.24+.53*light);
    color.rgb+=knot*glow*vec3(.18,.28,.21);
    color.rgb+=trace*vec3(.25,.43,.32);
    gl_PointSize=mix(gl_PointSize,size*(1.35+light*.7+spark*5.),mesh);
    color=mix(color,mix(vec4(.95,.28,.05,.18+.20*light),vec4(1.,.89,.54,1.),spark),mesh);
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
  gl.bufferData(gl.ARRAY_BUFFER,glow,gl.STATIC_DRAW)
  const pulse=gl.getAttribLocation(program,'glow'),knot=gl.getUniformLocation(program,'knot')
  gl.enableVertexAttribArray(pulse);gl.vertexAttribPointer(pulse,1,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,strokePhase,gl.STATIC_DRAW)
  const traceLoc=gl.getAttribLocation(program,'tracePhase'),letters=gl.getUniformLocation(program,'letters')
  gl.enableVertexAttribArray(traceLoc);gl.vertexAttribPointer(traceLoc,1,gl.FLOAT,false,0,0)
  const sparks=gl.createBuffer(),spark=gl.getAttribLocation(program,'spark')
  const mesh=gl.getUniformLocation(program,'mesh')
  gl.bindBuffer(gl.ARRAY_BUFFER,sparks)
  gl.bufferData(gl.ARRAY_BUFFER,signal,gl.DYNAMIC_DRAW)
  gl.enableVertexAttribArray(spark);gl.vertexAttribPointer(spark,1,gl.FLOAT,false,0,0)
  const positions=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,positions)
  const loc=gl.getAttribLocation(program,'p')
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
  const uniform=k=>gl.getUniformLocation(program,k)
  const rot=uniform('rot'),mouse=uniform('mouse'),size=uniform('size'),clock=uniform('clock')
  canvas.render=rotation=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bufferData(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_DRAW)
    gl.uniform1f(mesh,weights[2])
    if(weights[2]>0){
      gl.bindBuffer(gl.ARRAY_BUFFER,sparks)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,signal)
      gl.bindBuffer(gl.ARRAY_BUFFER,positions)
    }
    gl.uniform1f(knot,weights[0])
    gl.uniform1f(letters,reduced?0:weights[5])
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
      const bright=shape===5&&!reduced?cos(strokePhase[i/3]-angle*1.35)>.975:shape===0&&glow[i/3]>.5
      ctx.fillStyle=bright?'#ffcb80':z>.25?'#ff9944':'#ff5719'
      ctx.globalAlpha=.55+.4*z
      let dot=width/335
      if(weights[2]>0){
        const energy=signal[i/3]*weights[2]
        ctx.globalAlpha=ctx.globalAlpha*(1-weights[2])+.26*weights[2]+.74*energy
        ctx.fillStyle=energy>.2?'#ffdc82':'#ff6322'
        dot*=1+energy*2.6
      }
      ctx.fillRect(width*(1+x+(mx-x)*pull)/2,height*(1-y-(my-y)*pull)/2,dot,dot)
    }
  }
}
function choose(index){
  if(shape===index)return
  morphStart.set(pos)
  launch.set(velocity)
  previous.splice(0,previous.length,...weights)
  elapsed=0
  rotation+=spin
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
  const demo=!!current.closest('#work,#workflow,#lab')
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
let last=0,rotation=0
resize()
function frame(now){
  requestAnimationFrame(frame)
  if(!dirty&&(!playing||now-last<(mobile.matches||!gl?32:16)))return
  const dt=Math.min(.06,(now-last)/1000)
  last=now
  if(playing)angle+=dt
  if(shape===2||weights[2]>0)fireMesh(angle)
  if(shape===0)flowKnot(angle*knotSpeed)
  if(shape===5&&!reduced)breatheLK(angle)
  morph(dt)
  const goal=shape===5?0:shape===0?.19*sin(angle*knotSpeed*.32):angle*.24
  const gap=Math.atan2(sin(goal-rotation),cos(goal-rotation))
  if(playing){
    const decay=Math.exp(-5*dt),correction=turnRate-5*gap
    rotation+=gap*(1-decay)+correction*dt*decay
    turnRate=(turnRate-5*correction*dt)*decay
  }else{rotation+=gap;turnRate=0}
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

