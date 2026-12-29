const metal=(color,metalness=.68)=>({color,metalness,roughness:.32})
const shine=color=>({color,emissive:color,emissiveIntensity:.48,roughness:.27})
const gold=metal('#E9B968'),ink=metal('#18273D',.42),jade=shine('#63F7D5'),paper=metal('#FFF2CF',.05)
const box=(width,height,depth)=>({type:'box',width,height,depth})
const orb=(radius,widthSegments=12,heightSegments=8)=>({type:'sphere',radius,widthSegments,heightSegments})
const ring=(radius,tube=.022)=>({type:'torus',radius,tube,radialSegments:6,tubularSegments:28})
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
  return {format:'selfglyph',version:'1.1.0',name,description,presentation:{locomotion,hoverHeight:locomotion==='walk'?0:.14},materials,nodes,animations,states}
}
const sweep=(path,width,twist=0,r=10,n=22,profile='ellipse')=>({type:'sweep',profile,path,width,twist,radialSegments:r,tubularSegments:n})
export const Pepper=form('Pepper','A pearl wrapped in violet silk. Two satellites mark the rhythm of a conversation.','hover',
  {crystal:{color:'#F8EEFF',emissive:'#C799FF',emissiveIntensity:.45,roughness:.24,metalness:.18},
   silk:metal('#955BEB',.35),dusk:metal('#5532A3',.32),gold:{...gold,emissive:'#F39835',emissiveIntensity:.25},pearl:shine('#FEEBFF')},[
    group('assembly'),
    mesh('core',orb(.278,24,16),'crystal',[0,0,0],[0,0,0],'assembly'),
    ...[-1,1].flatMap((s,i)=>{
      const arc=Array.from({length:9},(_,k)=>{
        const a=k*.604-.86
        return [s*.49*Math.sin(a),.72-k*.18,s*.46*Math.cos(a)]
      })
      const parent='orbit'+i
      return [
        mesh('veil'+i,sweep(arc,[.008,.068,.13,.146,.121,.105,.093,.058,.005],s*148,10,48,'ribbon'),i?'silk':'dusk',[0,0,0],[0,0,0],'assembly'),
        {...group(parent,[0,0,0],[.26,s*.75,s*.43]),parent:'assembly'},
        mesh('ring'+i,{...ring(.79-i*.09,.009),tubularSegments:56},'gold',[0,0,0],[0,0,0],parent),
        mesh('star'+i,orb(.048+i*.014,12,8),i?'gold':'pearl',[s*(.79-i*.09),0,0],[0,0,0],parent)
      ]
    })
  ],[['idle','assembly','spin',.27,0,y],['idle','orbit0','spin',.55,0,z],['idle','orbit1','spin',-.35,0,z],
    ['idle','core','pulse',.04,.35],['speaking','core','glow',.6,2],['thinking','assembly','spin',.7,0,y],['greeting','core','pulse',.18,1.25]])
export const Quill=form('Quill','A traveling ledger. The binding keeps time while the pages answer.','glide',
  {gold,ink,paper,jade,leaf:metal('#D5BA83',.18)},[
    mesh('binding',{type:'capsule',length:1.02,radius:.056},'gold'),
    ...[-1,1].flatMap((s,i)=>{
      const side='leaf'+i,make=(id,g,m,p)=>mesh(id+i,g,m,p,[0,0,0],side)
      return [group(side,[0,0,0],[0,-s*.43,s*.04]),
        make('cover',{...box(.78,1.06,.08),bevel:{radius:.024,segments:2}},'ink',[s*.4,0,-.074]),
        make('block',box(.72,.98,.086),'leaf',[s*.385,0,-.012]),
        make('page',box(.70,.97,.025),'paper',[s*.38,0,.05]),
        make('rule',box(.028,.83,.01),'gold',[s*.665,0,.07]),
        ...[.22,.10,-.02,-.14,-.26].map((h,k)=>make('line'+k,box(k===4?.22:.4,.022,.009),'ink',[s*.355,h,.07])),
        make('star',{type:'octahedron',radius:.062},'gold',[s*.35,.35,.075])]
    }),
    mesh('seal',{type:'octahedron',radius:.116},'jade',[0,-.66,0]),
    mesh('halo',ring(.17,.014),'gold',[0,-.66,0])
  ],[['idle','seal','spin',.83,0,y],['speaking','leaf0','sway',.28,1.1,y],['speaking','leaf1','sway',.16,1.4,y],['thinking','halo','spin',1,0,x],['greeting','seal','pulse',.22,1.3]])
