import {mountViewer} from '@sinyaa/selfglyph-viewer'
import {states,validateAvatar} from '@sinyaa/selfglyph-core'
import {examples} from '/packages/core/examples.mjs'
const $=s=>document.querySelector(s),editor=$('textarea'),output=$('output')
let chosen='Pepper',state='idle',valid,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=-1000
const viewer=mountViewer($('canvas'),{background:null,onFrame(a){
  const t=performance.now()
  if(t-last<200&&!paused)return
  last=t
  const d=a.getDiagnostics(),b=a.getBounds()
  $('#info').textContent=d.triangles+' TRI · '+d.drawCalls+' DRAWS · '+b.height.toFixed(2)+' M · '+d.activeChannels+' ACTIVE'
}})
function message(text,bad=false){output.textContent=text;output.classList.toggle('bad',bad)}
function buttons(selector,items,action){
  for(const name of items){
    const b=document.createElement('button')
    b.textContent=name;b.onclick=()=>action(name);$(selector).append(b)
  }
}
function highlight(selector,item){for(const b of $(selector).children)b.setAttribute('aria-pressed',b.textContent===item)}
function play(s){state=s;highlight('#modes',s);last=-1000;viewer.setState(s)}
async function apply(){
  const result=validateAvatar(editor.value)
  if(!result.ok){message(result.errors.map(e=>(e.path||'/')+' · '+e.message).join('\n'),true);return}
  try{
    const a=await viewer.load(result.normalized)
    if(!a)return
    valid=result.normalized
    $('h1').textContent=valid.name;$('p').textContent=valid.description||''
    play(state)
    message(a.getDiagnostics().fallback?'Budget exceeded at this quality. Showing a neutral form.':'✓ Valid · '+valid.nodes.length+' nodes · '+Object.keys(valid.materials).length+' materials · '+valid.animations.length+' channels')
  }catch{message('Unable to compile this form.',true)}
}
function load(name){chosen=name;highlight('#examples',name);editor.value=JSON.stringify(examples[name],null,2);state='idle';apply()}
buttons('#examples',Object.keys(examples),load)
buttons('#modes',states,play)
buttons('#modes',[paused?'Play':'Pause'],()=>{paused=!paused;viewer.pause(paused);$('#modes').lastChild.textContent=paused?'Play':'Pause'})
$('#reset').onclick=()=>load(chosen)
$('#apply').onclick=apply
editor.oninput=()=>message('Unapplied changes · Validate before exporting.')
$('select').onchange=e=>{viewer.setQuality(e.target.value);apply()}
const json=()=>JSON.stringify(valid,null,2)
$('#copy').onclick=async()=>{await navigator.clipboard.writeText(json());message('Copied normalized JSON.')}
$('#save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([json()],{type:'application/json'}))
  a.download='selfglyph.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
load(chosen)
