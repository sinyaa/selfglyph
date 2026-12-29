import type {Group} from 'three'
import type {State,Profile,Definition,Vec} from '@sinyaa/selfglyph-core'
export type Quality='high'|'medium'|'low'
export interface Options{profile?:Profile;quality?:Quality;reducedMotion?:boolean}
export interface AvatarInstance {
 object3D:Group
 setState(state:State,options?:{duration?:number;intensity?:number}):void
 setMotion(motion:{moving:boolean;speed:number;direction?:Vec}):void
 update(deltaSeconds:number):void
 setQuality(quality:Quality):void
 getBounds():{width:number;depth:number;height:number;bottom:number;top:number;nameplate:number}
 getDiagnostics():{triangles:number;vertices:number;drawCalls:number;activeChannels:number;hash:string|null;fallback:boolean;quality:Quality}
 dispose():void
}
export function createAvatar(input:unknown,options?:Options):Promise<AvatarInstance>
export function safeAvatar(input:unknown,options?:Options):Promise<AvatarInstance>
export function compileAvatar(input:unknown,options?:Options):AvatarInstance
export function neutral(color?:string):Definition
export function cacheStats():{entries:number;references:number}
export function clearCache(max?:number):void
