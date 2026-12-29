import * as T from 'three'
import {validateAvatar,contentHash,budget,states} from '@sinyaa/selfglyph-core'
import {acquire} from './geometry.mjs'
export {clearCache,cacheStats} from './geometry.mjs'
const clamp=T.MathUtils.clamp
const bounded=(n,lo,hi,d)=>Number.isFinite(n)?clamp(n,lo,hi):d
export function neutral(color='#84CFC8'){
  return {format:'selfglyph',version:'1.0.0',name:'First light',presentation:{targetHeight:1.04,locomotion:'hover',hoverHeight:.25},
    materials:{light:{color:/^#[a-f0-9]{6}$/i.test(color)?color:'#84CFC8',emissive:'#257E86',emissiveIntensity:.38,metalness:.38},rim:{color:'#EED08D',metalness:.77}},
    nodes:[{kind:'mesh',id:'seed',geometry:{type:'octahedron',radius:.46},material:'light',transform:{scale:[.72,1,.72]}},
      {kind:'mesh',id:'crown',geometry:{type:'torus',radius:.43,tube:.019,radialSegments:5,tubularSegments:20},material:'rim',transform:{rotation:[1.15,.4,0]}}],
    animations:[{id:'turn',type:'spin',speed:.54,node:'crown',axis:[0,1,0]},{id:'shine',type:'glow',frequency:1.25,amplitude:.72,node:'seed'}],
    states:{idle:['turn'],speaking:['shine']}}
}
function requireDocument(input,options){
  const result=validateAvatar(input,options)
  if(!result.ok)throw Object.assign(new Error(result.errors[0].message),result.errors[0],{errors:result.errors})
  return result.normalized
}
// Server-side stills deliberately bypass the cross-instance resource cache.
export function compileAvatar(input,options={}){
  return build(requireDocument(input,options),options,null)
}
export async function createAvatar(input,options={}){
  const doc=requireDocument(input,options)
  return build(doc,options,await contentHash(doc))
}
export async function safeAvatar(input,options={}){
  try{return await createAvatar(input,options)}
  catch{return compileAvatar(neutral(),{quality:'low',reducedMotion:options.reducedMotion})}
}
// Local travelling wave. The displacement is perpendicular to the phase axis,
// so the inverse-transpose normal correction is a single shear. Equal points
// stay joined even on split UV seams. Never edit a cached geometry.
function deform(item,track,elapsed,amount){
  const obj=item.obj,geo=obj.geometry
  const {position,normal}=geo.attributes
  const input=item.rest.attributes
  if(!track){
    if(!item.changed)return
    position.copyArray(input.position.array);normal.copyArray(input.normal.array)
    item.changed=false
  }else{
    item.changed=true
    const {dir,side,frequency,phase,wavelength,amplitude}=track
    const k=2*Math.PI/wavelength,offset=phase+2*Math.PI*frequency*elapsed
    const a=amount*amplitude,p=new T.Vector3(),v=new T.Vector3()
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(input.position,i)
      v.fromBufferAttribute(input.normal,i)
      const angle=p.dot(dir)*k+offset
      p.addScaledVector(side,a*Math.sin(angle))
      v.addScaledVector(dir,-v.dot(side)*a*k*Math.cos(angle)).normalize()
      position.setXYZ(i,p.x,p.y,p.z)
      normal.setXYZ(i,v.x,v.y,v.z)
    }
  }
  position.needsUpdate=normal.needsUpdate=true
  geo.computeBoundingBox();geo.computeBoundingSphere()
}
function build(doc,options,hash){
  const object3D=new T.Group()
  const b=budget(options.profile)
  let quality=options.quality??'high',elapsed=0,active='idle',intensity=1,gesture='',left=0,strength=1,moving=false,speed=0,disposed=false
  let view
  function mount(q){
    const entry=acquire(doc,b,q,hash,true)
    const backup=entry?null:requireDocument(neutral(),options)
    const d=backup??doc,resources=entry??acquire(d,b,'low',null,false)
    const frame=new T.Group(),local=new T.Group(),items=new Map(),base=[],transforms=new Map()
    const present=d.presentation
    const release=()=>{
      frame.removeFromParent()
      for(const item of base){item.obj.material?.dispose();if(item.rest)item.obj.geometry.dispose()}
      resources.release()
    }
    try{
      frame.add(local)
      for(const n of d.nodes){
        const m=d.materials[n.material]
        const obj=n.kind==='group'?new T.Group():new T.Mesh(resources.geos.get(n.id),new T.MeshStandardMaterial({...m,transparent:m.opacity<1,depthWrite:m.opacity===1,side:['mesh','subdivision'].includes(n.geometry.type)?T.DoubleSide:T.FrontSide,forceSinglePass:true}))
        obj.name=n.id
        obj.position.fromArray(n.transform.position)
        obj.rotation.fromArray(n.transform.rotation)
        obj.scale.fromArray(n.transform.scale)
        const item={obj,p:obj.position.clone(),r:obj.quaternion.clone(),s:obj.scale.clone(),e:m?.emissiveIntensity}
        base.push(item);items.set(n.id,item)
      }
      for(const n of d.nodes)(n.parent?items.get(n.parent).obj:local).add(items.get(n.id).obj)
      const box=new T.Box3(),tmp=new T.Box3(),qRot=new T.Quaternion(),sz=new T.Vector3(),center=new T.Vector3()
      // Compute in avatar space, irrespective of parent world transform.
      const matrices=[]
      local.traverse(o=>{matrices.push({o,m:new T.Matrix4(),parent:transforms.get(o.parent)});transforms.set(o,matrices.at(-1).m)})
      function measure(){
        box.makeEmpty()
        for(const {o,m,parent} of matrices){
          o.updateMatrix()
          if(parent)m.multiplyMatrices(parent,o.matrix)
          else m.copy(o.matrix)
          if(o.isMesh)box.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(m))
        }
        box.getSize(sz);box.getCenter(center)
      }
      measure()
      const rest=center.clone(),floorY=box.min.y
      const target=Math.min(present.targetHeight,b.height)/Math.max(.0001,sz.y)
      const offset=Math.min(present.hoverHeight,b.height*.3)
      const tracks=new Map(d.animations.map(a=>[a.id,{...a,item:items.get(a.node),dir:a.axis?new T.Vector3(...a.axis):null}]))
      const dynamic=new Set()
      if(!options.reducedMotion)for(const a of tracks.values())if(a.type==='deform'){
        const {item,dir}=a
        if(!item.rest){
          item.rest=item.obj.geometry
          item.obj.geometry=item.rest.clone()
          dynamic.add(item)
        }
        a.side=new T.Vector3(0,0,1)
        if(Math.abs(dir.z)>.96)a.side.set(0,1,0)
        a.side.cross(dir).normalize()
      }
      const layers=new Map(states.map(s=>[s,(d.states[s]??[]).map(id=>tracks.get(id))]))
      let nChannels=0
      function layer(state,scale){
        if(!scale)return
        for(const a of layers.get(state)){
          const {item,dir}=a,obj=item.obj
          const w=a.type==='spin'?0:a.amplitude*scale*Math.sin(elapsed*a.frequency*2*Math.PI+a.phase)
          nChannels++
          if(a.type==='deform'){item.wave=a;item.amount=scale}
          else if(a.type==='pulse')obj.scale.copy(item.s).multiplyScalar(1+w)
          else if(a.type==='glow')obj.material.emissiveIntensity=clamp(item.e+w,0,2)
          else if(a.type==='bob'||a.property==='translation')obj.position.copy(item.p).addScaledVector(dir,w)
          else obj.quaternion.copy(item.r).multiply(qRot.setFromAxisAngle(dir,a.type==='spin'?a.speed*elapsed*scale:w))
        }
      }
      const bounds={width:0,height:0,depth:0,bottom:0,top:0,nameplate:0}
      function draw(){
        for(const {obj,p,r,s,e} of base){
          obj.position.copy(p);obj.quaternion.copy(r);obj.scale.copy(s)
          if(obj.material)obj.material.emissiveIntensity=e
        }
        for(const item of dynamic)item.wave=null
        nChannels=0
        let lift=0
        if(!options.reducedMotion){
          if(active!=='resting')layer('idle',1)
          if(moving)layer('moving',1)
          if(active!=='idle'&&!(active==='moving'&&moving))layer(active,intensity)
          if(gesture)layer(gesture,strength)
          const mode=present.locomotion
          if(mode==='hover')lift=.028*Math.sin(elapsed*1.8)
          if(moving&&mode==='walk')lift=.035*Math.abs(Math.sin(elapsed*speed*5))
          if(moving&&mode==='roll')local.rotation.z=-elapsed*speed
        }
        for(const item of dynamic)deform(item,item.wave,elapsed,item.amount)
        measure()
        // The horizontal diagonal also bounds the footprint after any host yaw.
        const bottom=clamp(offset+lift,0,b.height*.35)
        const scale=Math.min(target,(b.height-bottom)/Math.max(.0001,sz.y),b.width/Math.max(.0001,Math.hypot(sz.x,sz.z)))
        frame.scale.setScalar(scale)
        // Retain authored translation while clipping only excess movement.
        const room=Math.max(0,(b.width-Math.hypot(sz.x,sz.z))*.35)
        const dx=clamp((center.x-rest.x)*scale,-room,room),dz=clamp((center.z-rest.z)*scale,-room,room)
        const grounded=clamp(bottom+(box.min.y-floorY)*scale,0,Math.max(0,b.height-sz.y*scale))
        frame.position.set(dx-center.x*scale,grounded-box.min.y*scale,dz-center.z*scale)
        bounds.width=sz.x*scale;bounds.height=sz.y*scale;bounds.depth=sz.z*scale
        bounds.bottom=grounded;bounds.top=grounded+bounds.height;bounds.nameplate=bounds.top+present.nameplateOffset
      }
      draw()
      return {frame,draw,bounds,release,stats:()=>({triangles:resources.triangles,vertices:resources.vertices,drawCalls:resources.geos.size,quality,activeChannels:nChannels,fallback:!!backup,hash})}
    }catch(e){release();throw e}
  }
  function swap(q){
    const next=mount(q)
    view?.release();view=next;quality=q
    object3D.add(next.frame)
  }
  swap(quality)
  return {object3D,
    setState(name,o={}){
      if(disposed||!states.includes(name))return
      const weight=bounded(o.intensity,0,1,1)
      if(o.duration>0){gesture=name;left=bounded(o.duration,0,10,1);strength=weight}
      else {active=name;intensity=weight}
    },
    setMotion(m){moving=!!m.moving;speed=bounded(m.speed,0,4,1)},
    update(delta){
      if(disposed)return
      const dt=bounded(delta,0,.25,0)
      elapsed=(elapsed+dt)%86400
      if(gesture&&(left-=dt)<=0)gesture=''
      view.draw()
    },
    setQuality(q){if(!disposed&&q!==quality&&['low','medium','high'].includes(q))swap(q)},
    getBounds:()=>({...view.bounds}),getDiagnostics:()=>view.stats(),
    dispose(){if(!disposed){disposed=true;view.release();object3D.removeFromParent()}}
  }
}
