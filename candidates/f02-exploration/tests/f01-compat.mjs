// Optional check against a separately built F01 Gameplay directory, never changes F01.
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
import {scenicNpcs} from '../dist/npc.js';
if(!process.argv[2]) throw new Error('Usage: node tests/f01-compat.mjs /path/to/built/F01');
const f=await import(pathToFileURL(resolve(process.argv[2],'dist/dialogue.js')).href);
f.validateDialogues(scenicNpcs,[]);
for(const d of scenicNpcs){const s=f.startDialogue(scenicNpcs,d.id,'test.session').value;assert(f.dialogueView(scenicNpcs,s,()=>undefined).ok);const r=f.chooseDialogue(scenicNpcs,s,{sessionId:s.sessionId,revision:0,choiceId:'ask'},()=>undefined);assert.equal(r.value.action,null);assert.equal(r.value.session.nodeId,'tip');}
console.log('PASS F01 dialogue runtime interoperability (2 NPCs, no quest actions)');
