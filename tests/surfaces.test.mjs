import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {validateAvatar,contentHash} from '@sinyaa/selfglyph-core'
import {compileAvatar,createAvatar} from '@sinyaa/selfglyph-three'
import {Aurelia} from '@sinyaa/selfglyph-core/examples'

const sweep={type:'sweep',profile:'ellipse',path:[[-.5,0,0],[.4,.5,.2],[-.3,1,0],[.2,1.5,0]],width:[.01,.22,.14,.01],twist:180,smoothness:'high'}
const bell=Aurelia.nodes[0].geometry
const sub={type:'subdivision',iterations:2,positions:[0,0,0,1,0,0,1,1,0,0,1,0],indices:[0,1,2,0,2,3]}
const doc=geometry=>({format:'selfglyph',version:'1.1.0',name:'Surface',materials:{m:{color:'#ffeecc'}},nodes:[{id:'body',kind:'mesh',geometry,material:'m'}]})
test('1.0 normals, canonical identity and deliberate facets survive lower quality',async()=>{
  for(const detail of [0,1]){
    const original={...doc({type:'icosahedron',radius:.4,detail}),version:'1.0.0'}
    const before=await contentHash(original)
    for(const quality of ['high','medium','low']){
      const a=await createAvatar(original,{quality})
      assert.equal(a.getDiagnostics().hash,before)
      assert.equal(a.getDiagnostics().triangles,detail?80:20)
      a.dispose()
    }
    assert.equal(await contentHash(original),before)
  }
  assert.equal(validateAvatar({...doc(sweep),version:'1.0.0'}).errors[0].code,'UNSUPPORTED_VERSION')
})
test('Adaptive tiers spend only authored detail. All new surface estimates match real geometry',()=>{
  for(const g of [sweep,sub,bell,{type:'box',height:1,depth:1,width:1,bevel:{radius:.14}},
    {type:'extrude',depth:.2,points:[[0,0],[1,0],[1,1],[0,1]],bevel:{radius:.03}}]){
    const {usage}=validateAvatar(doc(g))
    const a=compileAvatar(doc(g))
    const info=a.getDiagnostics()
    assert.equal(usage.triangles,info.triangles,g.type)
    assert.equal(usage.vertices,info.vertices,g.type)
    for(const [q,n] of [['medium',8000],['low',2000],['high',20000]]){
      a.setQuality(q)
      assert.ok(!a.getDiagnostics().fallback)
      if(usage.triangles<=n)assert.equal(a.getDiagnostics().triangles,usage.triangles)
      assert.ok(a.getDiagnostics().triangles<=n)
      const geo=a.object3D.getObjectByName('body').geometry
      assert.ok(geo.attributes.position.array.every(Number.isFinite))
      assert.ok(geo.attributes.normal.array.every(Number.isFinite))
      if(geo.index)assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
    }
    a.dispose()
  }
  const a=compileAvatar({...doc(sweep),presentation:{lod:{medium:1000,low:500}}})
  a.setQuality('medium');assert.ok(a.getDiagnostics().triangles<=1000)
  a.setQuality('low');assert.ok(a.getDiagnostics().triangles<=500)
  a.dispose()
})
test('Reject invalid radii, width mismatches, topology, empty fields and unsupported motion targets',()=>{
  for(const geometry of [
    {...sweep,width:[.08,.2]},{...sweep,thickness:[.1,.2]},{...sweep,twist:Infinity},
    {...sweep,path:[[0,0,0],[0,0,0]],width:[1,1]},
    {...sub,indices:[0,1,2,0,1,3]},{...sub,iterations:8},{...sub,indices:[0,2,4]},
    {...bell,resolution:160},{...bell,balls:[]},{...bell,balls:Array(13).fill(bell.balls[0])},
    {type:'box',width:1,height:1,depth:.1,bevel:{radius:.05}}
  ])assert.ok(!validateAvatar(doc(geometry)).ok)
  const a=doc(sweep)
  a.nodes.push({kind:'group',id:'parent'})
  a.animations=[{...Aurelia.animations.at(-1),node:'parent'}]
  assert.equal(validateAvatar(a).errors[0].path,'/animations/0/node')
})
test('Animated surfaces stay independent of cached siblings and return exactly to rest',async()=>{
  const [a,b,frozen]=await Promise.all([createAvatar(Aurelia),createAvatar(Aurelia),createAvatar(Aurelia,{reducedMotion:true})])
  const get=v=>v.object3D.getObjectByName('bell').geometry.attributes
  const before=get(b).position.array.slice(),rest=get(frozen).position.array.slice()
  assert.notEqual(get(a).position,get(b).position)
  for(let i=0;i<5;i++){a.update(.13);frozen.update(.13)}
  assert.notDeepEqual(get(a).position.array,before)
  assert.notDeepEqual(get(a).normal.array,get(b).normal.array)
  assert.deepEqual(get(b).position.array,before)
  assert.deepEqual(get(frozen).position.array,rest)
  a.setState('resting');a.update(0)
  assert.deepEqual(get(a).position.array,rest)
  for(const v of [a,b,frozen])v.dispose()
})

test('README ribbon is a complete example',()=>{
  const example=readFileSync('README.md','utf8').split('```json')[1].split('```')[0]
  const a=compileAvatar(example,{quality:'medium'})
  assert.equal(a.getDiagnostics().triangles,2280)
  a.dispose()
})
