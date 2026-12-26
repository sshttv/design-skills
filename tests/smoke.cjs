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
  console.log('OK – reproducible maps, PNG checks, history, unique outputs, color and layout controls');
} finally {
  fs.rmSync(dir, {recursive: true, force: true});
}
