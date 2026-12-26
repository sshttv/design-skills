// Exercise color selection on the same layouts. No external packages required.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../plugins/optical-gradients/skills/optical-gradients'),'scripts/map.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'optical-palettes-'));
const run=(...args)=>execFileSync(process.execPath,[file,...args],{cwd:dir,encoding:'utf8',stdio:'pipe'}).trim();
const call=(...args)=>JSON.parse(run(...args));
const refs=(name,count)=>Array.from({length:count},(_,i)=>'@'+name+'#'+(i+1));
function proofs(name,input){
 const images=input.map((ref,i)=>call('--proof',ref,name+i+'.png').file);
 return run('--check',...images).split('\n').map(s=>JSON.parse(s));
}
// A pre-1.6 test seed. The original role test allowed a similar pair
// because different exposures counted toward separation.
const picked=[
  {
    "id": "color-audit-4/10",
    "palette": "240816 41262e 5d3a3c 93605c b98967 cd89a2 a86c4c e08430 fbac58 e4ceb3",
    "sig": "FFFKOQKFEEKPSHGEDLROEGGEJLKFHIJIIJEHIMPLKIHJMNQPL"
  },
  {
    "id": "color-audit-4/17",
    "palette": "201801 3d3101 4f4608 6b7212 7da55f aba776 668742 68b870 9fdea8 d2e7cd",
    "sig": "GENTSOJJLQSQPLHNNNKJHPPEFFHHVMDCGHHRHDDGHHKGDEHHH"
  },
  {
    "id": "color-audit-4/24",
    "palette": "665a6f 7e6f8b a07a8f c096be ddb0ca c7c0f2 cca78c c8c365 ded279 f3eac1",
    "sig": "FGNOLIDHITPKFCGLPNLFDHIMQMFDFFJNKGDFGHHGFEGHHGFEE"
  },
  {
    "id": "color-audit-4/29",
    "palette": "1b2f16 255136 3d6941 3e9c75 5cb3c3 90ba92 09a7a6 1abbe0 5dd2ec 9cdff5",
    "sig": "JMGJKKILQOKIJIMPTOIIHINUQKHHGKNNJGHFHJJIGFFGHHGFE"
  }
];
try{
 assert.equal(call('--preflight','.').ready,true);
 fs.writeFileSync(path.join(dir,'old.json'),JSON.stringify({picked}));
 const original=refs('old.json',4),report=proofs('before',original);
 assert.equal(report[0].colorGap,null);
 assert.equal(report[2].closestPalette,'before0.png');
 assert.ok(report[2].toneGap>.09 && report[2].colorGap<.05 && report[2].reviewColor);
 // A new run must keep all layout IDs and the isolated first palette.
 const draft=call('fresh',4,'color-audit-4').picked;
 assert.deepEqual(draft.map(x=>x.id),picked.map(x=>x.id));
 assert.equal(draft[0].palette,picked[0].palette);
 assert.deepEqual(draft,call('repeat',4,'color-audit-4').picked);
 assert.ok(proofs('after',refs('fresh/run.json',4)).every(r=>!r.reviewColor));
 const selected=call('--balance','selected',...original).picked;
 assert.deepEqual(selected.map(t=>t.recolored),[false,false,true,false]);
 for(const [i,row] of selected.entries()){
  assert.equal(row.id,picked[i].id);
  assert.equal(row.sig,picked[i].sig);
  assert.equal(row.palette===picked[i].palette,i!==2);
 }
 const before=call('--explain',original[2]),after=call('--explain','@selected/run.json#3');
 assert.deepEqual(before.fields,after.fields);
 assert.equal(before.rays,after.rays);
 assert.ok(before.roles.every((c,i)=>Math.abs(c.L-after.roles[i].L)<.0025));
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'old.json'))),{picked});
 assert.throws(()=>run('--balance','selected',...original),/fresh output directory/);
 assert.throws(()=>run('--balance','invalid',original[0]),/2 to 24/);
 const unique=call('--balance','unique',original[0],original[1],original[3]);
 assert.ok(unique.picked.every(x=>!x.recolored));
 // Explicit locks and color studies keep their original meaning.
 const same=call('same',3,'color-audit-4','same').picked;
 assert.ok(same.every(row=>row.palette===same[0].palette));
 const manual=call('manual',2,'color-audit-4',picked[1].palette).picked;
 assert.ok(manual.every(row=>row.palette===picked[1].palette));
 call('hues',3,'color-audit-4','auto/248/107');
 for(const ref of refs('hues/run.json',3)){
  const {roles}=call('--explain',ref);
  assert.ok(Math.abs(roles[3].h-248)<11&&Math.abs(roles[8].h-107)<11);
 }
 for(const name of ['same','manual','hues']){
  assert.throws(()=>run('--balance','reject',original[0],'@'+name+'/run.json#2'),/unrestricted/);
  assert.ok(!fs.existsSync(path.join(dir,'reject')));
 }
 console.log('OK – automatic separation, controlled rebalancing, stable roles and palette locks');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
