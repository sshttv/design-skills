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
  console.log('OK – drafts, history, unique layouts and colors, style controls and native 4096 × 4096 PNG from run.json');
} finally {
  fs.rmSync(dir, {recursive: true, force: true});
}
