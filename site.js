const fields = document.querySelectorAll('#fields button')
function selectField(index) {
  fields.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
  document.querySelectorAll('.paper span').forEach((span,i)=>span.classList.toggle('active',i===index))
}
fields.forEach((button,i)=>button.onclick=()=>selectField(i))
selectField(0)
const copy=document.querySelector('#copy')
copy.onclick=async()=>{
  const email=document.querySelector('#address')
  try {
    await navigator.clipboard.writeText(email.textContent)
    copy.textContent='Copied ✓'
  } catch {
    getSelection().selectAllChildren(email)
    copy.textContent='Email selected'
  }
  setTimeout(()=>copy.textContent='Copy email',2200)
}

const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
const motion=document.querySelector('#motion'), switcher=document.querySelector('#switcher')
const {sin,cos,PI}=Math
canvas.width=1120
canvas.height=1000
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
let angle=.35, shape=0, points=[], last=0, visible=true
function build(){
  points=[]
  for(let j=0;j<340;j++){
    const u=j*PI/170
    for(let k=0;k<70;k++){
      const v=k*PI/35+u*3, d=.53+Math.random()**14*.45
      const r=2+.76*cos(3*u)+d*cos(v)
      const lat=(k/69-.5)*PI
      const radius=2.5+.22*cos(7*u+lat*9)*cos(lat)+d*.14
      const a=shape===0?[r*cos(2*u),r*sin(2*u),1.15*sin(3*u)+d*sin(v)]:
        shape===1?[radius*cos(lat)*cos(u),radius*cos(lat)*sin(u),radius*sin(lat)]:
        [(2.3+d*cos(v))*cos(u),(2.3+d*cos(v))*sin(u),1.25*sin(4*u)+d*sin(v)]
      points.push([...a,Math.random()*.65+.35])
    }
  }
}
function draw(){
  ctx.clearRect(0,0,1120,1000)
  const a=cos(angle),b=sin(angle)
  ctx.globalCompositeOperation='lighter'
  for(const [x,y,z,l] of points){
    const X=x*a-y*b,Y=x*b+y*a,L=(Y*.69+z*.724+4)/8
    ctx.globalAlpha=Math.min(1,l*(.23+L*1.36))
    ctx.fillStyle=L>.72?'#ffad64':L>.48?'#ff641e':'#c23406'
    const s=1+L*3
    ctx.fillRect(560+X*147,500+(Y*.724-z*.69)*147,s,s)
  }
}
function tick(n){
  if(playing&&visible&&n-last>40){angle+=.006;draw();last=n}
  requestAnimationFrame(tick)
}
function label(){
  motion.textContent=playing?'Ⅱ':'▶'
  motion.ariaLabel=playing?'Pause motion':'Play motion'
}
switcher.onclick=()=>{
  shape=(shape+1)%3
  switcher.textContent=['01 / Torus knot　→','02 / Orbital　→','03 / Wave　→'][shape]
  build()
  draw()
}
motion.onclick=()=>{playing=!playing;label()}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{
  if(canvas.hasPointerCapture(e.pointerId)){angle+=e.movementX*.01;draw()}
}
new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(canvas)
label()
build()
draw()
requestAnimationFrame(tick)
