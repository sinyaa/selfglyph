import type {State} from '@sinyaa/selfglyph-core'
import type {AvatarInstance,Quality} from '@sinyaa/selfglyph-three'
export function mountViewer(canvas:HTMLCanvasElement,options?:{quality?:Quality;reducedMotion?:boolean;onFrame?:(instance:AvatarInstance,delta:number)=>void;background?:number|null}):{
 load(input:unknown):Promise<AvatarInstance|undefined>
 pause(value?:boolean):void
 setQuality(value:Quality):void
 setState(value:State):void
 turn(dx:number,dy?:number):void
 capture(size?:number):string
 dispose():void
}
