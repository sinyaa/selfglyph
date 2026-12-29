import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import Ajv from 'ajv/dist/2020.js'
import * as T from 'three'
import {validateAvatar,contentHash,schema,states} from '@sinyaa/selfglyph-core'
import {examples,Pepper} from '@sinyaa/selfglyph-core/examples'
import {createAvatar,compileAvatar,safeAvatar,clearCache,cacheStats} from '@sinyaa/selfglyph-three'

const verify=new Ajv({strict:false}).compile(schema)
test('published schema, fixtures and canonical forms agree',async()=>{
  assert.deepEqual(schema,JSON.parse(readFileSync('packages/core/schema.json')))
  for(const [name,d] of Object.entries(examples)){
    assert.deepEqual(JSON.parse(JSON.stringify(d)),JSON.parse(readFileSync('examples/'+name+'.json')))
    assert.ok(verify(d),JSON.stringify(verify.errors))
    const v=validateAvatar(d)
    assert.ok(v.ok,JSON.stringify(v.errors))
    assert.ok(verify(v.normalized))
    assert.deepEqual(validateAvatar(v.normalized),v)
    assert.equal(await contentHash(Object.fromEntries(Object.entries(d).reverse())),await contentHash(v.normalized))
  }
})
test('structural, graph, polygon and mesh errors',()=>{
  for(const [change,path] of [
    [d=>d.version='2.0.0','/version'],[d=>d.name='<svg onload=alert(1)>','/name'],
    [d=>d.description='a\u202eb','/description'],[d=>d.name='a\ud800','/name'],
    [d=>d.nodes[1].id='assembly','/nodes/1/id'],[d=>d.nodes[0].parent='core','/nodes/0/parent'],
    [d=>d.nodes[1].parent='ghost','/nodes/1/parent'],[d=>d.nodes[1].material='toString','/nodes/1/material'],
    [d=>d.nodes[0].material='gold','/nodes/0/material'],[d=>d.nodes[1].geometry.type='url','/nodes/1/geometry/type'],
    [d=>d.nodes[1].geometry.radius=Infinity,'/nodes/1/geometry/radius'],[d=>d.seed=NaN,'/seed'],
    [d=>d.animations[0].axis=[0,0,0],'/animations/0/axis'],[d=>d.states.idle=['eval'],'/states/idle/0'],
    [d=>d.animations[0].node='x','/animations/0/node'],[d=>d.animations[0].speed=120,'/animations/0/speed'],
    [d=>d.materials.gold.shader='fetch()','/materials/gold/shader'],[d=>d.materials.gold.map='https://invalid.example','/materials/gold/map'],
    [d=>d.nodes[1].geometry={type:'extrude',points:[[0,0],[1,1],[0,1],[1,0]],depth:1},'/nodes/1/geometry/points/2'],
    [d=>d.nodes[1].geometry={type:'tube',points:[[0,0,0],[0,0,0]],radius:.1},'/nodes/1/geometry/points/1'],
    ...[[[0,1,3],'2'],[[1,1,2],'0']].map(([indices,n])=>[d=>d.nodes[1].geometry={type:'mesh',positions:[0,0,0,0,1,0,0,0,1],indices},'/nodes/1/geometry/indices/'+n])
  ]){
    const d=structuredClone(Pepper);change(d)
    const v=validateAvatar(d)
    assert.equal(v.ok,false,path);assert.equal(v.errors[0].path,path)
  }
  assert.equal(validateAvatar(Pepper,{profile:{triangles:100}}).errors[0].code,'GEOMETRY_BUDGET_EXCEEDED')
  const repeat=structuredClone(Pepper)
  const rings=repeat.nodes.filter(n=>n.geometry?.type==='torus')
  rings[0].geometry={type:'torus',radius:1,tube:.1,tubularSegments:128,radialSegments:64}
  rings[1].geometry=rings[0].geometry
  assert.equal(validateAvatar(repeat).errors[0].code,'GEOMETRY_BUDGET_EXCEEDED')
  for(const v of [' '.repeat(131073),'['.repeat(2000)+']'.repeat(2000),'{"__proto__":{"polluted":true}}',
    {...Pepper,nodes:Array(100000)},null,42,{},JSON.parse('{"constructor":{}}')])assert.equal(validateAvatar(v).ok,false)
  assert.equal({}.polluted,undefined)
})
test('all shapes are bounded on all levels and every semantic layer',async()=>{
  const docs=[...Object.values(examples)]
  for(const geo of [{type:'sphere',radius:1},{type:'cone',radius:1,height:1}]){
    const d=structuredClone(Pepper);d.nodes[1].geometry=geo;docs.push(d)
  }
  for(const d of docs){
    const a=await createAvatar(d)
    for(const [q,cap] of [['high',20000],['medium',8000],['low',2000]]){
      a.setQuality(q);assert.ok(a.getDiagnostics().triangles<=cap);assert.ok(!a.getDiagnostics().fallback)
      for(const state of states){
        a.setMotion({moving:true,speed:2});a.setState(state);a.setState('greeting',{duration:.1});a.update(.1)
        const bounds=a.getBounds()
        const box=new T.Box3().setFromObject(a.object3D)
        assert.ok(box.max.y<=2.40001&&box.min.y>=-.00001&&bounds.nameplate>box.max.y)
        assert.ok(box.max.x<=.901&&box.min.z>=-.901&&bounds.height>.1)
      }
    }
    a.dispose();a.dispose()
  }
})
test('subtrees, isolation, grounding, reduced motion, transitions and ownership',async()=>{
  const [a,b]=await Promise.all([createAvatar(Pepper),createAvatar(Pepper)])
  const core=o=>o.object3D.getObjectByName('core')
  assert.equal(core(a).parent.name,'assembly')
  assert.equal(core(a).geometry,core(b).geometry)
  assert.notEqual(core(a).material,core(b).material)
  a.object3D.position.x=21;a.setState('speaking');a.update(.125)
  assert.notEqual(core(a).material.emissiveIntensity,core(b).material.emissiveIntensity)
  assert.deepEqual(core(a).position.toArray(),[0,0,0])
  a.setState('unknown');a.setState('resting');a.update(.1)
  assert.equal(core(a).material.emissiveIntensity,.45)
  a.setState('thinking')
  for(let i=0;i<8000;i++)a.update(.16)
  assert.equal(a.object3D.position.x,21)
  assert.ok(Math.abs(core(a).parent.quaternion.length()-1)<1e-6)
  a.dispose();clearCache()
  assert.ok(cacheStats().references>0)
  b.update(.1);b.dispose();clearCache()
  assert.equal(cacheStats().entries,0)
  const frozen=compileAvatar(Pepper,{reducedMotion:true})
  const before=frozen.getBounds();frozen.setState('speaking');frozen.update(.2)
  assert.deepEqual(frozen.getBounds(),before);frozen.dispose()
  const fallback=await safeAvatar({format:'bad'})
  assert.ok(fallback.object3D.getObjectByName('seed'));fallback.dispose()
})
test('100 distinct instances evict cached resources',async()=>{
  for(let i=0;i<100;i++){
    const v=await createAvatar({...Pepper,seed:i})
    v.setQuality('low');v.dispose()
    assert.ok(cacheStats().entries<=24)
  }
  clearCache();assert.deepEqual(cacheStats(),{entries:0,references:0})
})
