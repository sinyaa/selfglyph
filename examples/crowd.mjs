import * as T from 'three'
import {examples} from '/packages/core/examples.mjs'
import {createAvatar} from '@sinyaa/selfglyph-three'
const query=new URLSearchParams(location.search),count=Number(query.get('n'))||25
const n=[6,10,25].includes(count)?count:25,quality=n===6?'high':n===10?'low':'medium'
const cols=n===6?3:5,rows=n/cols,ratio=cols/rows
const output=document.querySelector('output')
const W=n===10?750:n===6?1170:1050,H=W/ratio
const renderer=new T.WebGLRenderer({antialias:n===6})
renderer.setSize(W,H,false)
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-cols,cols,rows,-rows,.1,30)
camera.position.set(0,0,9);scene.background=new T.Color('#12202B')
const key=new T.DirectionalLight(0xffefd1,3.3),rim=new T.DirectionalLight(0x9edfff,3.3)
key.position.set(3,4,3);rim.position.set(-3,1,-3)
scene.add(key,rim,new T.HemisphereLight(0xfdf2eb,0x9da4cc,1.7))
const forms=Object.values(examples)
const list=[],start=performance.now()
for(let i=0;i<n;i++){
  const a=await createAvatar(forms[i%forms.length],{quality})
  const b=a.getBounds()
  a.object3D.position.set(i%cols*2-cols+1,rows-1-2*Math.floor(i/cols)-(b.bottom+b.top)/2,0)
  a.object3D.rotation.y=-.2
  scene.add(a.object3D);list.push(a)
}
const loadMs=performance.now()-start
let last=0,since=0,counter=0
function frame(t){
  if(!document.hidden){
    for(const a of list)a.update(last?(t-last)/1000:0)
    last=t;renderer.render(scene,camera)
    if(!since)since=t
    else if(++counter>=5&&t-since>=1300){
      const fps=(1000*counter/(t-since)).toFixed(1)
      output.textContent=n+' forms · '+quality+' · '+fps+' fps · '+renderer.info.render.calls+' calls · '+loadMs.toFixed(1)+' ms build'
      counter=0;since=t
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
