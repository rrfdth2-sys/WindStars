// Prepare a separate ON harness from the pinned M03 native host. Never rewrite it.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
const from='source/tests/m03-jade-link-host.local.mjs',to='source/tests/m03-vault-host-on.mjs';
const src=read(from,'utf8');
assert.equal(createHash('sha256').update(src).digest('hex'),'d3513f6c01785f1fe9e509c7614151c78afd8794c629b9e5afb1dade2de7702b');
const copy=src.replace('const env={PROD:true,DEV:false,',"const env={PROD:true,DEV:false,VITE_WS_PRIVATE_M03_VAULT_VEIN:'1',")
 .replace('const entry=[',`const entry=[
  'export {mountM02Earthwork} from "./src/cartography/m02-earthwork-mount";',
  'export {mountVaultVein,vaultVeinName} from "./src/cartography/m03-vault-vein.local";',`);
assert(copy.includes('mountVaultVein')&&copy.includes('VITE_WS_PRIVATE_M03_VAULT_VEIN'));
if(existsSync(to))assert.equal(read(to,'utf8'),copy);else write(to,copy,{flag:'wx'});
