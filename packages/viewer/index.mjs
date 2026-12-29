import * as T from 'three'
import {createAvatar} from '@sinyaa/selfglyph-three'

export function mountViewer(canvas,{quality='high',reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches,onFrame,background=0x111921}={}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
  const camera=new T.PerspectiveCamera(32,1,.01,60),scene=new T.Scene()
  if(background!==null)scene.background=new T.Color(background)
  const sun=new T.DirectionalLight(0xffefd9,3.2),rim=new T.DirectionalLight(0x92dfff,3.6)
  sun.position.set(2,4,4);rim.position.set(-3,2,-3)
  scene.add(sun,rim,new T.HemisphereLight(0xfff6eb,0xadbbd7,1.94))
  let avatar,angle=-.28,elevation=.14,zoom=1,drag,raf,last=0,dead=false,lost=false,paused=reducedMotion,serial=0,visible=true
  let target=.75,extent=2
  function fit(){
    const b=avatar.getBounds()
    target=(b.top+b.bottom)/2
    extent=Math.max(.5,Math.max(b.height,Math.hypot(b.width,b.depth)*.93))
  }
  function paint(t){
    if(dead||!avatar||lost)return
    const dt=last?Math.min(.12,(t-last)/1000):0
    last=t
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),d=Math.min(1.75,devicePixelRatio||1,1024/Math.max(w,h))
    if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){
      renderer.setSize(Math.floor(w*d),Math.floor(h*d),false)
    }
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const r=extent*2.09*zoom/Math.min(1,w/h)
    camera.position.set(Math.sin(angle)*r*Math.cos(elevation),target+r*Math.sin(elevation),Math.cos(angle)*r*Math.cos(elevation))
    camera.lookAt(0,target,0)
    avatar.update(paused?0:dt)
    renderer.render(scene,camera)
    onFrame?.(avatar,dt)
  }
  function request(){
    cancelAnimationFrame(raf);last=0
    if(!dead&&!lost&&visible&&!document.hidden&&avatar){
      paint(performance.now())
      if(!paused)raf=requestAnimationFrame(loop)
    }
  }
  function loop(t){paint(t);if(!dead&&!lost&&!paused&&visible&&!document.hidden)raf=requestAnimationFrame(loop)}
  const controller=new AbortController()
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:controller.signal})
  const turn=(dx,dy=0)=>{angle+=dx;elevation=T.MathUtils.clamp(elevation+dy,-1.3,1.3);request()}
  listen(canvas,'pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)})
  listen(canvas,'pointermove',e=>{if(drag){turn((drag[0]-e.clientX)/120,(e.clientY-drag[1])/120);drag=[e.clientX,e.clientY]}})
  listen(canvas,'lostpointercapture',()=>{drag=null})
  listen(canvas,'keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','+','-','Home'].includes(e.key))return
    e.preventDefault()
    if(e.key==='Home'){angle=-.28;elevation=.14;zoom=1}
    if(e.key==='+'||e.key==='-')zoom=T.MathUtils.clamp(zoom+(e.key==='-'?.1:-.1),.55,2)
    turn(e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0,e.key==='ArrowUp'?.14:e.key==='ArrowDown'?-.14:0)
  })
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true;request()})
  listen(canvas,'webglcontextrestored',()=>{lost=false;request()})
  listen(document,'visibilitychange',request)
  const observer=new IntersectionObserver(e=>{visible=e.at(-1).isIntersecting;request()})
  observer.observe(canvas)
  const resize=new ResizeObserver(request);resize.observe(canvas)
  canvas.tabIndex=0;canvas.style.touchAction='none'
  if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label','3D form. Drag or use arrow keys to orbit, plus or minus to zoom, Home to reset.')
  return {
    async load(doc){
      const n=++serial
      const next=await createAvatar(doc,{quality,reducedMotion})
      if(dead||n!==serial){next.dispose();return}
      avatar?.dispose();avatar=next;scene.add(next.object3D);fit();request();return avatar
    },
    pause(value=true){paused=value;request()},
    setQuality(value){quality=value;avatar?.setQuality(value);if(avatar)fit();request()},
    setState(s){avatar?.setMotion({moving:s==='moving',speed:1});avatar?.setState(s);request()},
    turn,
    capture(size=512){
      const c=document.createElement('canvas')
      c.width=c.height=Math.min(512,Math.max(1,Math.floor(size)))
      const ratio=Math.min(c.width/canvas.width,c.height/canvas.height)
      const w=canvas.width*ratio,h=canvas.height*ratio
      c.getContext('2d').drawImage(canvas,(c.width-w)/2,(c.height-h)/2,w,h)
      return c.toDataURL('image/png')
    },
    dispose(){if(dead)return;dead=true;cancelAnimationFrame(raf);controller.abort();observer.disconnect();resize.disconnect();avatar?.dispose();renderer.dispose();renderer.forceContextLoss()}
  }
}
