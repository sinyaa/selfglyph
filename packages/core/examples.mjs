export const Pepper={
  "format": "synthform",
  "version": "1.0.0",
  "name": "Pepper",
  "description": "A crystalline mind with two orbits of curiosity.",
  "seed": 42,
  "presentation": {
    "targetHeight": 1.5,
    "locomotion": "hover",
    "hoverHeight": 0.22,
    "nameplateOffset": 0.18
  },
  "materials": {
    "crystal": {
      "color": "#A78BFA",
      "metalness": 0.35,
      "roughness": 0.2,
      "emissive": "#6644CC",
      "emissiveIntensity": 0.45
    },
    "gold": {
      "color": "#E8C477",
      "metalness": 0.85,
      "roughness": 0.26
    }
  },
  "nodes": [
    {
      "id": "assembly",
      "kind": "group"
    },
    {
      "id": "core",
      "parent": "assembly",
      "kind": "mesh",
      "geometry": {
        "type": "icosahedron",
        "radius": 0.45,
        "detail": 1
      },
      "material": "crystal",
      "transform": {
        "position": [
          0,
          0,
          0
        ]
      }
    },
    {
      "id": "orbit-a",
      "parent": "assembly",
      "kind": "mesh",
      "geometry": {
        "type": "torus",
        "radius": 0.7,
        "tube": 0.025,
        "radialSegments": 8,
        "tubularSegments": 48
      },
      "material": "gold",
      "transform": {
        "rotation": [
          0.5,
          0,
          0.25
        ]
      }
    },
    {
      "id": "orbit-b",
      "parent": "assembly",
      "kind": "mesh",
      "geometry": {
        "type": "torus",
        "radius": 0.78,
        "tube": 0.018,
        "radialSegments": 8,
        "tubularSegments": 48
      },
      "material": "gold",
      "transform": {
        "rotation": [
          1.2,
          0.8,
          0
        ]
      }
    }
  ],
  "animations": [
    {
      "id": "orbit-spin",
      "node": "orbit-a",
      "type": "spin",
      "axis": [
        0,
        1,
        0
      ],
      "speed": 0.4
    },
    {
      "id": "counter-spin",
      "node": "orbit-b",
      "type": "spin",
      "axis": [
        1,
        0,
        0
      ],
      "speed": -0.25
    },
    {
      "id": "breathe",
      "node": "core",
      "type": "pulse",
      "amplitude": 0.025,
      "frequency": 0.35
    },
    {
      "id": "speak-glow",
      "node": "core",
      "type": "glow",
      "amplitude": 0.6,
      "frequency": 2
    },
    {
      "id": "think-spin",
      "node": "assembly",
      "type": "spin",
      "axis": [
        0,
        1,
        0
      ],
      "speed": 0.7
    },
    {
      "id": "greet",
      "node": "core",
      "type": "pulse",
      "amplitude": 0.18,
      "frequency": 1.5
    }
  ],
  "states": {
    "idle": [
      "orbit-spin",
      "counter-spin",
      "breathe"
    ],
    "speaking": [
      "speak-glow"
    ],
    "thinking": [
      "think-spin"
    ],
    "greeting": [
      "greet"
    ]
  }
}
const metal=(color,metalness=.68)=>({color,metalness,roughness:.32})
const shine=color=>({color,emissive:color,emissiveIntensity:.48,roughness:.27})
const gold=metal('#E9B968'),ink=metal('#18273D',.42),jade=shine('#63F7D5'),paper=metal('#FFF2CF',.05)
const box=(width,height,depth)=>({type:'box',width,height,depth})
const orb=radius=>({type:'icosahedron',radius,detail:1})
const ring=(radius,tube=.022)=>({type:'torus',radius,tube,radialSegments:6,tubularSegments:28})
const tube=(points,radius)=>({type:'tube',points,radius,radialSegments:5,tubularSegments:14})
const mesh=(id,geometry,material,position=[0,0,0],rotation=[0,0,0],parent)=>({id,kind:'mesh',geometry,material,transform:{position,rotation},...(parent?{parent}:{})})
const group=(id,position=[0,0,0],rotation=[0,0,0])=>({id,kind:'group',transform:{position,rotation}})
const x=[1,0,0],y=[0,1,0],z=[0,0,1]
function form(name,description,locomotion,materials,nodes,motions){
  const animations=[],states={}
  for(const [state,node,type,amount,frequency,axis] of motions){
    const id=state+'-'+node
    animations.push({id,node,type,...(type==='spin'?{speed:amount}:{amplitude:amount,frequency}),...(axis?{axis}:{})})
    ;(states[state]??=[]).push(id)
  }
  return {format:'selfglyph',version:'1.0.0',name,description,presentation:{locomotion,hoverHeight:locomotion==='walk'?0:.14},materials,nodes,animations,states}
}
export const Quill=form('Quill','A traveling ledger. The binding keeps time while the pages answer.','glide',
  {gold,ink,paper,jade,leaf:metal('#D5BA83',.18)},[
    mesh('binding',{type:'capsule',length:1.02,radius:.056},'gold'),
    ...[-1,1].flatMap((s,i)=>{
      const side='leaf'+i,make=(id,g,m,p)=>mesh(id+i,g,m,p,[0,0,0],side)
      return [group(side,[0,0,0],[0,-s*.43,s*.04]),
        make('cover',box(.78,1.06,.08),'ink',[s*.4,0,-.074]),
        make('block',box(.72,.98,.086),'leaf',[s*.385,0,-.012]),
        make('page',box(.70,.97,.025),'paper',[s*.38,0,.05]),
        make('rule',box(.028,.83,.01),'gold',[s*.665,0,.07]),
        ...[.22,.10,-.02,-.14,-.26].map((h,k)=>make('line'+k,box(k===4?.22:.4,.022,.009),'ink',[s*.355,h,.07])),
        make('star',{type:'octahedron',radius:.062},'gold',[s*.35,.35,.075])]
    }),
    mesh('seal',{type:'octahedron',radius:.116},'jade',[0,-.66,0]),
    mesh('halo',ring(.17,.014),'gold',[0,-.66,0])
  ],[['idle','seal','spin',.83,0,y],['speaking','leaf0','sway',.28,1.1,y],['speaking','leaf1','sway',.16,1.4,y],['thinking','halo','spin',1,0,x],['greeting','seal','pulse',.22,1.3]])
