import * as T from 'three'
import {sweepSegments,metasurface} from '@sinyaa/selfglyph-core'

function indexed({positions,indices}){
  const out=new T.BufferGeometry()
  out.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  out.setIndex(indices)
  out.computeVertexNormals()
  return out
}
export function metaball(g){return indexed(metasurface(g))}

// Transport a cross section down a centripetal spline. Width samples are tied to
// the authored control points, including when those are unevenly spaced.
export function sweep(g){
  const [n,steps]=sweepSegments(g)
  const curve=new T.CatmullRomCurve3(g.path.map(p=>new T.Vector3(...p)),false,'centripetal')
  const positions=[],indices=[],tangent=new T.Vector3(),last=new T.Vector3()
  const across=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3(),rot=new T.Quaternion()
  for(let i=0;i<=steps;i++){
    const t=i/steps
    curve.getTangent(t,tangent)
    if(!tangent.lengthSq())tangent.copy(i?last:new T.Vector3(0,1,0))
    if(!i){
      across.set(0,0,1)
      if(Math.abs(tangent.z)>.96)across.set(0,1,0)
      across.cross(tangent).normalize()
    }else across.applyQuaternion(rot.setFromUnitVectors(last,tangent)).normalize()
    up.crossVectors(tangent,across).normalize()
    last.copy(tangent)
    curve.getPoint(t,point)
    const u=t*(g.path.length-1),k=Math.min(Math.floor(u),g.path.length-2),f=u-k
    const interpolate=a=>T.MathUtils.lerp(a[k],a[k+1],f*f*(3-2*f))
    const w=interpolate(g.width),h=g.thickness?interpolate(g.thickness):g.profile==='ribbon'?w*.09:w
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,angle=g.twist*t*Math.PI/180
      const x=w*Math.cos(a),y=h*Math.sin(a)
      const dx=x*Math.cos(angle)-y*Math.sin(angle),dy=y*Math.cos(angle)+x*Math.sin(angle)
      positions.push(point.x+dx*across.x+dy*up.x,point.y+dx*across.y+dy*up.y,point.z+dx*across.z+dy*up.z)
      if(i){
        const b=(i-1)*n+j,c=(i-1)*n+(j+1)%n
        indices.push(b,c,b+n,c,c+n,b+n)
      }
    }
  }
  // Caps have separate normals so even a wide cut end finishes cleanly.
  for(const end of [0,1]){
    const start=positions.length/3,offset=end*steps*n*3
    positions.push(...positions.slice(offset,offset+3*n),...g.path[end?g.path.length-1:0])
    for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n
      indices.push(start+n,end?a:b,end?b:a)
    }
  }
  return indexed({positions,indices})
}

export function box(g){
  if(!g.bevel)return new T.BoxGeometry(g.width,g.height,g.depth)
  const {radius:r,segments:s}=g.bevel,n=2*s+1
  const out=new T.BoxGeometry(1,1,1,n,n,n)
  const {position,normal}=out.attributes
  const dir=new T.Vector3(),p=new T.Vector3()
  const sizes=[g.width,g.height,g.depth]
  for(let i=0;i<position.count;i++){
    dir.fromBufferAttribute(position,i)
    for(let k=0;k<3;k++){
      const a=dir.getComponent(k),b=(Math.round(Math.abs(a)*n*2)-1)/(2*s)
      dir.setComponent(k,b*Math.sign(a))
      p.setComponent(k,(sizes[k]/2-r)*Math.sign(a))
    }
    dir.normalize()
    p.addScaledVector(dir,r)
    position.setXYZ(i,p.x,p.y,p.z)
    normal.setXYZ(i,dir.x,dir.y,dir.z)
  }
  return out
}

export function extrude(g){
  const r=g.bevel?.radius??0
  const out=new T.ExtrudeGeometry(new T.Shape(g.points.map(v=>new T.Vector2(...v))),{
    depth:g.depth-2*r,bevelEnabled:!!r,bevelThickness:r,bevelSize:r,bevelOffset:-r,
    bevelSegments:g.bevel?.segments??0,steps:1
  })
  if(r)out.translate(0,0,r)
  return out
}

// Loop subdivision. Interiors use the one-ring stencil. Boundary edges stay
// on the open silhouette and use the cubic boundary rule.
export function subdivision(g){
  let {positions,indices}=g
  for(let pass=0;pass<g.iterations;pass++){
    const count=positions.length/3
    const neighbours=Array.from({length:count},()=>new Set())
    const boundary=Array.from({length:count},()=>[])
    const edges=new Map(),triangles=[],next=positions.slice()
    function edge(a,b,c){
      const key=Math.min(a,b)*20000+Math.max(a,b)
      const old=edges.get(key)
      if(old){old.d=c;return old.id}
      const id=count+edges.size
      edges.set(key,{a,b,c,id})
      neighbours[a].add(b);neighbours[b].add(a)
      return id
    }
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      const d=edge(a,b,c),e=edge(b,c,a),f=edge(c,a,b)
      triangles.push(a,d,f,d,b,e,f,e,c,d,e,f)
    }
    for(const {a,b,c,d} of edges.values()){
      if(d===undefined){boundary[a].push(b);boundary[b].push(a)}
      for(let k=0;k<3;k++){
        const sum=positions[a*3+k]+positions[b*3+k]
        next.push(d===undefined?sum*.5:sum*.375+(positions[c*3+k]+positions[d*3+k])*.125)
      }
    }
    for(let i=0;i<count;i++){
      const rim=boundary[i].length>0,ring=rim?boundary[i]:neighbours[i]
      const n=rim?2:ring.size
      if(!n)continue
      const beta=rim?.125:(.625-(.375+.25*Math.cos(2*Math.PI/n))**2)/n
      for(let k=0;k<3;k++){
        let total=0
        for(const j of ring)total+=positions[j*3+k]
        next[i*3+k]=positions[i*3+k]*(1-n*beta)+beta*total
      }
    }
    positions=next;indices=triangles
  }
  return indexed({positions,indices})
}
