// Only redirect local inputs for the verified cloud copy. Do not alter the tests or the private builder.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const task=process.argv.splice(2,1)[0];
assert(['native','build'].includes(task));
const file=task+'.cjs',src=fs.readFileSync(path.join(__dirname,file),'utf8');
const ref=require('./checkpoint.json');
assert.equal(require('node:crypto').createHash('sha256').update(src).digest('hex'),ref.files[file]);
const patched=src.replace(/path\.resolve\((["'])\.\.\/\.\.\/inputs\1\)/g,'path.resolve("inputs")');
assert.notEqual(src,patched);
Function('require','__dirname',patched)(require,__dirname);