export const Moss=form('Moss','An orchard in miniature. The branches turn towards a voice and hold the last light in their fruit.','walk',
  {bark:{color:'#985437',metalness:.09,roughness:.74},dark:{color:'#167D5C',roughness:.44},lime:{color:'#95D84A',roughness:.53},
   leaf:{color:'#35BD85',roughness:.48},sun:shine('#FFBD44')},[
    mesh('trunk',sweep([[0,-.62,0],[-.09,-.27,0],[.046,.13,.02],[.201,.55,-.01],[.09,.92,0]],[.145,.097,.071,.046,.012],0,12,24),'bark'),
    ...[-1,1].map((s,i)=>mesh('root'+i,sweep([[0,-.47,0],[s*.12,-.69,.03],[s*.34,-.79,.08],[s*.45,-.7,.06]],[.115,.091,.041,.003],0,8,12),'bark')),
    ...[[-.065,-.18,-.56,-.035,.105],[.012,.079,.525,.218,.02],[.08,.19,-.42,.48,-.047],[.193,.46,.466,.675,-.06],[.154,.76,.069,.922,.036]].flatMap(([x,y,u,v,z],i)=>{
      const s=Math.sign(u)
      return [
        mesh('bough'+i,sweep([[x,y,0],[u*.82,v-.103,z*.7],[u,v,z]],[.049,.033,.012],0,8,9),'bark'),
        group('crown'+i,[u,v,z]),
        ...[-1,1].map((k,j)=>mesh('leaf'+i+j,
          {...sweep([[0,0,0],[s*(.085+.113*k),.146-.075*k,.048],[s*(.183+.186*k),.276-.149*k,.016]],
          [.005,.109,.002],(i%2?1:-1)*36,8,10),thickness:[.003,.039,.002]},
          ['leaf','lime','dark'][(j+i)%3],[0,0,0],[.2*s,0,s*(.35-i*.044)],'crown'+i)),
        mesh('fruit'+i,orb(.069+i%2*.02,10,7),'sun',[0,-.056,.085],[0,0,0],'crown'+i)
      ]
    })
  ],[['idle','crown1','sway',.085,.46,z],['idle','crown4','sway',.13,.35,z],['speaking','fruit2','glow',.76,1.5],
    ['speaking','fruit0','pulse',.18,1.2],['moving','root0','sway',.45,1.8,x],['moving','root1','sway',.4,1.6,x],['greeting','crown3','sway',.38,.9,z]])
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
const current=[[-.49,-.83,.19],[.16,-.64,.22],[.51,-.39,-.09],[.21,-.139,-.16],[-.37,.071,.02],[-.44,.44,.215],[-.065,.78,.04],[.42,.735,-.115],[.285,.356,.074]]
export const Rill=form('Rill','A river caught in midair. A blue current splits around three rising droplets.','glide',
  {jade,gold,blue:{color:'#2671C3',metalness:.49,roughness:.28},sea:shine('#57E6EC')},[
    group('ribbon'),
    mesh('stream',sweep(current,[.004,.113,.077,.157,.184,.094,.13,.051,.002],168,12,64,'ribbon'),'blue',[0,0,0],[0,0,0],'ribbon'),
    ...[-1,1].map((s,i)=>mesh('strand'+i,sweep(current.map(([x,y,z],k)=>[x+s*.104*Math.sin(k*1.1),y+s*.097,z+.079*s]),
      [.001,.023,.051,.025,.017,.05,.035,.012,.001],s*140,8,56),i?'jade':'gold',[0,0,0],[0,0,0],'ribbon')),
    mesh('drop',orb(.113,18,12),'gold',[.246,.235,.096]),mesh('foam',orb(.061),'sea',[.105,.124,.041]),
    mesh('mist',orb(.034),'gold',[.009,.058,.047])
  ],[['idle','drop','bob',.048,.4,y],['idle','foam','bob',.036,.47,y],['speaking','ribbon','sway',.21,.72,z],
    ['thinking','ribbon','oscillate',.09,.42,x],['greeting','drop','pulse',.24,1.5]])
Rill.animations.find(a=>a.type==='oscillate').property='translation'
const bell={type:'metaball',resolution:20,blend:.62,balls:[
  {center:[0,.15,0],radius:.395},
  ...Array.from({length:6},(_,i)=>({center:[.29*Math.cos(i*Math.PI/3),0,.29*Math.sin(i*Math.PI/3)],radius:.224}))
]}
export const Aurelia=form('Aurelia','A bell of bioluminescent jelly. Its mantle ripples with each reply.','glide',
  {jelly:{color:'#58C1FE',emissive:'#305BFD',emissiveIntensity:.24,opacity:.54,metalness:.31,roughness:.18},
    pearl:shine('#FBD2FF'),sea:shine('#56FFE3'),violet:metal('#A161F3',.27)},[
    mesh('bell',bell,'jelly',[0,.36,0]),
    mesh('heart',{type:'subdivision',iterations:3,positions:[.47,0,0,0,0,.47,-.47,0,0,0,0,-.47,0,.56,0,0,-.48,0],
      indices:[0,4,1,1,4,2,2,4,3,3,4,0,1,5,0,2,5,1,3,5,2,0,5,3]},'pearl',[0,.433,0]),
    ...Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4,u=Math.cos(a),v=Math.sin(a)
      return mesh('frill'+i,sweep([[u*.294,.42,v*.294],[u*.405,.081,v*.39],[u*.229,-.29,v*.194],
        [u*.325,-.6,v*.325],[u*.234+.058,-.83+.176*v,v*.183]],[.039,.066,.031,.026,.002],116,8,22,i%2?'ellipse':'ribbon'),i%2?'violet':'sea')
    }),
    ...Array.from({length:10},(_,i)=>mesh('spark'+i,orb(.018+i%3*.008,8,5),'pearl',[.515*Math.cos(i*2.4),.39+.063*Math.sin(i*3.6),.515*Math.sin(i*2.4)]))
  ],[['idle','heart','pulse',.12,.5],['speaking','heart','glow',.73,1.3],['greeting','bell','pulse',.067,1.2],
    ...Array.from({length:8},(_,i)=>['idle','frill'+i,'sway',.095,.38+i*.023,z]),
    ...Array.from({length:10},(_,i)=>['thinking','spark'+i,'bob',.18,.51+i*.055,y])])
Aurelia.animations.push({id:'ripple',type:'deform',node:'bell',axis:y,amplitude:.038,wavelength:.61,frequency:.55})
Aurelia.states.idle.push('ripple')
export const examples={Pepper,Quill,Moss,Prism,Meridian,Rill,Aurelia}
