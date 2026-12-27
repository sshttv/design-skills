// Run with Node 22+ from the repository or pass an unpacked skill directory.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {execFileSync:exec}=require('node:child_process');
const cli=path.resolve(process.argv[2]||path.join(__dirname,'../plugins/optical-gradients/skills/optical-gradients'),'scripts/map.cjs');
const work=fs.mkdtempSync(path.join(os.tmpdir(),'optics-geometry-'));
const run=(...a)=>JSON.parse(exec(process.execPath,[cli,...a],{cwd:work,encoding:'utf8',stdio:'pipe'}));
const read=f=>fs.readFileSync(path.join(work,f)), recipe=f=>JSON.parse(read(f+'/run.json'));
const pick=(folder,count,...refs)=>run('--select',folder,''+count,...refs);
const testPal='0c1f35 083c57 075175 077c9f 1ab1c1 9baccb 15938c 70c072 a6e6b3 d4f0d6';
try{
 const ready=run('--preflight','.');
 assert.equal(ready.engine,'optical-gradients');assert.equal(ready.ready,true);
 const inputs=run('pool','12','geometry-regression-17',testPal);
 const first=pick('one',4,'pool/run.json');
 assert(first.exact);assert.equal(first.examined,495);
 assert(first.metrics.meanDirection>0&&first.metrics.meanDirection<=1);
 assert.equal(first.decisions.length,4);
 const repeat=pick('repeat',4,'pool/run.json');assert.deepEqual(first,repeat);
 const next=pick('next',4,'pool/run.json','--against','one/run.json');
 assert.equal(next.examined,70);assert.equal(next.prior,4);
 const rows=['one','next'].flatMap(f=>recipe(f).picked);
 assert.equal(new Set(rows.map(r=>r.id)).size,8);
 for(const [i,row] of rows.entries()){
  assert.equal(row.palette,testPal);
  const v=inputs.picked.find(x=>x.id===row.id);
  assert.equal(v.axis,row.axis);assert.equal(v.sig,row.sig);
  assert(row.shadows===undefined||Array.isArray(row.shadows));
 }
 assert.throws(()=>pick('bad',4,'pool/run.json','--against'),/--select/);
 assert.throws(()=>pick('out',14,'pool/run.json'),/distinct/);
 assert.throws(()=>pick('one',1,'pool/run.json'),/fresh/);
 assert(!fs.existsSync(path.join(work,'bad')));
 // Permuting automatic palettes must preserve the entire layout decision, including local masks.
 const automatic=run('auto','24','geometry-regression-17').picked;
 const swapped=automatic.map((row,i)=>{
  const color=automatic[(i+7)%automatic.length];
  return {...row,palette:color.palette,tone:color.tone};
 });
 fs.writeFileSync(path.join(work,'permuted.json'),JSON.stringify({picked:swapped}));
 const previous=[[],[]],selected=[];
 for(let i=0;i<3;i++){
  const results=['auto/run.json','permuted.json'].map((file,k)=>{
   const name='group-'+i+'-'+k;
   const report=pick(name,4,file,...(i?['--against',...previous[k]]:[]));
   previous[k].push(name+'/run.json');
   const chosen=recipe(name).picked;
   if(!k)selected.push(...chosen);
   for(const row of chosen){
    const original=(k?swapped:automatic).find(x=>x.id===row.id);
    assert.equal(row.palette,original.palette);
   }
   return {loss:report.metrics.loss,decisions:report.decisions,masks:chosen.map(x=>x.shadows)};
  });
  assert.deepEqual(results[0],results[1]);
 }
 assert.equal(new Set(selected.map(x=>x.id)).size,12);
 const sample={picked:selected};
 const j=sample.picked.findIndex(r=>r.shadows?.length);assert(j>=0);
 fs.writeFileSync(path.join(work,'approved.json'),JSON.stringify(sample));
 const ref='@approved.json#'+(j+1);
 run('--proof',ref,'proof.png');
 const fixed=run('locked','1',ref,ref);
 assert.deepEqual(fixed.picked[0].shadows,sample.picked[j].shadows);
 run('--proof','@locked/run.json#1','same.png');assert(read('same.png').equals(read('proof.png')));
 const balanced=run('--balance','balanced',ref,'@approved.json#'+(j===0?2:1));
 assert.deepEqual(balanced.picked[0].shadows,sample.picked[j].shadows);
 assert.deepEqual(run('--explain',ref).shadows,sample.picked[j].shadows);
 sample.picked[j].shadows[0].index=-1;
 fs.writeFileSync(path.join(work,'invalid.json'),JSON.stringify(sample));
 assert.throws(()=>run('--proof','@invalid.json#'+(j+1),'invalid.png'),/Invalid shadow/);
 assert(!fs.existsSync(path.join(work,'invalid.png')));
 const many=run('more','21','geometry-wider-17',testPal);
 const large=pick('more-rows',10,'more/run.json');
 assert.equal(large.exact,false);assert.equal(recipe('more-rows').picked.length,10);
 console.log('OK: impartial selection, directional profiles, palette and geometry locks, saved masks, invalid inputs, history, repeatability and large pools');
}finally{fs.rmSync(work,{recursive:true,force:true})}
