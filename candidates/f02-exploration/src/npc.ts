import {ensure,id,label,unique,object,exact,integer,ok,err,type Result} from './common.js';
/** Structurally compatible with F01 Dialogue; no quest conditions or actions. */
export type Choice=Readonly<{id:string;text:string;next:string|null;conditions:readonly never[]}>;
export type Node=Readonly<{id:string;speaker:string;text:string;choices:readonly Choice[]}>;
export type Npc=Readonly<{id:string;start:string;nodes:readonly Node[]}>;
export type Conversation=Readonly<{schema:1;dialogueId:string;sessionId:string;nodeId:string|null;revision:number}>;
export type TalkError='UNKNOWN_NPC'|'INVALID_SESSION'|'ENDED'|'STALE_CHOICE'|'UNKNOWN_CHOICE'|'REVISION_LIMIT';
export function validateNpcs(defs:readonly Npc[]):void{
 ensure(unique(defs.map(d=>d.id)),'duplicate NPC');
 for(const d of defs){ensure(id(d.id)&&id(d.start)&&unique(d.nodes.map(n=>n.id))&&d.nodes.some(n=>n.id===d.start),'invalid NPC');
  for(const n of d.nodes){ensure(id(n.id)&&label(n.speaker)&&label(n.text)&&n.choices.length>0&&unique(n.choices.map(c=>c.id)),'invalid node');for(const c of n.choices)ensure(id(c.id)&&label(c.text)&&c.conditions.length===0&&(c.next===null||d.nodes.some(x=>x.id===c.next)),'invalid choice');}
  const seen=new Set<string>(), queue=[d.start];while(queue.length){const k=queue.pop()!;if(seen.has(k))continue;seen.add(k);for(const c of d.nodes.find(n=>n.id===k)!.choices)if(c.next!==null)queue.push(c.next);}
  ensure(seen.size===d.nodes.length,'unreachable node');
 }
}
export function startTalk(defs:readonly Npc[],npcId:string,sessionId:string):Result<Conversation,TalkError>{validateNpcs(defs);const d=defs.find(x=>x.id===npcId);if(!d)return err('UNKNOWN_NPC');if(!id(sessionId))return err('INVALID_SESSION');return ok({schema:1,dialogueId:d.id,sessionId,nodeId:d.start,revision:0});}
export function decodeTalk(v:unknown,defs:readonly Npc[]):Conversation{validateNpcs(defs);ensure(object(v)&&exact(v,['schema','dialogueId','sessionId','nodeId','revision'])&&v.schema===1&&id(v.dialogueId)&&id(v.sessionId)&&integer(v.revision),'invalid conversation');const d=defs.find(x=>x.id===v.dialogueId);ensure(d&&(v.nodeId===null||d.nodes.some(n=>n.id===v.nodeId))&&(v.revision!==0||v.nodeId===d.start),'invalid node');return {schema:1,dialogueId:v.dialogueId,sessionId:v.sessionId,nodeId:v.nodeId as string|null,revision:v.revision};}
export function talkView(defs:readonly Npc[],s:Conversation):Result<Node,TalkError>{try{s=decodeTalk(s,defs);}catch{return err('INVALID_SESSION');}if(s.nodeId===null)return err('ENDED');return ok(defs.find(d=>d.id===s.dialogueId)!.nodes.find(n=>n.id===s.nodeId)!);}
export function chooseTalk(defs:readonly Npc[],s:Conversation,request:Readonly<{sessionId:string;revision:number;choiceId:string}>):Result<Conversation,TalkError>{const view=talkView(defs,s);if(!view.ok)return view;if(request.sessionId!==s.sessionId||request.revision!==s.revision)return err('STALE_CHOICE');const c=view.value.choices.find(x=>x.id===request.choiceId);if(!c)return err('UNKNOWN_CHOICE');if(s.revision===Number.MAX_SAFE_INTEGER)return err('REVISION_LIMIT');return ok({...s,nodeId:c.next,revision:s.revision+1});}
const choice=(id:string,text:string,next:string|null):Choice=>({id,text,next,conditions:[]});
export const scenicNpcs:readonly Npc[]=[
 {id:'f02.npc.luoyin',start:'hello',nodes:[{id:'hello',speaker:'洛音',text:'云散的时候，驿站二楼的窗边很适合看山。',choices:[choice('ask','什么时候最好？','tip'),choice('bye','我去看看。',null)]},{id:'tip',speaker:'洛音',text:'黄昏吧。若是下雨，听雨也很好。',choices:[choice('bye','谢谢。',null)]}]},
 {id:'f02.npc.hezhou',start:'hello',nodes:[{id:'hello',speaker:'鹤舟',text:'我沿着风来的方向散步。你也是吗？',choices:[choice('ask','附近有什么风景？','tip'),choice('bye','慢慢走吧。',null)]},{id:'tip',speaker:'鹤舟',text:'找一处开阔的高地，等云影从脚下经过。',choices:[choice('bye','好。',null)]}]}
];
