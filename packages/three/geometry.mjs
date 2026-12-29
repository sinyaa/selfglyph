import * as T from 'three'
import {estimate,capabilities} from '@sinyaa/selfglyph-core'
const factories={
  box:g=>new T.BoxGeometry(g.width,g.height,g.depth),
  cone:g=>new T.ConeGeometry(g.radius,g.height,g.radialSegments),
  cylinder:g=>new T.CylinderGeometry(g.radiusTop,g.radiusBottom,g.height,g.radialSegments),
  sphere:g=>new T.SphereGeometry(g.radius,g.widthSegments,g.heightSegments),
  capsule:g=>new T.CapsuleGeometry(g.radius,g.length,g.capSegments,g.radialSegments),
  torus:g=>new T.TorusGeometry(g.radius,g.tube,g.radialSegments,g.tubularSegments),
  icosahedron:g=>new T.IcosahedronGeometry(g.radius,g.detail),
  octahedron:g=>new T.OctahedronGeometry(g.radius,g.detail),
  tube:g=>new T.TubeGeometry(new T.CatmullRomCurve3(g.points.map(v=>new T.Vector3(...v)),g.closed,'centripetal'),g.tubularSegments,g.radius,g.radialSegments,g.closed),
  extrude:g=>new T.ExtrudeGeometry(new T.Shape(g.points.map(v=>new T.Vector2(...v))),{depth:g.depth,bevelEnabled:false,steps:1}),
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
  if(ratio===1)return g
  const o={...g}
  for(const [k,min] of Object.entries({radialSegments:4,tubularSegments:8,capSegments:2,widthSegments:5,heightSegments:3}))
    if(k in g)o[k]=Math.min(g[k],Math.max(min,Math.floor(g[k]*ratio)))
  if('detail' in g)o.detail=Math.floor(o.detail*ratio)
  return o
}
export function acquire(doc,b,quality,hash,allowFallback){
  const limit=Math.min(b.triangles,capabilities.qualities[quality]??0)
  if(!limit)throw new Error('Unknown quality')
  const key=hash&&[hash,'1.0.0',quality,b.vertices,limit,allowFallback].join('/')
  const cached=key&&cache.get(key)
  if(cached){cached.refs++;cache.delete(key);cache.set(key,cached);return cached}
  let definitions
  const meshes=doc.nodes.filter(n=>n.geometry)
  for(const ratio of quality==='high'?[1]:quality==='medium'?[.8,.55,.3]:[.52,.32,.16]){
    definitions=meshes.map(n=>lower(n.geometry,ratio))
    if(definitions.reduce((total,g)=>total+estimate(g)[0],0)<=limit)break
    definitions=null
  }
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
