// Exercise the shipped CLI in a disposable workspace, without an image service.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const skill = process.argv[2] ? path.resolve(process.argv[2]) :
  path.resolve(__dirname, '../plugins/optical-gradients/skills/optical-gradients');
const cli = path.join(skill, 'scripts/map.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'optical-gradients-'));
const run = (...args) => execFileSync(process.execPath, [cli,...args], {
  cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
}).trim();
const maps = (...args) => JSON.parse(run(...args));
const unique = (result, key) => new Set(result.picked.map(v => v[key])).size;
try {
  const text = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  assert.match(text, /^name: optical-gradients$/m);
  assert.match(text, /scripts\/map\.cjs/);
  assert.match(text, /version: "\d+\.\d+\.\d+"/);
  assert.doesNotMatch(text, /\p{Script=Cyrillic}/u, 'Public skill instructions must be in English');
  // A probe exercises the same renderer as a final. It must leave no files behind.
  const ready = maps('--preflight', '.');
  assert.equal(ready.ready, true);
  assert.equal(ready.engine, 'optical-gradients');
  assert.equal(ready.version, text.match(/version: "([^"]+)"/)[1]);
  assert.equal(ready.node, process.versions.node);
  assert.match(text, /--preflight \./);
  assert.ok(text.indexOf('--preflight') < text.indexOf('batch-A'));
  assert.match(text, /Never substitute/);
  assert.deepEqual(fs.readdirSync(dir), []);
  assert.throws(() => run('--preflight', 'missing'), /"ready":false/);
  assert.deepEqual(fs.readdirSync(dir), []);
  const blocked = path.join(dir, 'ordinary file');
  fs.writeFileSync(blocked, 'preserve');
  assert.throws(() => run('--preflight', blocked), /"ready":false/);
  assert.equal(fs.readFileSync(blocked, 'utf8'), 'preserve');
  fs.unlinkSync(blocked);
  // Simulate an unsupported runtime in a child process without requiring a second installation.
  for(const args of [['--preflight','.'],['drafts','1']]){
    assert.throws(()=>execFileSync(process.execPath, ['-e',
      'Object.defineProperty(process.versions,"node",{value:"20.0.0"});require(process.argv[1])',
      cli, ...args], {cwd:dir,stdio:'pipe'}), /Node.js 22\+/);
  }
  assert.deepEqual(fs.readdirSync(dir), []);
  const a = maps('control', '2', 'optical-check-12');
  assert.deepEqual(a.picked.map(x => x.id), ['optical-check-12/2', 'optical-check-12/4']);
  assert.equal(a.picked[0].palette, '291c0a 533019 71412e ab6150 d3869c e19a75 b36e84 ca8ebf e5b3dd fed5f2');
  const images = ['control/map-1.png', 'control/map-2.png'];
  for (const file of images) {
    const data = fs.readFileSync(path.join(dir, file));
    assert.equal(data.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(data.readUInt32BE(16), 400);
    assert.equal(data.readUInt32BE(20), 400);
  }
  const report = run('--check', ...images, images[0]).split('\n').map(s => JSON.parse(s));
  assert.equal(report.length, 3);
  assert.ok(report[2].review && report[2].reviewColor);
  assert.throws(() => run('control', '2'), /fresh output directory/);
  const b = maps('new', '4');
  assert.equal(b.history, 2);
  assert.equal(unique(b, 'sig'), 4);
  assert.equal(unique(b, 'palette'), 4);
  const c = maps('study', '3', '@control/run.json#1', 'auto');
  assert.ok(c.picked.every(x => x.sig === a.picked[0].sig));
  assert.equal(unique(c, 'palette'), 3);
  const d = maps('layouts', '3', 'new', '@control/run.json#1');
  assert.ok(d.picked.every(x => x.palette === a.picked[0].palette));
  assert.equal(unique(d, 'sig'), 3);
  assert.match(text, /4096 × 4096/);
  const id = '@control/run.json#1';
  const details = maps('--explain', id);
  assert.equal(details.roles.length, 10);
  assert.equal(details.roles.map(v => v.hex).join(' '), a.picked[0].palette);
  assert.ok(details.fields.length >= 3 && details.fields.length <= 5);
  assert.ok(details.rays > 0);
  assert.ok(details.peak >= 22 && details.peak <= 205);
  // The PNGs do not supply any pixels to the final render.
  images.forEach(file => fs.unlinkSync(path.join(dir, file)));
  const proof = maps('--proof', id, 'proof.png', '--gray', '--grain', '0', '--blur', '1.2');
  assert.equal(proof.width, 512);
  assert.equal(proof.gray, true);
  assert.equal(proof.grain, 0);
  assert.throws(() => run('--render', id, 'proof.png'), /new .png/);
  assert.throws(() => run('--proof', id, 'bad.png', '--blur', '-1'), /out of range/);
  assert.throws(() => run('--render', '@control/run.json#17', 'bad.png'), /Missing geometry/);
  const final = maps('--render', id, 'final.png');
  const decoded = maps('--check', 'final.png');
  assert.equal(final.id, a.picked[0].id);
  assert.deepEqual([decoded.width,decoded.height], [4096,4096]);
  const bytes = fs.readFileSync(path.join(dir, 'final.png'));
  assert.deepEqual([...bytes.subarray(24,29)], [8,2,0,0,0]);
  assert.equal(bytes.subarray(-8,-4).toString(), 'IEND');
  assert.match(text, /--deliver/);
  assert.match(text, /separate clickable text link to the preview/);
  assert.throws(() => run('--deliver','one','final.png'), /2 to 99/);
  assert.throws(() => run('--deliver','bad','proof.png','final.png'), /4096 x 4096/);
  assert.throws(() => run('--deliver','bad','final.png','final.png'), /Repeated original/);
  assert.ok(!fs.existsSync(path.join(dir,'bad')));
  maps('--render', '@control/run.json#2','next.png');
  const output = maps('--deliver','ready','next.png','final.png');
  assert.deepEqual(output.entries.map(e=>e.file), ['next.png','final.png']);
  const preview = fs.readFileSync(path.join(dir,output.preview));
  assert.deepEqual([preview.readUInt32BE(16),preview.readUInt32BE(20)],[1072,576]);
  const zip = fs.readFileSync(path.join(dir,output.archive));
  const end = zip.length-22;
  assert.equal(zip.readUInt32LE(end),0x06054b50);
  assert.equal(zip.readUInt16LE(end+10),2);
  let at = zip.readUInt32LE(end+16);
  for(const [i,file] of ['next.png','final.png'].entries()){
    assert.equal(zip.readUInt32LE(at),0x02014b50);
    const size=zip.readUInt32LE(at+24), len=zip.readUInt16LE(at+28);
    const name=zip.toString('utf8',at+46,at+46+len);
    assert.equal(name,'Optical-Gradient-0'+(i+1)+'.png');
    const start=zip.readUInt32LE(at+42);
    assert.equal(zip.readUInt32LE(start),0x04034b50);
    const data=start+30+len;
    assert.ok(zip.subarray(data,data+size).equals(fs.readFileSync(path.join(dir,file))));
    at+=46+len;
  }
  assert.equal(at,end);
  assert.throws(() => run('--deliver','ready','final.png','next.png'), /fresh output directory/);
  console.log('OK – renderer preflight, failure handling, drafts, history, unique layouts and colors, style controls and native 4096 × 4096 PNG, numbered preview and lossless ZIP');
} finally {
  fs.rmSync(dir, {recursive: true, force: true});
}
