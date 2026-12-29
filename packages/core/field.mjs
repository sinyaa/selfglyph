// Surface nets. One vertex per sign-changing cell, one quad per crossed edge.
// This pure sampler is shared by the offline budget check and the renderer.
const axes=[0,1,2]
const edges=[]
for(let corner=0;corner<8;corner++)for(const axis of axes)
  if(!(corner&(1<<axis)))edges.push([corner,corner|(1<<axis)])

export function metasurface({balls,blend=.4,resolution:n=16}){
  if(!Number.isInteger(n)||n<6||n>24||!balls.length||balls.length>12)throw Error('Invalid sample grid.')
  const smooth=blend*Math.min(...balls.map(b=>b.radius))
  const lo=axes.map(i=>Math.min(...balls.map(b=>b.center[i]-b.radius))-smooth)
  const hi=axes.map(i=>Math.max(...balls.map(b=>b.center[i]+b.radius))+smooth)
  const step=axes.map(i=>(hi[i]-lo[i])/(n-2))
  const stride=[1,n+1,(n+1)**2],len=(n+1)**3
  const field=new Float64Array(len),ids=new Int32Array(len).fill(-1)
  const offsets=Array.from({length:8},(_,i)=>stride.reduce((s,d,k)=>s+(i>>k&1)*d,0))
  const point=(k,i)=>lo[k]+(i-1)*step[k]
  let i=0
  for(let z=0;z<=n;z++)for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
    const px=point(0,x),py=point(1,y),pz=point(2,z)
    let f=Infinity
    for(const {center:c,radius} of balls){
      const d=Math.sqrt((px-c[0])**2+(py-c[1])**2+(pz-c[2])**2)-radius
      const t=smooth?Math.max(0,1-Math.abs(f-d)/smooth):0
      f=Math.min(f,d)-smooth*t*t*.25
    }
    field[i++]=f
  }
  const positions=[],indices=[]
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=x+y*stride[1]+z*stride[2]
    let mask=0
    for(let j=0;j<8;j++)if(field[k+offsets[j]]<0)mask|=1<<j
    if(mask===0||mask===255)continue
    const v=[0,0,0]
    let crossings=0
    for(const [a,b] of edges){
      if(!((mask>>a^mask>>b)&1))continue
      const u=field[k+offsets[a]],t=u/(u-field[k+offsets[b]])
      for(const axis of axes)v[axis]+=(a>>axis&1)*(1-t)+(b>>axis&1)*t
      crossings++
    }
    const id=ids[k]=positions.length/3
    positions.push(point(0,x+v[0]/crossings),point(1,y+v[1]/crossings),point(2,z+v[2]/crossings))
    for(const axis of axes){
      if(!((mask^(mask>>(1<<axis)))&1))continue
      const u=stride[(axis+1)%3],w=stride[(axis+2)%3]
      const a=ids[k-u],b=ids[k-u-w],c=ids[k-w]
      if(a<0||b<0||c<0)continue
      if(mask&1)indices.push(id,a,b,id,b,c)
      else indices.push(id,c,b,id,b,a)
    }
  }
  return {positions,indices}
}