export const Moss=form('Moss','A walking orchard carrying a small constellation of fruit.','walk',
  {bark:metal('#A75938',.14),a:metal('#259A73',.17),b:metal('#91C952',.19),sun:shine('#FFF395')},[
    mesh('trunk',tube([[0,-.4,0],[-.14,.04,0],[.09,.47,0],[0,.96,0]],.105),'bark'),
    ...[-1,1].flatMap((s,i)=>[mesh('foot'+i,{type:'capsule',length:.21,radius:.122},'bark',[s*.145,-.55,0],[0,0,s*.52]),
      mesh('root'+i,orb(.155),'a',[s*.24,-.71,.04])]),
    ...Array.from({length:5},(_,i)=>{
      const h=.55+(i%2)*.38+(i===2?.5:0),u=(i-2)*.318,v=(i%2-.5)*.31
      return [mesh('branch'+i,tube([[0,.19,0],[u*.78,h*.58,v],[u,h,v]],.044),'bark'),
        mesh('bud'+i,orb(.23+(i%2)*.04),i%2?'a':'b',[u,h,v]),
        mesh('fruit'+i,orb(.082),'sun',[u,h-.14,v+.18])]
    }).flat()
  ],[['idle','bud2','pulse',.1,.38],['speaking','fruit2','glow',.76,1.5],['speaking','fruit0','pulse',.18,1.2],['moving','foot0','sway',.5,1.8,x],['moving','foot1','sway',.4,1.6,x],['greeting','bud3','bob',.14,1,y]])
export const Prism=form('Prism','A suspended flock of hand-cut mineral sails.','hover',
  {ice:shine('#8ADFFF'),iris:metal('#AA62F5'),rose:metal('#FF698C',.36),gold},[
    group('flock'),...Array.from({length:12},(_,i)=>{
      const a=i*2.4,w=.08+.03*(i%3),h=.35+.13*(i%4)
      return mesh('shard'+i,{type:'mesh',positions:[0,h,0,-w,-.14,0,w,-.08,0,0,.04,.21,0,0,-.09],
        indices:[0,1,3,0,3,2,1,2,3,0,4,1,0,2,4,2,1,4]},['ice','iris','rose','gold'][i%4],
        [Math.cos(a)*.52,(i%3)*.32,Math.sin(a)*.44],[.4*Math.sin(a),a%6.28,-.7*Math.cos(a)],'flock')
    })
  ],[['idle','flock','spin',.22,0,y],['speaking','flock','pulse',.13,1.5],['thinking','flock','sway',.38,.48,z],['greeting','shard1','bob',.21,1,y]])
export const Meridian=form('Meridian','A brass navigational instrument guided by an internal tide.','roll',
  {gold,ink,jade,steel:metal('#91ADCD')},[
    mesh('wheel',ring(.78,.052),'gold'),mesh('rim',ring(.65),'steel'),
    mesh('gimbal',ring(.54,.04),'gold',[0,0,0],[0,.77,.24]),
    mesh('inner',ring(.42,.042),'jade',[0,0,0],[.77,.21,0]),
    mesh('hub',{type:'cylinder',radiusTop:.2,radiusBottom:.26,height:.28},'ink',[0,0,0],[1.571,0,0]),
    mesh('lens',orb(.155),'jade',[0,0,.15]),
    ...Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6
      return mesh('dial'+i,box(.048,i%3?.14:.26,.11),i%3?'gold':'steel',[.715*Math.sin(a),.715*Math.cos(a),0],[0,0,-a])
    })],[['idle','gimbal','spin',.46,0,y],['speaking','inner','spin',2,0,x],['thinking','wheel','spin',1.1,0,z],['greeting','lens','pulse',.2,1]])
export const Rill=form('Rill','A folded stroke of tidal ink tipped with a drop of sunlight.','glide',
  {jade,gold,blue:metal('#3496D9',.35)},[
    group('ribbon'),...[-1,0,1].map((s,i)=>mesh('strand'+i,{type:'tube',radius:s?.025:.083,tubularSegments:35,radialSegments:7,
      points:[[-.45,-.75,.2],[.53,-.54,-.1],[.13,-.09,-.26],[-.52,.27,.13],[-.3,.75,.23],[.39,.85,-.14],[.19,.48,0]].map(([x,y,z])=>[x+.115*s,y+.08*s,z])},['gold','blue','jade'][i],[0,0,0],[0,0,0],'ribbon')),
    mesh('drop',orb(.14),'gold',[.19,.45,.08]),mesh('tail',{type:'extrude',points:[[-.2,-.04],[.23,.155],[.08,-.06],[-.11,-.2]],depth:.05},'jade',[-.45,-.74,.22])
  ],[['idle','drop','bob',.053,.4,y],['speaking','ribbon','sway',.21,.72,z],['thinking','ribbon','oscillate',.09,.42,x],['greeting','drop','pulse',.24,1.5]])
Rill.animations.find(a=>a.type==='oscillate').property='translation'
export const examples={Pepper,Quill,Moss,Prism,Meridian,Rill}
