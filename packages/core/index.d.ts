export type Vec=[number,number,number]
export type State='idle'|'moving'|'thinking'|'speaking'|'listening'|'greeting'|'resting'|'celebrating'
export type Motion='hover'|'walk'|'glide'|'roll'|'static'
export type Bevel={radius:number;segments?:number}
export type Geometry=
 | {type:'sweep';profile?:'ellipse'|'ribbon'|'circle';path:Vec[];width:number[];thickness?:number[];twist?:number;smoothness?:'low'|'medium'|'high';radialSegments?:number;tubularSegments?:number}
 | {type:'metaball';balls:{center:Vec;radius:number}[];blend?:number;resolution?:number}
 | {type:'subdivision';positions:number[];indices:number[];iterations?:number}
 | {type:'box';width:number;height:number;depth:number;bevel?:Bevel}
 | {type:'sphere';radius:number;widthSegments?:number;heightSegments?:number}
 | {type:'cylinder';radiusTop:number;radiusBottom:number;height:number;radialSegments?:number}
 | {type:'cone';radius:number;height:number;radialSegments?:number}
 | {type:'capsule';radius:number;length:number;radialSegments?:number;capSegments?:number}
 | {type:'torus';radius:number;tube:number;radialSegments?:number;tubularSegments?:number}
 | {type:'icosahedron'|'octahedron';radius:number;detail?:number}
 | {type:'tube';points:Vec[];radius:number;closed?:boolean;tubularSegments?:number;radialSegments?:number}
 | {type:'extrude';points:[number,number][];depth:number;bevel?:Bevel}
 | {type:'mesh';positions:number[];indices:number[];normals?:number[];uvs?:number[]}
export type Material={color:string;emissive?:string;emissiveIntensity?:number;roughness?:number;metalness?:number;opacity?:number}
export type Node={id:string;parent?:string;transform?:{position?:Vec;rotation?:Vec;scale?:Vec}}&
 ({kind:'group'}|{kind:'mesh';geometry:Geometry;material:string})
export type Animation={id:string;node:string}&(
 {type:'spin';speed:number;axis:Vec}|
 ({amplitude:number;frequency:number;phase?:number}&({type:'deform';axis:Vec;wavelength:number}|{type:'pulse'|'glow'}|{type:'bob'|'sway';axis:Vec}|{type:'oscillate';axis:Vec;property:'translation'|'rotation'})))
export interface Definition {
  format:'synthform'|'selfglyph'; version:'1.0.0'|'1.1.0'; name:string;description?:string;seed?:number
  presentation?:{lod?:{medium:number;low:number};targetHeight?:number;locomotion?:Motion;hoverHeight?:number;nameplateOffset?:number}
  nodes:Node[];materials:Record<string,Material>;animations?:Animation[];states?:Partial<Record<State,string[]>>
}
export type Normalized=Definition&Required<Pick<Definition,'seed'|'animations'|'states'|'presentation'>>&{format:'selfglyph'}
export type Limits=Record<'bytes'|'nodes'|'depth'|'materials'|'channels'|'triangles'|'vertices'|'draws'|'transparent'|'width'|'height',number>
export type Profile='hotel'|Partial<Limits>
export interface Diagnostic {code:string;path:string;message:string;limit?:number;actual?:number}
export type Result={warnings:string[];formatVersion:string}&({ok:true;normalized:Normalized;usage:Pick<Limits,'vertices'|'triangles'|'draws'|'transparent'>}|{ok:false;errors:Diagnostic[]})
export const states:State[],channels:string[],geometryTypes:string[],locomotion:Motion[],version:'1.1.0',limits:Readonly<Limits>,schema:object
export const capabilities:{format:string;formatVersion:string;versions:string[];alsoAccepts:string[];geometryTypes:string[];channels:string[];states:State[];locomotion:Motion[];limits:Limits;qualities:Record<string,number>;export:string[]}
export function validateAvatar(input:unknown,options?:{profile?:Profile}):Result
export function budget(profile?:Profile):Limits
export function migrate(input:unknown):Normalized
export function canonical(input:unknown):string
export function contentHash(definition:unknown):Promise<string>
export function estimate(normalizedGeometry:Geometry,path?:string):[number,number]
export function sweepSegments(g:Extract<Geometry,{type:'sweep'}>):[number,number]
export function metasurface(g:Extract<Geometry,{type:'metaball'}>):{positions:number[];indices:number[]}
