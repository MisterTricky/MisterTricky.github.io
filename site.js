const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clock=()=> $('time').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Africa/Johannesburg'})
clock()
setInterval(clock,1000)
const copy=$('#copy')
copy.onclick=async()=>{
  const email=$('#contact a').pathname
  try{
    await navigator.clipboard.writeText(email)
    copy.textContent='Copied ✓'
    setTimeout(()=>copy.textContent='Copy email',2200)
  }catch{window.prompt('Copy email address',email)}
}
function tabs(selector,change){
  const buttons=all(selector+' button')
  buttons.forEach((button,i)=>button.onclick=()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',b===button))
    change(i,button.textContent)
  })
  buttons[0].click()
}
const docs=[
  {invoice:'INV-1048',date:'2026-05-12',usd:640},
  {item:'Ink',quantity:12,bin:'B-03'},
  {term:'12 months',renewal:'Manual',notice:'30 days'}
]
let timers=[]
tabs('#scanner',(i,title)=>{
  timers.forEach(clearTimeout)
  const entries=Object.entries(docs[i])
  const sheet=$('#paper').cloneNode(false)
  sheet.style.fontFamily=i===1?'Segoe Print,cursive':'Arial'
  sheet.innerHTML=title+entries.map(([k,v],j)=>'<span>'+k.toUpperCase()+'</span><strong style="animation-delay:'+(j+1)*.38+'s">'+v+'</strong>').join('')
  $('#paper').replaceWith(sheet)
  $('#json').textContent='{ }'
  timers=entries.map((_,j)=>setTimeout(()=>$('#json').textContent=JSON.stringify(Object.fromEntries(entries.slice(0,j+1)),null,2),reduced?0:400*(j+1)))
})
const archive=[
 ['Travel guide · §2','Taxi fares to the airport are reimbursable. Attach a receipt to your expense claim.'],
 ['Leave policy · §4','Request annual leave five working days in advance. Your manager approves vacation requests.'],
 ['Team handbook · §1','Remote employees can work from home. Share your working hours with the team.'],
 ['Expense policy · §3','Submit expenses within 30 days. Include a receipt and the project code.']
]
const groups=['leave holiday holidays vacation pto off','taxi cab taxis airport travel','expenses expense costs cost claim fares reimbursement reimbursable','remote home wfh','receipt receipts']
function terms(s){
  return s.toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>!('a how i can is are from my me to the your do for of what days in and time'.split(' ').includes(w))).map(w=>groups.find(g=>g.split(' ').includes(w))||w)||[]
}
const query=$('form input')
function search(){
  const words=new Set(terms(query.value))
  const ranked=archive.map(([source,line])=>{
    const hits=new Set(terms(line).filter(w=>words.has(w)))
    const score=hits.size/(words.size||1)
    const html=line.replace(/[a-z]+/gi,w=>hits.has(terms(w)[0])?'<mark>'+w+'</mark>':w)
    return {source,html,score}
  }).sort((a,b)=>b.score-a.score)
  $('#results').innerHTML=ranked.filter(x=>x.score).slice(0,2).map(x=>'<small>'+x.source+' · '+Math.round(x.score*100)+'% term match</small><meter min="0" max="1" value="'+x.score+'"></meter><p>'+x.html+'</p>').join('')||'No match in these four samples. Try “holiday” or “receipt”.'
}
$('form').onsubmit=e=>{e.preventDefault();search()}
tabs('#queries',(_,text)=>{query.value=text;search()})
query.oninput=()=>all('#queries button').forEach(b=>b.setAttribute('aria-pressed','false'))
tabs('#stack',i=>{
  const tools=[['C','Rust','Go','Java','Python'],['OCR','MLflow','vLLM','OpenCV'],['SQL','pgvector','pandas','ETL'],['FastAPI','Django','Gin','Docker'],['Azure','AWS','GCP'],['Kubernetes','GitOps','CI/CD']]
  $('#constellation').innerHTML=tools[i].map(t=>'<span>'+t+'</span>').join('')
})
const sliders=all('input[type=range]')
function compute(){
  const [a,b]=sliders.map(s=>s.value/100)
  const sigmoid=x=>1/(1+Math.exp(-x))
  const hidden=[3*a-b-1,3*b-a-1,2*a+2*b-2,1-a-2*b].map(sigmoid)
  const out=sigmoid(2*hidden[0]-2*hidden[1]+hidden[2]-hidden[3])
  const layers=[[a,b],hidden,[out]]
  const y=(l,i)=>95+(i-(layers[l].length-1)/2)*46
  let edges='',nodes=''
  layers.forEach((list,l)=>list.forEach((v,i)=>{
    const x=35+l*175
    nodes+='<circle cx="'+x+'" cy="'+y(l,i)+'" r="14" fill="#ff702d" fill-opacity="'+(.12+.88*v)+'" stroke="#ff9850"/>'
    layers[l+1]?.forEach((_,j)=>edges+='<path d="M'+x+' '+y(l,i)+' L'+(x+175)+' '+y(l+1,j)+'" stroke="#ff8840" stroke-opacity="'+(.12+v*.8)+'" stroke-dasharray="6 6"/>')
  }))
  $('#network').innerHTML=edges+nodes
  $('#activation').textContent='Output activation　'+out.toFixed(3)
}
sliders.forEach(s=>s.oninput=compute)
compute()
$('#blocks').innerHTML='<span></span>'.repeat(128)
tabs('#bits',i=>{
  const bits=[16,8,4,2][i]
  all('#blocks span').forEach((s,j)=>s.classList.toggle('on',j<bits*8))
  $('#memory').textContent=bits*125+' MB　/　'+bits+' bits per weight'+(i===3?' · fixed packing':'')
})
if(!reduced){
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('reveal');observer.unobserve(e.target)}
  }))
  all('section h2,.timeline div,.pair>div:first-child').forEach(el=>observer.observe(el))
  if(matchMedia('(pointer:fine)').matches)all('.pill,.panel').forEach(el=>{
    el.onpointermove=e=>{
      const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
      el.style.transform=el.matches('.pill')?'translate('+x*10+'px,'+y*10+'px)':'rotateX('+(-y*4)+'deg) rotateY('+x*4+'deg)'
    }
    el.onpointerleave=()=>el.style.transform=''
  })
}

