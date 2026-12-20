/** Exact local privacy cleanup for the inherited WindStars scenery bundle.
 * Applies only to the reviewed source. Does not re-encode image/mesh data or
 * change any texture identity, licensing metadata or geometry references.
 * Returns a new buffer; original and existing intake inventory remain immutable.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {crc32,inflateSync} from 'node:zlib';

const sha=b=>createHash('sha256').update(b).digest('hex');
const source='1ae7b576bf0bad72e76cbbf9d21495ce4d9c44ecb9ace35147c08908e61c63ed';
const embedded='8c80a9835d29cf7b1360ca46c2a96cedc0bfffee59f09db892f64db6825e3188';
const viewId=114;
const pngSignature='89504e470d0a1a0a';
const parse=bytes=>{
 assert.equal(bytes.subarray(0,8).toString('hex'),pngSignature);
 const parts=[];
 for(let p=8;p<bytes.length;){
  const n=bytes.readUInt32BE(p),end=p+12+n;
  assert(end<=bytes.length);
  assert.equal(crc32(bytes.subarray(p+4,end-4)),bytes.readUInt32BE(end-4));
  const kind=bytes.subarray(p+4,p+8).toString('ascii'),data=bytes.subarray(p+8,end-4);
  parts.push({kind,data,bytes:bytes.subarray(p,end)});
  p=end;
 }
 assert.equal(parts[0]?.kind,'IHDR');assert.equal(parts.at(-1)?.kind,'IEND');
 const idat=Buffer.concat(parts.filter(k=>k.kind==='IDAT').map(k=>k.data));
 const pixels=inflateSync(idat,{maxOutputLength:1024*1024+512});
 assert.equal(pixels.length,(512*4+1)*512);
 return {parts,idat,pixels};
};
const glb=bytes=>{
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);assert.equal(bytes.readUInt32LE(16),0x4e4f534a);
 const n=bytes.readUInt32LE(12),model=JSON.parse(bytes.subarray(20,20+n));
 assert.equal(bytes.readUInt32LE(24+n),0x004e4942);
 assert.equal(bytes.readUInt32LE(20+n),model.buffers[0].byteLength);
 assert.equal(28+n+model.buffers[0].byteLength,bytes.length);
 assert.equal(model.images[14].mimeType,'image/png');assert.equal(model.images[14].bufferView,viewId);
 assert.equal(model.images.filter(q=>q.bufferView===viewId).length,1);
 const views=model.bufferViews.map(({byteOffset=0,byteLength})=>bytes.subarray(28+n+byteOffset,28+n+byteOffset+byteLength));
 return {model,views,start:28+n+model.bufferViews[viewId].byteOffset};
};
const isFile=q=>q.kind==='tEXt'&&q.data.subarray(0,5).equals(Buffer.from('File\0'));
export function localPrivacyCopy(src){
 assert.equal(sha(src),source,'unknown scenery revision; quarantine rather than blind rewrite');
 const {model,views,start}=glb(src),png=views[viewId];
 assert.equal(sha(png),embedded);
 const old=parse(png),removed=old.parts.filter(isFile);
 assert(removed.length===1&&removed[0].bytes.length===106);
 const image=Buffer.concat([png.subarray(0,8),...old.parts.filter(q=>!isFile(q)).map(q=>q.bytes)]);
 const fresh=parse(image);
 assert(!fresh.parts.some(isFile)&&fresh.pixels.equals(old.pixels)&&old.idat.equals(fresh.idat));
 // Keep every existing bufferView offset including the four later geometry
 // ranges. Shrink exactly one JSON view length, zero its unreferenced gap.
 const tag=Buffer.from('"byteLength":'+png.length),pos=src.indexOf(tag);
 assert(pos>20&&pos+tag.length<start&&pos===src.lastIndexOf(tag));
 const replacement=Buffer.from('"byteLength":'+image.length);
 assert.equal(tag.length,replacement.length);
 const clean=Buffer.from(src);replacement.copy(clean,pos);image.copy(clean,start);
 clean.fill(0,start+image.length,start+png.length);
 const after=glb(clean);
 const expected=structuredClone(model);expected.bufferViews[viewId].byteLength=image.length;
 assert.deepEqual(after.model,expected);assert(after.views[viewId].equals(image));
 for(const [i,data] of views.entries())if(i!==viewId)assert(data.equals(after.views[i]),'changed bufferView '+i);
 assert(!clean.includes(removed[0].data));assert.equal(sha(src),source);
 assert(!/(?:[A-Z]:\\Users\\|\/Users\/|\/home\/|\/workspace\/)/i.test(clean.toString('latin1')));
 const receipt={scope:'scenery embedded PNG source-path privacy derivative; no pixels or licenses changed',
   source,derivative:sha(clean),glbBytes:clean.length,bufferViews:views.length,unchangedViews:views.length-1,
   changedView:viewId,imageIndex:14,originalImage:embedded,newImage:sha(image),
   removed:'one PNG tEXt/File ancillary field; value withheld',erasedBytes:png.length-image.length,
   idatSha256:sha(fresh.idat),filteredScanlinesSha256:sha(fresh.pixels),zeroFilledPadding:true,
   offsetsUnchanged:true,release:'HOLD'};
 return {clean,receipt};
}
