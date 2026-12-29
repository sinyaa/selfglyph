import {metasurface} from './field.mjs'
export {metasurface}
import {schema,geometryTypes,channels,states,locomotion} from './schema.mjs'
export {schema,geometryTypes,channels,states,locomotion}
export const version='1.1.0'
export const limits=Object.freeze({bytes:131072,nodes:64,depth:8,materials:16,channels:32,triangles:20000,vertices:20000,draws:32,transparent:4,width:1.8,height:2.4})
export const capabilities={format:'selfglyph',formatVersion:version,versions:['1.0.0',version],alsoAccepts:['synthform'],geometryTypes,channels,states,locomotion,limits,qualities:{low:2000,medium:8000,high:20000},export:['json']}
export function budget(profile){
  const b={...limits}
  if(profile && typeof profile==='object')for(const k of Object.keys(b)){
    const v=profile[k]
    if(Number.isFinite(v)&&v>0)b[k]=Math.min(b[k],v)
  }
  return b
}
const own=(o,k)=>Object.hasOwn(o,k)
const encoder=new TextEncoder()
function error(path,message,code='INVALID_FIELD',extra={}){throw {code,path,message,...extra}}
function cap(path,actual,limit,name){
  if(actual>limit)error(path,name+' exceeds the allowed budget.','GEOMETRY_BUDGET_EXCEEDED',{actual,limit})
}
function size(raw,b){
  if(raw.length>b.bytes||encoder.encode(raw).length>b.bytes)error('','Reduce the document size.','PAYLOAD_TOO_LARGE',{limit:b.bytes})
}
// Bound JS input too, before recursing, converting to JSON or allocating geometry.
function preflight(v,path='',depth=0,context={seen:new WeakSet(),left:70000}){
  if(--context.left<0||depth>16)error(path,'Document too complex.')
  if(typeof v==='string'){
    context.left-=v.length/2
    if(context.left<0||v.length>1024||/[\ud800-\udfff]/u.test(v))error(path,'Invalid string.')
    return
  }
  if(typeof v==='number'&&Number.isFinite(v)||typeof v==='boolean')return
  if(!v||typeof v!=='object'||context.seen.has(v))error(path,'Expected finite acyclic JSON.')
  if(!Array.isArray(v)&&![null,Object.prototype].includes(Object.getPrototypeOf(v)))error(path,'Expected a plain object.')
  context.seen.add(v)
  if(Array.isArray(v)&&v.length>60000)error(path,'Array too long.')
  for(const k of Object.keys(v)){
    if(k.length>64||['constructor','prototype','__proto__'].includes(k)||!/^[a-zA-Z0-9_-]+$/.test(k))error(path,'Invalid property name.')
    if(!own(Object.getOwnPropertyDescriptor(v,k),'value'))error(path,'Expected a JSON property.')
    preflight(v[k],path+'/'+k,depth+1,context)
  }
  context.seen.delete(v)
}
function check(s,v,p){
  if(s.oneOf){
    const field=s.oneOf[0].properties.kind?'kind':'type'
    const variant=s.oneOf.find(o=>o.properties[field].const===v?.[field])
    if(!variant)error(p+'/'+field,'Choose a supported '+field+'.','UNSUPPORTED_TYPE')
    return check(variant,v,p)
  }
  if(own(s,'const')&&s.const!==v)error(p,'Expected '+s.const,p==='/version'?'UNSUPPORTED_VERSION':'INVALID_FIELD')
  if(s.enum&&!s.enum.includes(v)||s.not?.enum?.includes(v))error(p,'Unsupported value.',p==='/version'?'UNSUPPORTED_VERSION':'INVALID_FIELD')
  if(s.type==='object'){
    if(!v||typeof v!=='object'||Array.isArray(v))error(p,'Expected object.')
    const fields=s.properties??{},keys=Object.keys(v),out={}
    if(keys.length>s.maxProperties||keys.length<s.minProperties)error(p,'Invalid property count.')
    for(const k of s.required??[])if(!own(v,k))error(p+'/'+k,'Required field missing.')
    for(const k of keys){
      if(s.propertyNames)check(s.propertyNames,k,p+'/'+k)
      const def=own(fields,k)?fields[k]:s.additionalProperties
      if(!def)error(p+'/'+k,'Unknown property.','UNKNOWN_PROPERTY')
      out[k]=check(def,v[k],p+'/'+k)
    }
    for(const [k,def] of Object.entries(fields))if(!own(out,k)&&own(def,'default'))out[k]=check(def,def.default,p+'/'+k)
    return out
  }
  if(s.type==='array'){
    if(!Array.isArray(v)||v.length<s.minItems||v.length>s.maxItems)error(p,'Expected '+s.minItems+'–'+s.maxItems+' items.')
    if(s.uniqueItems&&new Set(v).size!==v.length)error(p,'Duplicate channel.')
    return Array.from(v,(x,i)=>check(s.items,x,p+'/'+i))
  }
  if(s.type==='number'||s.type==='integer'){
    if(!Number.isFinite(v)||v<s.minimum||v>s.maximum||s.type==='integer'&&!Number.isInteger(v))error(p,'Expected '+s.type+' in ['+s.minimum+', '+s.maximum+'].')
  }else if(s.type&&typeof v!==s.type)error(p,'Expected '+s.type+'.')
  if(s.type==='string'){
    if(!v.trim()||[...v].length>s.maxLength||!new RegExp(s.pattern,'u').test(v))error(p,'Invalid text, color or identifier.')
  }
  return v
}
const diff=(a,b)=>a.map((x,i)=>x-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function contour(points,p){
  const n=points.length,point=i=>points[i%n]
  function side(a,b,c){
    const z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    return Math.abs(z)<1e-9?0:Math.sign(z)
  }
  for(let i=0;i<n;i++){
    const a=point(i),b=point(i+1)
    if(!side(a,b,point(i+2)))error(p+'/'+i,'Remove duplicate or collinear corners. The contour closes automatically.')
    for(let j=i+2;j<n;j++){
      if(i===0&&j===n-1)continue
      const c=point(j),d=point(j+1)
      if([0,1].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k])||Math.max(c[k],d[k])<Math.min(a[k],b[k])))continue
      if(side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0)error(p+'/'+j,'Self-intersecting contour.')
    }
  }
}
export function sweepSegments(g){
  const [radial,length]=({low:[8,16],medium:[12,32],high:[20,56]})[g.smoothness??'medium']
  return [g.radialSegments??radial,g.tubularSegments??Math.max(length,g.path.length-1)]
}
function loopCount(geometry,p){
  const {positions,indices,iterations}=geometry
  const edges=new Map(),boundary=new Map()
  for(let k=0;k<indices.length;k++){
    const a=indices[k],b=indices[k%3===2?k-2:k+1],key=Math.min(a,b)*20000+Math.max(a,b)
    const old=edges.get(key)
    if(old===null||old?.[0]===a)error(p+'/indices/'+k,'Use an oriented manifold triangle mesh.')
    edges.set(key,old?null:[a,b])
  }
  for(const edge of edges.values())if(edge)for(const v of edge)boundary.set(v,(boundary.get(v)??0)+1)
  for(const n of boundary.values())if(n!==2)error(p+'/indices','Boundary must form simple loops.')
  let v=positions.length/3,e=edges.size,f=indices.length/3
  for(let i=0;i<iterations;i++){v+=e;e=e*2+3*f;f*=4}
  return [f,v]
}
export function estimate(g,p=''){
  const {radialSegments:r,tubularSegments:t,widthSegments:w,heightSegments:h,positions:a,indices:b,points}=g
  switch(g.type){
    case 'box':{
      if(!g.bevel)return [12,24]
      if(2*g.bevel.radius>=Math.min(g.width,g.height,g.depth))error(p+'/bevel/radius','Keep bevel smaller than half the shortest side.')
      const n=2*g.bevel.segments+1
      return [12*n*n,6*(n+1)**2]
    }
    case 'sweep':{
      const [radial,slices]=sweepSegments(g)
      if(g.width.length!==g.path.length)error(p+'/width','Provide one width per path point.')
      if(g.thickness&&g.thickness.length!==g.path.length)error(p+'/thickness','Provide one thickness per path point.')
      if(g.thickness&&g.profile==='circle')error(p+'/thickness','Use ellipse for variable thickness.')
      for(let i=1;i<g.path.length;i++)if(Math.hypot(...diff(g.path[i],g.path[i-1]))<.0001)error(p+'/path/'+i,'Sweep segment too short.')
      return [2*radial*(slices+1),radial*(slices+3)+2]
    }
    case 'metaball':{
      const mesh=metasurface(g)
      if(!mesh.indices.length)error(p+'/balls','Empty field. Bring the balls closer together or increase their radii.')
      return [mesh.indices.length/3,mesh.positions.length/3]
    }
    case 'sphere':return [2*w*(h-1),(w+1)*(h+1)]
    case 'cone':return [2*r,4*r+3]
    case 'cylinder':
      if(!g.radiusTop&&!g.radiusBottom)error(p,'A cylinder must have at least one positive radius.')
      return [g.radiusTop*g.radiusBottom?4*r:2*r,6*r+4]
    case 'capsule':return [2*r*(2*g.capSegments+1),(r+1)*(2*g.capSegments+2)]
    case 'icosahedron':case 'octahedron':{
      const n=(g.type==='octahedron'?8:20)*(g.detail+1)**2
      return [n,3*n]
    }
    case 'tube':
      if(g.closed&&points.length<3)error(p+'/points','Closed tube needs three points.')
      for(let i=1;i<points.length+Number(g.closed);i++){
        if(Math.hypot(...diff(points[i%points.length],points[i-1]))<.0001)error(p+'/points/'+i,'Tube segment too short.')
      }
      // fall through
    case 'torus':return [2*r*t,(r+1)*(t+1)]
    case 'extrude':{
      contour(points,p+'/points')
      if(g.bevel){
        const shortest=Math.min(...points.map((v,i)=>Math.hypot(...diff(v,points[(i+1)%points.length]))))
        if(g.bevel.radius*2>=Math.min(g.depth,shortest))error(p+'/bevel/radius','Bevel too large for this contour or depth.')
      }
      const n=4*points.length-4+4*points.length*(g.bevel?.segments??0)
      return [n,n*3]
    }
    case 'subdivision':case 'mesh':{
      if(a.length%3||b.length%3)error(p,'Positions and indices must be complete triples.')
      if(g.normals&&g.normals.length!==a.length)error(p+'/normals','Supply three values per vertex.')
      if(g.uvs&&g.uvs.length*3!==a.length*2)error(p+'/uvs','Supply two values per vertex.')
      const pos=i=>{
        if(b[i]>=a.length/3)error(p+'/indices/'+i,'Vertex index out of range.')
        return a.slice(3*b[i],3*b[i]+3).map(Math.fround)
      }
      for(let i=0;i<b.length;i+=3){
        const o=pos(i)
        if(Math.hypot(...cross(diff(pos(i+1),o),diff(pos(i+2),o)))<1e-10)error(p+'/indices/'+i,'Zero-area triangle.')
      }
      return g.type==='subdivision'?loopCount(g,p):[b.length/3,a.length/3]
    }
  }
}
function semantics(d,b){
  const lod=d.presentation.lod
  if(lod&&d.version==='1.0.0')error('/presentation/lod','Use version 1.1.0 for detail targets.','UNSUPPORTED_VERSION')
  if(lod&&lod.low>lod.medium)error('/presentation/lod/low','Low must not exceed medium.')
  const ids=new Map(),anim=new Set(),warnings=[]
  let fieldCount=0
  const usage={triangles:0,vertices:0,draws:0,transparent:0}
  cap('/nodes',d.nodes.length,b.nodes,'Nodes')
  cap('/materials',Object.keys(d.materials).length,b.materials,'Materials')
  cap('/animations',d.animations.length,b.channels,'Channels')
  d.nodes.forEach((n,i)=>{
    if(ids.has(n.id))error('/nodes/'+i+'/id','Duplicate node ID.')
    ids.set(n.id,n)
  })
  d.nodes.forEach((n,i)=>{
    const p='/nodes/'+i,seen=new Set()
    for(let a=n;a;a=ids.get(a.parent)){
      if(seen.has(a.id))error(p+'/parent','Parent cycle.')
      if(a.parent&&!ids.has(a.parent))error('/nodes/'+d.nodes.indexOf(a)+'/parent','Unknown parent.')
      seen.add(a.id);cap(p+'/parent',seen.size,b.depth,'Depth')
    }
    if(n.kind==='group')return
    if(!own(d.materials,n.material))error(p+'/material','Unknown material.')
    if(d.materials[n.material].opacity<1)cap(p,++usage.transparent,b.transparent,'Transparent meshes')
    cap(p,++usage.draws,b.draws,'Draw calls')
    if(d.version==='1.0.0'&&(n.geometry.bevel||['sweep','subdivision','metaball'].includes(n.geometry.type)))error(p+'/geometry','Use version 1.1.0 for this surface.','UNSUPPORTED_VERSION')
    if(n.geometry.type==='metaball')cap(p+'/geometry',++fieldCount,4,'Metaball fields')
    const [triangles,vertices]=estimate(n.geometry,p+'/geometry')
    cap(p+'/geometry',usage.triangles+=triangles,b.triangles,'Triangles')
    cap(p+'/geometry',usage.vertices+=vertices,b.vertices,'Vertices')
  })
  if(!usage.draws)error('/nodes','At least one mesh is required.')
  d.animations.forEach((a,i)=>{
    const p='/animations/'+i
    if(anim.has(a.id))error(p+'/id','Duplicate animation ID.')
    anim.add(a.id)
    if(!ids.has(a.node))error(p+'/node','Unknown node.')
    if(a.type==='deform'){
      if(d.version==='1.0.0')error(p+'/type','Use version 1.1.0 for deform.','UNSUPPORTED_VERSION')
      if(ids.get(a.node).kind!=='mesh')error(p+'/node','Deform requires a mesh.')
    }
    if(a.type==='glow'&&ids.get(a.node).kind!=='mesh')error(p+'/node','Glow requires a mesh.')
    if(a.axis){
      const length=Math.hypot(...a.axis)
      if(length<1e-6)error(p+'/axis','Expected a nonzero direction.')
      if(Math.abs(1-length)>1e-12)a.axis=a.axis.map(x=>x/length)
    }
  })
  const used=new Set()
  for(const [state,refs] of Object.entries(d.states))refs.forEach((id,i)=>{
    if(!anim.has(id))error('/states/'+state+'/'+i,'Unknown channel.')
    used.add(id)
  })
  for(const id of anim)if(!used.has(id))warnings.push('Unmapped channel '+id)
  return {usage,warnings}
}
export function canonical(v){
  if(Array.isArray(v))return '['+v.map(canonical).join(',')+']'
  if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}'
  return JSON.stringify(v)
}
export function validateAvatar(input,options={}){
  try{
    const b=budget(options.profile)
    if(typeof input==='string'){size(input,b);input=JSON.parse(input)}
    preflight(input);size(JSON.stringify(input),b)
    const normalized=check(schema,input,'')
    normalized.format='selfglyph'
    const result=semantics(normalized,b)
    size(JSON.stringify(normalized),b)
    return {ok:true,formatVersion:normalized.version,normalized,...result}
  }catch(e){
    return {ok:false,formatVersion:version,warnings:[],errors:[typeof e?.path==='string'?e:{code:'INVALID_JSON',path:'',message:'Expected a finite JSON document.'}]}
  }
}
export function migrate(input){
  const v=validateAvatar(input)
  if(!v.ok)throw Object.assign(new Error(v.errors[0].message),v.errors[0])
  return v.normalized
}
export async function contentHash(definition){
  const bytes=encoder.encode(canonical(migrate(definition)))
  return 'sha256:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
}