const scanObserver=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){
    $('#scanner button[aria-pressed=true]').click()
    scanObserver.disconnect()
  }
},{threshold:.3})
scanObserver.observe($('#scanner'))

const handoffs=[
  ['Define success','Set the acceptance test. Two requests for the same upload must return one record, even if they arrive together.','A reproducible case and a clear test for the fix.'],
  ['Trace the failure','Follow a retry from the upload endpoint to the database. Check whether two workers can both decide the invoice is new.','The affected code paths and a test that exposes the race.'],
  ['Choose a safeguard','Compare an application check with a database constraint. Recommend a unique upload key per customer so concurrent retries cannot create a second record.','A design decision, migration plan and rollback steps.'],
  ['Implement the fix','Add the constraint and return the original record on a retry. Test simultaneous uploads and verify that different customers can still use the same key.','A focused code change and the commands and results for each test.'],
  ['Challenge the change','Review the code independently. What happens if the database already contains duplicates? Check the migration against that case before release.','Findings for the Lead, including any issue that should block release.']
]
const roles=all('.roles button')
const routes=all('.roles path')
let roleIndex=0
tabs('.roles',(i,name)=>{
  roleIndex=i
  routes.forEach((path,j)=>path.classList.toggle('lit',i===0||j===i-1))
  $('#role-task').textContent=name+' · '+handoffs[i][0]
  $('#role-action').textContent=handoffs[i][1]
  $('#role-result').textContent='Handoff → '+handoffs[i][2]
  $('#role-next').textContent=i===4?'Back to Lead ↺':'Next · '+roles[i+1].textContent+' →'
})
$('#role-next').onclick=()=>roles[(roleIndex+1)%roles.length].click()
