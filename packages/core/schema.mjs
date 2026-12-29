// JSON Schema 2020-12. The runtime interprets only this closed subset.
const num=(minimum,maximum,d)=>({type:'number',minimum,maximum,...(d===undefined?{}:{default:d})})
const int=(lo,hi,d)=>({...num(lo,hi,d),type:'integer'})
const list=(items,minItems,maxItems)=>({type:'array',items,minItems,maxItems})
const vec=(n=3,lo=-10,hi=10)=>list(num(lo,hi),n,n)
const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const one=(...values)=>({enum:values})
const key={type:'string',pattern:'^[a-zA-Z][a-zA-Z0-9_-]{0,47}$',not:{enum:['prototype','constructor','__proto__']}}
const map=(child,maxProperties)=>({type:'object',propertyNames:key,additionalProperties:child,maxProperties})
const label=maxLength=>({type:'string',minLength:1,maxLength,pattern:'^[^<>\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u206f\\ufeff]+$'})
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'}
const length=num(.001,10),radius=length,height=length,radialSegments=int(3,64,12),tubularSegments=int(3,128,32),detail=int(0,4,0)
const bevel=obj({radius,segments:int(1,6,3)},['radius'])
const shapeMesh={positions:list(num(-10,10),9,60000),indices:list(int(0,19999),3,60000)}
const shapes={
  box:{width:length,height,depth:length,bevel},
  sphere:{radius,widthSegments:int(3,64,16),heightSegments:int(2,48,12)},
  cylinder:{radiusTop:num(0,10),radiusBottom:num(0,10),height,radialSegments},
  cone:{radius,height,radialSegments},
  capsule:{radius,length,capSegments:int(1,16,4),radialSegments},
  torus:{radius,tube:length,radialSegments,tubularSegments},
  icosahedron:{radius,detail},octahedron:{radius,detail},
  tube:{points:list(vec(),2,128),radius,tubularSegments,radialSegments,closed:{type:'boolean',default:false}},
  extrude:{points:list(vec(2),3,96),depth:length,bevel},
  sweep:{profile:{...one('ellipse','ribbon','circle'),default:'ellipse'},path:list(vec(),2,64),width:list(length,2,64),
    thickness:list(length,2,64),twist:num(-1080,1080,0),smoothness:{...one('low','medium','high'),default:'medium'},
    radialSegments:int(4,32),tubularSegments:int(4,128)},
  metaball:{balls:list(obj({center:vec(),radius:num(.01,5)},['center','radius']),1,12),blend:num(0,1,.4),resolution:int(8,24,16)},
  subdivision:{...shapeMesh,iterations:int(1,3,1)},
  mesh:{...shapeMesh,normals:list(num(-1,1),9,60000),uvs:list(num(-16,16),6,40000)}
}
export const geometryTypes=Object.keys(shapes)
const choice=(types,base,required,extra=[])=>({oneOf:Object.entries(types).map(([type,fields])=>
  obj({...base,type:{const:type},...fields},[...required,'type',...Object.keys(fields).filter(k=>!extra.includes(k)&&!(type==='sweep'&&k.endsWith('Segments'))&&fields[k].default===undefined)]))})
const geometry=choice(shapes,{},[],['normals','uvs','bevel','thickness'])
const axis=vec(3,-1,1),frequency=num(.01,2),phase=num(-6.284,6.284,0)
const waves={frequency,phase}
const movements={
  deform:{...waves,axis,amplitude:num(0,.2),wavelength:num(.05,12)},
  spin:{axis,speed:num(-4,4)},
  pulse:{...waves,amplitude:num(0,.25)},
  glow:{...waves,amplitude:num(0,.8)},
  sway:{...waves,axis,amplitude:num(0,1.57)},
  bob:{...waves,axis,amplitude:num(0,.25)},
  oscillate:{...waves,axis,amplitude:num(0,.25),property:one('translation','rotation')}
}
export const channels=Object.keys(movements)
export const states=['idle','listening','speaking','thinking','greeting','celebrating','moving','resting']
export const locomotion=['hover','glide','roll','walk','static']
const animation=choice(movements,{id:key,node:key},['id','node'])
const material=obj({color,metalness:num(0,1,0),roughness:num(.05,1,.55),emissive:{...color,default:'#000000'},emissiveIntensity:num(0,2,0),opacity:num(.35,1,1)},['color'])
const basis={id:key,parent:key,transform:{...obj({position:{...vec(),default:[0,0,0]},rotation:{...vec(3,-6.284,6.284),default:[0,0,0]},scale:{...vec(3,.05,5),default:[1,1,1]}}),default:{}}}
const node={oneOf:[obj({...basis,kind:{const:'group'}},['id','kind']),obj({...basis,kind:{const:'mesh'},geometry,material:key},['id','kind','geometry','material'])]}
export const schema={
  $schema:'https://json-schema.org/draft/2020-12/schema',
  $id:'https://raw.githubusercontent.com/sinyaa/selfglyph/v1.1.0/packages/core/schema.json',title:'Selfglyph avatar 1.1.0',
  if:{properties:{version:{const:'1.0.0'}}},
  then:{properties:{
    presentation:{properties:{lod:false}},
    nodes:{items:{properties:{geometry:{properties:{type:{not:{enum:['sweep','subdivision','metaball']}},bevel:false}}}}},
    animations:{items:{properties:{type:{not:{const:'deform'}}}}}
  }},
  ...obj({
    format:one('synthform','selfglyph'),version:one('1.0.0','1.1.0'),name:label(64),description:label(320),seed:int(0,4294967295,0),
    presentation:{...obj({lod:obj({medium:int(128,8000),low:int(128,2000)},['medium','low']),targetHeight:num(.2,2.4,1.5),locomotion:{...one(...locomotion),default:'static'},hoverHeight:num(0,.45,0),nameplateOffset:num(.05,.4,.18)}),default:{}},
    materials:{...map(material,16),minProperties:1},nodes:list(node,1,64),
    animations:{...list(animation,0,32),default:[]},
    states:{...obj(Object.fromEntries(states.map(k=>[k,{...list(key,0,32),uniqueItems:true}]))),default:{}}
  },['format','version','name','materials','nodes'])
}
