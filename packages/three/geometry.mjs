import * as T from 'three'
import {box,extrude,sweep,metaball,subdivision} from './surfaces.mjs'
import {estimate,capabilities,sweepSegments} from '@sinyaa/selfglyph-core'
const factories={
  box,extrude,sweep,metaball,subdivision,
  cone:g=>new T.ConeGeometry(g.radius,g.height,g.radialSegments),
  cylinder:g=>new T.CylinderGeometry(g.radiusTop,g.radiusBottom,g.height,g.radialSegments),
  sphere:g=>new T.SphereGeometry(g.radius,g.widthSegments,g.heightSegments),
  capsule:g=>new T.CapsuleGeometry(g.radius,g.length,g.capSegments,g.radialSegments),
  torus:g=>new T.TorusGeometry(g.radius,g.tube,g.radialSegments,g.tubularSegments),
  icosahedron:g=>new T.IcosahedronGeometry(g.radius,g.detail),
  octahedron:g=>new T.OctahedronGeometry(g.radius,g.detail),
  tube:g=>new T.TubeGeometry(new T.CatmullRomCurve3(g.points.map(v=>new T.Vector3(...v)),g.closed,'centripetal'),g.tubularSegments,g.radius,g.radialSegments,g.closed),
  mesh:g=>{
    const o=new T.BufferGeometry()
    o.setAttribute('position',new T.Float32BufferAttribute(g.positions,3))
    o.setIndex(g.indices.slice())
    if(g.normals)o.setAttribute('normal',new T.Float32BufferAttribute(g.normals,3))
    else o.computeVertexNormals()
    if(g.uvs)o.setAttribute('uv',new T.Float32BufferAttribute(g.uvs,2))
    return o
  }
}
const cache=new Map()
export function cacheStats(){return {entries:cache.size,references:[...cache.values()].reduce((n,x)=>n+x.refs,0)}}
export function clearCache(max=0){
  for(const [k,v] of cache){
    if(cache.size<=max)break
    if(!v.refs){cache.delete(k);v.dispose()}
  }
}
function lower(g,ratio){
  const o={...g}
  if(g.type==='sweep')[o.radialSegments,o.tubularSegments]=sweepSegments(g)
  for(const [k,min] of Object.entries({radialSegments:5,tubularSegments:8,capSegments:2,widthSegments:6,heightSegments:4}))
    if(k in o)o[k]=Math.min(o[k],Math.max(min,Math.round(o[k]*ratio)))
  if(g.type==='sweep')o.tubularSegments=Math.max(o.tubularSegments,Math.min(g.path.length-1,sweepSegments(g)[1]))
  if('detail' in g)o.detail=Math.max(ratio>.27&&g.detail?1:0,Math.round(g.detail*ratio))
  if(g.bevel)o.bevel={...g.bevel,segments:Math.max(1,Math.round(g.bevel.segments*ratio))}
  if(g.type==='subdivision')o.iterations=Math.round(g.iterations*ratio)
  if(g.type==='metaball')o.resolution=Math.max(6,Math.round(g.resolution*ratio))
  return o
}
function prominence({geometry:g,transform:{scale}}){
  const radius=g.radius??g.radiusTop??g.width?.[0]??g.width??1
  return Math.max(.1,Math.min(1,Math.max(...scale)*radius*2))
}
// Spend the available budget on the authored surface first. Prefer a modest
// reduction on an accent to the same reduction on a large body.
function fit(meshes,limit,vertices){
  const choices=meshes.map(m=>{
    const [t,v]=estimate(m.geometry)
    return {source:m.geometry,def:m.geometry,t,v,weight:prominence(m),level:0}
  })
  let triangles=choices.reduce((sum,x)=>sum+x.t,0),verts=choices.reduce((sum,x)=>sum+x.v,0)
  const ratios=[.9,.8,.68,.55,.44,.32,.22,.12,.04]
  while(triangles>limit||verts>vertices){
    let item,score=Infinity
    for(const x of choices){
      if(x.level>=ratios.length||x.source.type==='mesh')continue
      const cost=(1-ratios[x.level])*(.5+x.weight)
      if(cost<score){item=x;score=cost}
    }
    if(!item)return null
    const ratio=ratios[item.level++]
    const def=lower(item.source,ratio)
    if(def.type==='metaball'&&def.resolution===item.def.resolution)continue
    let t,v
    try{[t,v]=estimate(def)}catch(e){
      if(def.type==='metaball'&&e.path==='/balls')continue
      throw e
    }
    if(t>=item.t&&v>=item.v)continue
    triangles+=t-item.t;verts+=v-item.v
    Object.assign(item,{def,t,v})
  }
  return choices.map(x=>x.def)
}
export function acquire(doc,b,quality,hash,allowFallback){
  const limit=Math.min(b.triangles,capabilities.qualities[quality]??0)
  if(!limit)throw new Error('Unknown quality')
  const key=hash&&[hash,'1.1.0',quality,b.vertices,limit,allowFallback].join('/')
  const cached=key&&cache.get(key)
  if(cached){cached.refs++;cache.delete(key);cache.set(key,cached);return cached}
  const meshes=doc.nodes.filter(n=>n.geometry)
  const target=doc.presentation.lod?.[quality]
  const definitions=(target<limit?fit(meshes,target,b.vertices):null)??fit(meshes,limit,b.vertices)
  if(!definitions){
    if(!allowFallback)throw new Error('Cannot simplify within this quality budget.')
    return null
  }
  const geos=new Map()
  let triangles=0,vertices=0
  const dispose=()=>{for(const g of geos.values())g.dispose()}
  try{
    definitions.forEach((def,i)=>{
      const g=factories[def.type](def)
      if(def.detail===0&&meshes[i].geometry.detail>0){
        // A simplified smooth polyhedron must not switch to faceted normals.
        const {normal,position}=g.attributes,v=new T.Vector3()
        for(let j=0;j<position.count;j++){
          v.fromBufferAttribute(position,j).normalize()
          normal.setXYZ(j,v.x,v.y,v.z)
        }
      }
      geos.set(meshes[i].id,g)
      const pos=g.attributes.position
      vertices+=pos.count
      triangles+=(g.index?.count??pos.count)/3
      if(vertices>b.vertices||triangles>limit||geos.size>b.draws)throw new Error('Compiled geometry over budget.')
      for(const attr of Object.values(g.attributes))if(!attr.array.every(Number.isFinite))throw new Error('Nonfinite geometry.')
      g.computeBoundingBox()
      if(g.boundingBox.isEmpty())throw new Error('Empty geometry.')
    })
  }catch(e){dispose();throw e}
  const entry={refs:1,geos,triangles,vertices,dispose,release(){
    if(--entry.refs===0&&(!key||cache.get(key)!==entry))dispose()
    clearCache(24)
  }}
  clearCache(23)
  if(key&&cache.size<24)cache.set(key,entry)
  return entry
}
