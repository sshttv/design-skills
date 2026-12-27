const fs=require("node:fs"), z=require("node:zlib"), path=require("node:path");
const rendererInfo={engine:"optical-gradients",version:"1.7.1"};
const args=process.argv.slice(2), balance=args[0]==="--balance";
const refs=balance?args.slice(2):[];
if(balance&&(refs.length<2||refs.length>24))throw Error("Use --balance OUT @run.json#N @run.json#M ... (2 to 24 selections)");
const [out,count="1",source="new",colors="auto",prior]=balance?[args[1],refs.length]:args;
const n=Number(count);
if(balance&&(!out||out.startsWith("--")))throw Error("Use a fresh output directory");
if(!["--select","--preflight","--deliver","--check","--render","--proof","--explain"].includes(out)&&(!out||!Number.isInteger(n)||n<1||n>24)) throw Error("node map.cjs OUT 1..24 [new|seed|@run.json#N] [auto|same|10 HEX|@run.json#N] [history.json]");
const parse=s=>s.trim().split(/[ ,]+/).map(h=>{
 if(!/^#?[\da-f]{6}$/i.test(h))throw Error("Use RRGGBB");
 return h.replace("#","").match(/../g).map(x=>parseInt(x,16));
});
const old=("FFEEDDEGFFEEHKMHGJMPRLIIKMNOGFFHKLLEEFFGJLDFGGFFG KKLJIGDLJHGEDCMGEDCDCOLGEDEEQQOLHEDONMJHFDKJHHFED GFIONHFFGINLJMIHHMLOOJIIKKKKFGGEEFHGIGDCDEIIECCCD CHOKKKLDHKLLLMJLOQMJKRRQNJIIRPMJIHGLLJGFFFIIGFEED GJNNKHGFHLQLHGFGHKIGFFGFGGFFFFFFFFFEEFFFFGDEEEFGI GGILMKJEFHLONLDEFJORQDDEHLQTDDDFJNODEGILMLGIJJKJI HQOGDFIIQLEEHHINHDFGFHJECDFFHGDCGHGGFCFLJHFDDKOIH CEHJIHGEJKHGFGJOHDDDINMECDFJOIFGGIMONOOJIINLJIGFF FHILMNPEHKORSRDFFGIJJDDFDEEEHFGFDDDNJHIFDDFFEHIED NJECCCDNKECCDENLFCDDFNOHDEGJNOLHJKKPROOPNLSUTTRPM DGJKKJHDFMOOONDEJKIKNKKIPHDDRMPOMFCPKTOKIEKKPTJHF KJJQSSMRPOPSULOMLPTSJHHJNQOIEDHLKJHDCCINMIFFGHMIE HHNRHEFIHLSHEFOPNQIEEOQMMKFDMNKNLFFGJLLMIFEHJIHFD EDDFHHGFFDDFHGGGHJLOKGHKPTUNHHFDEJIILONKLLMRTOMMN HMLDCEIGMFDFOMHIDFOPKHMJMOOIGSOIJNKFONHHKMFJJHHHL KMIHHHHNPOLJIHQSRNNNMNSTPLIHGPTSNHGJJMTQJFGGGMSNG FGLMOKHGILMOKFIIGGIGELLHFGEDMSJFHDEHSOGGDFDMRIGEF GNTRLFEDLVQOKGDNRPPROFNOLNSRJNKLMMLHLGQTPNFIFLSQO UPHGGGHOGDEFFGDCFFEDECEJIDDEHHGJGEFOJJJIGGNMSRNIG DEEEEHMFGGFEFJJHHIGEIMNNOKFHKJJJHFGEDEKMILEFKQMMN LNKFKQLLOMENULJOMDLUJEIIDHOKCDFDFJKEFGDGMPHIJHKOK MOMGFGHNPOMMFGMNPSOGFOQRSOJGNQOOLKIMOPNKJIHLNMLMM EDEFFDDGHHGDDELOKEEKKLOHEINMKIFJRNIKGHNNJGFFJIHGF DGKOPNMIMSQKHGMQUQJFERSRPOMJNONKGOMHJIEDEJGGGFFFE IMLFFHHJNNHFHHMNPKGJHPOOKJJHUSOLLMHROMLMOKJIHKOOM EILNPNIIMOOOMJGMMLLKJGKPOMKJKPSOMLIIIJLMLKEFGGGGI MOPQQQPPSQIGFEJKKHFFEDDDEHMLDDEGHMOEFGHHJMFFGHHIK HHEDDIRHIECCEOKMLDCCKNONIDCGNNMIEDEMIEFHLJFFGIJJJ FFEDDFFFHKMJJIFGKPMIHGHIKLJGGHILRHDGGIMSFCGGHLODD FFFGGHHHGGHHHHKIHLLIHQMILKIHTRMJLMJLQRJHJLIJMLIFH GGGEDELGIIHFINJGOPMNNOGHTPMKJLGKPLIGKLHJKIGIIIHHH LPKGGGFJMHEEHIOPMHFGMOPPNJIKILMMMLLGHHIHIIFGHHHHH DFHGHJKGDIINRSLDFLKOOTHGJGHFONKFDDDJLFCCCCHEDCDED GIRRPHDFHSUPJEFGRVQLFFFOURMGFDFPOKHOSNLJIGKTPJIEE").split(" ");
const norm=a=>{const mean=a.reduce((u,v)=>u+v,0)/a.length,b=a.map(v=>v-mean),s=Math.hypot(...b)||1;return b.map(v=>v/s)};
function views(a){
 const v=[];
 for(let i=0;i<4;i++){
  v.push(a,a.map((_,p)=>a[p+6-2*(p%7)]));
  a=a.map((_,p)=>a[(p%7)*7+6-Math.floor(p/7)]);
 }
 return v;
}
const corr=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function lab(rgb){
 const [r,g,b]=rgb.map(x=>x<11?x/3294.6:((x/255+.055)/1.055)**2.4);
 const l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b),m=Math.cbrt(.2119035*r+.68069955*g+.10739696*b),s=Math.cbrt(.08830246*r+.28171884*g+.6299787*b);
 return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.4285922*m+.4505937*s,.025904*l+.7827718*m-.8086758*s];
}
function rgb(L,C,H){
 if(L<.00001)return [0,0,0];
 if(L>.99999)return [255,255,255];
 const t=H*Math.PI/180;
 for(;;C*=.93){
  const a=C*Math.cos(t),b=C*Math.sin(t),l=(L+.39633778*a+.21580376*b)**3,m=(L-.10556135*a-.06385417*b)**3,s=(L-.08948418*a-1.29148555*b)**3;
  const u=[4.07674166*l-3.30771159*m+.23096993*s,-1.268438*l+2.6097574*m-.3413194*s,-.0041961*l-.70341861*m+1.7076147*s];
  if(u.every(x=>x>=0&&x<=1))return u.map(x=>Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)));
 }
}
const pack=col=>Buffer.from([0,3,4,6,7,9].flatMap(i=>lab(col[i]).map((x,j)=>Math.round(j?128+255*x:255*x))));
function distance(a,b){
 let s=0;
 for(let i=0;i<a.length;i++)s+=((a[i]-b[i])*(i%3?1:.47))**2;
 return Math.sqrt(s*3/a.length)/255;
}
const asHex=p=>p.map(c=>Buffer.from(c).toString("hex")).join(" ");
// Keep compatibility with early Node 22 releases without zlib.crc32.
function crc32(bytes){
 if(z.crc32)return z.crc32(bytes);
 let c=-1;
 for(const v of bytes){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return (~c)>>>0;
}
function readGrid(file,thumb,sourceBytes){
 const fail=()=>{throw Error("Need a square 8-bit RGB/RGBA opaque, non-interlaced PNG, 7 to 6144 px")};
 if(fs.statSync(file).size>160000000)fail();
 const b=sourceBytes||fs.readFileSync(file);
 if(b.length<33||b.toString("hex",0,8)!=="89504e470d0a1a0a")fail();
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),nc=({2:3,6:4})[b[25]];
 if(w!==h||w<7||w>6144||!nc||b[24]!==8||b[28])fail();
 if(thumb && (w!==4096||h!==4096))throw Error("Expected a 4096 x 4096 final PNG: "+path.basename(file));
 let parts=[],ended=false;
 for(let p=8;p<=b.length-12;){
  const l=b.readUInt32BE(p),type=b.toString("ascii",p+4,p+8);
  if(p+12+l>b.length)fail();
  if(thumb&&crc32(b.subarray(p+4,p+8+l))!==b.readUInt32BE(p+8+l))fail();
  if(type==="IDAT")parts.push(b.subarray(p+8,p+8+l));
  if(type==="IEND"){ended=l===0&&p+12===b.length;break}
  p+=l+12;
 }
 if(thumb&&!ended)fail();
 const step=w*nc+1,raw=z.inflateSync(Buffer.concat(parts),{maxOutputLength:step*h});
 if(raw.length!==step*h)fail();
 let a=Array(49).fill(0),num=a.slice(),samples=[];
 const pitch=Math.max(1,Math.floor(w/90));
 for(let y=0;y<h;y++){
  const f=raw[y*step];if(f>4)fail();
  for(let j=0;j<step-1;j++){
   const k=y*step+1+j,L=j<nc?0:raw[k-nc],U=y?raw[k-step]:0,D=y&&j>=nc?raw[k-step-nc]:0;
   const p=L+U-D,l=Math.abs(p-L),u=Math.abs(p-U),d=Math.abs(p-D);
   raw[k]+=f===0?0:f===1?L:f===2?U:f===3?(L+U)>>1:l<=u&&l<=d?L:u<=d?U:D;
   if(j%nc===2){
    if(thumb){
     const dst=3*((y>>3)*512+((j/nc)>>3));
     thumb[dst]+=raw[k-2];thumb[dst+1]+=raw[k-1];thumb[dst+2]+=raw[k];continue;
    }
    const slot=Math.floor(y*7/h)*7+Math.floor(Math.floor(j/nc)*7/w);
    if(y%pitch===0&&Math.floor(j/nc)%pitch===0)samples.push(lab([raw[k-2],raw[k-1],raw[k]]));
    a[slot]+=.213*raw[k-2]+.715*raw[k-1]+.072*raw[k];num[slot]++;
   }else if(j%nc===3&&raw[k]!==255)fail();
  }
 }
 if(thumb)return;
 return {width:w,height:h,grid:a.map((v,i)=>v/num[i]),tone:bands(samples)};
}
// Equal-area bands give a wide shadow more influence than a narrow glint.
function bands(samples){
 samples.sort((a,b)=>a[0]-b[0]);
 return Buffer.from(Array.from({length:8},(_,i)=>{
  const g=samples.slice(Math.floor(i*samples.length/8),Math.floor((i+1)*samples.length/8));
  return [0,1,2].map(j=>Math.round((j?128:0)+255*g.reduce((t,c)=>t+c[j],0)/g.length));
 }).flat());
}
// Compare the hue and chroma that survive actual overlaps. Moving the exposure
// alone earns no separation. Colors live in the a,b plane, so hue wraps safely.
const reviewGap=.055, targetGap=.065;
function colorGap(a,b){
 let da=0,db=0,s=0;
 for(let j=1;j<a.length;j+=3){
  const u=(a[j]-b[j])/255,v=(a[j+1]-b[j+1])/255;
  s+=u*u+v*v; da+=u; db+=v;
 }
 return Math.sqrt(.7*s/8+.3*(da*da+db*db)/64);
}
// A large inter-image gap can also come from a flat color wash.
// Prefer an undertone change inside the frame, without requiring complements.
function colorTravel(t){
 const zone=i=>[1,2].map(k=>(t[3*i+k]+t[3*i+3+k]-256)/510);
 const shadow=zone(0),mid=zone(3),light=zone(6);
 const step=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 return Math.min(.065,step(shadow,mid))+Math.min(.075,step(mid,light));
}
function proofTone(planes,palette,size=28){
 const data=render(planes,palette,"color-proof",size,1,0),samples=[];
 for(let i=0;i<data.length;i+=3)samples.push(lab([data[i],data[i+1],data[i+2]]));
 return bands(samples);
}
// Build both downloads from the same ordered set of originals.
// The preview uses a box filter. Only its margins carry the numbers.
function contactSheet(count) {
 const size=512, cols=Math.ceil(Math.sqrt(count)), rows=Math.ceil(count/cols);
 const gap=16, caption=32, width=gap+cols*(size+gap), height=gap+rows*(size+caption+gap);
 const pixels=Buffer.alloc(width*height*3,23);
 const digits=[
  [14,17,17,17,17,17,14],[4,12,4,4,4,4,4],[14,17,1,2,4,8,31],[30,1,1,14,1,1,30],[2,6,10,18,31,2,2],
  [31,16,16,30,1,17,14],[6,8,16,30,17,17,14],[31,1,2,4,4,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,2,12]
 ];
 function place(index,label,grid) {
  const x=gap+(index%cols)*(size+gap), y=gap+Math.floor(index/cols)*(size+caption+gap);
  const rgb=Buffer.alloc(size*size*3);
  for(let i=0;i<grid.length;i++)rgb[i]=Math.round(grid[i]/64);
  for(let j=0;j<size;j++)rgb.copy(pixels,3*((y+j)*width+x),j*size*3,(j+1)*size*3);
  for(let d=0;d<label.length;d++)for(let row=0;row<7;row++)for(let col=0;col<5;col++){
   if(!(digits[label[d]][row]&(16>>col))) continue;
   for(let dy=0;dy<2;dy++){
    const p=3*((y+size+12+row*2+dy)*width+x+14*d+2*col);
    pixels.fill(231,p,p+6);
   }
  }
 }
 return {place,encode:()=>png(pixels,width,height)};
}

// ZIP store method keeps every original byte. Stream one PNG at a time.
function packSeries(folder,files) {
 if(!folder||files.length<2||files.length>99)throw Error("Pass a fresh output directory and 2 to 99 final PNGs in display order");
 if(fs.existsSync(folder))throw Error("Choose a fresh output directory");
 const sheet=contactSheet(files.length);
 const preview="Optical-Gradients-Preview.png", archive="Optical-Gradients-4K.zip";
 const entries=[],seen=new Set(),central=[];
 const le16=v=>{const b=Buffer.alloc(2);b.writeUInt16LE(v);return b};
 const le32=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v);return b};
 fs.mkdirSync(folder);
 try {
  const zip=path.join(folder,archive);
  const fd=fs.openSync(zip,"wx");
  let pos=0;
  const append=bytes=>{fs.writeFileSync(fd,bytes);pos+=bytes.length};
  try {
   for(const [i,file] of files.entries()){
    if(fs.statSync(file).size>160000000)throw Error("PNG exceeds the input limit");
    const bytes=fs.readFileSync(file);
    const crc=crc32(bytes);
    const key=bytes.length+"-"+crc;
    if(seen.has(key))throw Error("Repeated original: "+path.basename(file));
    seen.add(key);
    const thumb=new Uint32Array(512*512*3);
    readGrid(file,thumb,bytes);
    const label=String(i+1).padStart(2,"0"),name=Buffer.from("Optical-Gradient-"+label+".png");
    sheet.place(i,label,thumb);
    if(pos+bytes.length+65536>0xffffffff)throw Error("Series too large for ZIP32. Split into smaller groups");
    // Version 2.0, no flags, stored, fixed DOS date 1980-01-01.
    const fields=Buffer.concat([le16(20),le16(0),le16(0),le16(0),le16(33),
      le32(crc),le32(bytes.length),le32(bytes.length),le16(name.length),le16(0)]);
    central.push(Buffer.concat([le32(0x02014b50),le16(20),fields,Buffer.alloc(10),le32(pos),name]));
    append(Buffer.concat([le32(0x04034b50),fields,name]));
    append(bytes);
    entries.push({index:label,file,entry:name.toString(),bytes:bytes.length});
   }
   const offset=pos;
   append(Buffer.concat(central));
   append(Buffer.concat([le32(0x06054b50),le32(0),le16(files.length),le16(files.length),
     le32(pos-offset),le32(offset),le16(0)]));
  } finally { fs.closeSync(fd) }
  const pngPath=path.join(folder,preview);
  fs.writeFileSync(pngPath,sheet.encode(),{flag:"wx"});
  if(fs.statSync(zip).size!==pos)throw Error("Incomplete ZIP");
  return {preview:pngPath,archive:zip,entries};
 } catch(error) {
  for(const f of [preview,archive])fs.rmSync(path.join(folder,f),{force:true});
  fs.rmdirSync(folder);
  throw error;
 }
}
if(out==="--deliver"){
 console.log(JSON.stringify(packSeries(process.argv[3],process.argv.slice(4))));
 process.exit(0);
}

if(out==="--check"){
 const files=process.argv.slice(3);
 if(!files.length)throw Error("Pass one or more PNG paths");
 const entries=old.map(s=>views(norm([...s].map(c=>c.charCodeAt(0)))));
 const seen=[];
 for(let f of files){
  const {grid,tone,width,height}=readGrid(f),v=norm(grid);let score=-1,nearest=0;
  entries.forEach((group,i)=>{for(let y of group){const c=Math.abs(corr(v,y));if(c>score){score=c;nearest=i+1}}});
  const delta=seen.map(c=>distance(c,tone)),min=Math.min(...delta);
  const gaps=seen.map(c=>colorGap(c,tone)),gap=Math.min(...gaps);
  const closest=nearest<=old.length?"study-"+nearest:path.basename(files[nearest-old.length-1]);
  console.log(JSON.stringify({file:path.basename(f),width,height,closest,nearest,score:+score.toFixed(3),review:score>.74,closestColor:seen.length?path.basename(files[delta.indexOf(min)]):null,toneGap:seen.length?+min.toFixed(3):null,
   closestPalette:seen.length?path.basename(files[gaps.indexOf(gap)]):null,colorGap:seen.length?+gap.toFixed(4):null,
   reviewColor:min<.035||gap<reviewGap}));
  seen.push(tone);
  entries.push(views(v));
 }
 process.exit(0);
}
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
function random(id){
 let s=2166136261;
 for(const c of id)s=Math.imul(s^c.charCodeAt(0),16777619);
 function r(a=0,b=1){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return a+(b-a)*((t^t>>>14)>>>0)/4294967296}
 return r;
}
function design(id){
 const r=random(id);
 const sign=()=>r()<.5?-1:1,one=a=>a[Math.floor(r(0,a.length))];
 const layers=[],fields=[];
 function put(x,y,t,l,w,c,opacity,soft){
  layers.push([x,y,Math.cos(t),Math.sin(t),l,w,c,opacity,soft,r(-.72,.72),r(-.24,.24),r(.4,1.4),r(.45,1.6)]);
 }
 const angle=r(0,6.283),density=r(0,1),m=one([3,3,4,4,5]);
 put(r(.1,.9),r(.1,.9),angle,1.1,.67,1,.98,.62);
 put(r(),r(),angle+r(-1,1),.91,.48,one([2,3]),.9,.6);
 for(let j=0;j<m;j++){
  const parent=j?one(fields):null,t=j?parent.t+sign()*r(.34,1.91):angle;
  const offset=parent?r(-.76,.82)*parent.l:0,side=sign()*r(.08,.43);
  const x=parent?.x??r(.03,.96),y=parent?.y??r(.04,.98);
  const at=(v,dx)=>Math.min(1.04,Math.max(-.04,v+dx));
  const a=parent?at(x,parent.u*offset-parent.v*side):x,b=parent?at(y,parent.v*offset+parent.u*side):y;
  const l=j?r(.32,.95):r(.6,1.14),w=j?r(.115,.34):r(.19,.39),u=Math.cos(t),v=Math.sin(t);
  const hot=!j||(j>=2&&r()<.42),hue=hot?7:one([3,4,5]);
  fields.push({x:a,y:b,t,l,w,u,v,hot});
  const local=(p,q,turn,len,width,color,opacity,soft)=>put(a+u*p-v*q,b+v*p+u*q,t+turn,len,width,color,opacity,soft);
  local(0,0,0,l,w,hot?6:one([1,2,3]),.96,.42);
  local(r(-.11,.15),r(-.4,.4)*w,r(-.18,.18),l*r(.53,.93),w*r(.42,.9),hue,r(.74,.99),.47);
  if(hot)local(r(-.3,.28)*l,r(-.23,.23)*w,r(-.19,.19),r(.21,.6)*l,w*r(.17,.46),8,.91,.52);
  const side2=sign(),k=Math.floor(r(0,2.3+density*5));
  for(let i=0;i<k;i++){
   const p=r(-.57,.5)*l,q=r(-.72,.72)*w;
   local(p,q,r(-.32,.32)+q*.55,r(.15,.61)*l,r(.016,.069),hot?one([2,6,7,8,9]):one([0,1,4,5]),r(.39,.78),r(.34,.7));
  }
  if(hot)local(r(-.27,.35)*l,r(-.28,.28)*w,r(-.2,.2),r(.115,.37),r(.025,.06),9,r(.63,.89),.52);
  if(r()<.73||j===1)local(r(-.42,.41)*l,side2*r(.4,1.28)*w,sign()*r(.06,.85),r(.28,.83),r(.09,.25),0,r(.69,1),r(.2,.55));
 }
 return {layers,fields};
}
function raster(d,N,col){
 const rgb=Buffer.alloc(N*N*3);
 for(let i=0;i<N*N;i++){
  const x=(i%N+.5)/N,y=(Math.floor(i/N)+.5)/N;
  let [R,G,B]=col[0];
  for(const [a,b,u,v,l,w,c,opacity,h,taper,bend,left,right] of d.layers){
   const p=((x-a)*u+(y-b)*v)/l;
   const maxEdge=h*Math.max(left,right)+.025/w;
   if(Math.abs(p)>1+maxEdge)continue;
   const q=(-(x-a)*v+(y-b)*u)/w-bend*p*p;
   const delta=1-Math.hypot(p,q/Math.max(.18,1+p*taper));
   const edge=h*(left+(right-left)*ease(.5+q))+.025/w;
   if(delta<=-edge)continue;
   const f=opacity*ease(.5+.5*delta/edge)*ease((1.38-Math.abs(p))/.62),color=col[c];
   R+=(color[0]-R)*f;G+=(color[1]-G)*f;B+=(color[2]-B)*f;
  }
  rgb[i*3]=R+.5;rgb[i*3+1]=G+.5;rgb[i*3+2]=B+.5;
 }
 return rgb;
}
function check(d){
 const buf=raster(d,28,base),a=Array(49).fill(0);
 let peak=0,dark=0,light=0;
 for(let i=0;i<784;i++){
  let j=i*3,l=.213*buf[j]+.715*buf[j+1]+.072*buf[j+2];
  a[Math.floor(i/112)*7+Math.floor(i%28/4)]+=l/16;
  if(l>174)peak++;
  if(l<63)dark++;if(l>123)light++;
 }
 if(peak<22||peak>205||dark<72||dark>465||light<105||light>475)return;
 const x=norm(a),vs=views(x);
 const sym=Math.max(...vs.slice(1).map(y=>corr(x,y)));
 if(sym>.77)return;
 let similar=0;
 for(const y of bank)similar=Math.max(similar,Math.abs(corr(x,y)));
 if(similar>.79)return;
 const sig=a.map(l=>String.fromCharCode(65+Math.min(25,Math.floor(l/10)))).join("");
 return {sig,similar:+similar.toFixed(3),sym:+sym.toFixed(3)};
}
function png(rgb,N,H=N){
 const word=x=>{let b=Buffer.alloc(4);b.writeUInt32BE(x>>>0);return b};
 function chunk(t,b){
  const bytes=Buffer.concat([Buffer.from(t),b]);
  return Buffer.concat([word(b.length),bytes,word(crc32(bytes))]);
 }
 const lines=Buffer.alloc(H*(N*3+1));
 for(let i=0;i<H;i++){
  const row=i*(N*3+1),p=i*N*3;
  if(N<1024){rgb.copy(lines,row+1,p,p+N*3);continue}
  lines[row]=1;
  for(let k=0;k<N*3;k++)lines[row+1+k]=rgb[p+k]-(k<3?0:rgb[p+k-3]);
 }
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",Buffer.concat([word(N),word(H),Buffer.from([8,2,0,0,0])])),chunk("sRGB",Buffer.from([0])),chunk("IDAT",z.deflateSync(lines)),chunk("IEND",Buffer.alloc(0))]);
}
// History contains comparison keys only. Reuse requires an explicit run reference.
const json=f=>JSON.parse(fs.readFileSync(f,"utf8"));
function ref(s){
 if(!s.startsWith("@"))return;
 const m=s.match(/^@(.+)#([1-9][0-9]*)$/);
 if(!m)throw Error("Use @path/run.json#N");
 const data=json(m[1]),row=data.picked?.[Number(m[2])-1];
 if(!row||typeof row.id!=="string"||!/^.{1,200}\/\d+$/.test(row.id))throw Error("Missing geometry");
 if(!row.palette&&typeof data.colors==="string"&&data.colors.trim().split(/[ ,]+/).length===10)row.palette=data.colors;
 return row;
}
// Optical pass. Project each pixel directly onto the original planes and their local rays.
// The draft PNG is never opened. Axes, offsets and widths are in units of one canvas side.
function optics(d,id){
 const rng=random("lens/"+id),planes=[];
 for(const layer of d.layers){
  const [x,y,u,v,l,w,c,alpha,h,taper,bend,left,right]=layer;
  const bright=c>=7;
  planes.push([...layer,.022]);
  if(c===1&&w>.4)continue;
  const groups=Math.floor(rng(1,4))+(bright?1:0);
  for(let g=0;g<groups;g++){
   const across=rng(-.92,.92)*w,along=rng(-.56,.56)*l;
   const drift=rng(-.18,.18)+.38*across;
   const n=Math.floor(rng(3,7)),span=rng(.25,.61)*l+.072;
   const lift=rng()<(bright ? .72 : .56);
   for(let i=0;i<n;i++){
    const z=rng(),p=along+rng(-.5,.5)*span,q=across+rng(-1,1)*Math.min(.065,.39*w);
    const t=Math.atan2(v,u)+drift+rng(-.052,.052);
    const width=.0045+(.013+Math.min(.042,w*.33))*z*z;
    const tone=lift ? (bright?9:c===0?2:rng()<.35?5:4) : (bright?rng()<.5?3:6:c<4?0:1);
    const a=alpha*rng(.088,.32)*(bright?1.13:1);
    const s=rng(.5,1.4);
    planes.push([x+p*u-q*v,y+p*v+q*u,Math.cos(t),Math.sin(t),span*rng(.46,1.35),width,tone,a,s,
     rng(-.70,.70),rng(-.32,.32),rng(.25,1.36),rng(.26,1.9),rng(.007,.018)]);
   }
  }
 }
 return planes;
}
function render(planes,pal,id,N,focus,grain){
 const pixels=Buffer.alloc(N*N*3);
 const rng=random("grain/"+id);

 // Composite in floating point, row by row. Cull each ray by its projected support.
 const row=new Float64Array(N*3);
 const rays=planes.map(([a,b,u,v,l,w,c,alpha,h,taper,bend,left,right,blur])=>{
  const edge=(h*Math.max(left,right)+blur/w)*focus;
  const P=Math.min(1.38,1+edge),Q=w*((1+edge)*(1+P*Math.abs(taper))+Math.abs(bend)*P*P);
  return {a,b,u,v,l,w,alpha,h,taper,bend,left,right,blur,color:pal[c],P,Q,
   dy:Math.abs(v)*l*P+Math.abs(u)*Q,dx:Math.abs(u)*l*P+Math.abs(v)*Q};
 });
 for(let iy=0;iy<N;iy++){
  const y=(iy+.5)/N;
  for(let j=0;j<row.length;j+=3){row[j]=pal[0][0];row[j+1]=pal[0][1];row[j+2]=pal[0][2]}
  for(const {a,b,u,v,l,w,alpha,h,taper,bend,left,right,blur,color,P,Q,dy,dx} of rays){
   const Y=y-b;
   if(Math.abs(Y)>dy)continue;
   let lo=a-dx,hi=a+dx;
   if(Math.abs(v)>.001){
    const mid=a+Y*u/v,half=Q/Math.abs(v);
    lo=Math.max(lo,mid-half);hi=Math.min(hi,mid+half);
   }
   const end=Math.min(N,Math.ceil(hi*N)),soft=blur/w;
   for(let ix=Math.max(0,Math.floor(lo*N));ix<end;ix++){
    const X=(ix+.5)/N-a,p=(X*u+Y*v)/l;
    if(Math.abs(p)>=P)continue;
    const q=(Y*u-X*v)/w-bend*p*p,r=q/Math.max(.18,1+p*taper);
    const edge=focus*(h*(left+(right-left)*ease(.5+q))+soft);
    const rho=Math.sqrt(p*p+r*r);
    if(rho>=1+edge)continue;
    const f=alpha*ease(.5+.5*(1-rho)/edge)*ease((1.38-Math.abs(p))/.62);
    const k=ix*3;
    row[k]+=(color[0]-row[k])*f;
    row[k+1]+=(color[1]-row[k+1])*f;
    row[k+2]+=(color[2]-row[k+2])*f;
   }
  }
  for(let i=0;i<row.length;i+=3){
   const noise=grain*3.7*(rng()+rng()-1);
   for(let j=i;j<i+3;j++)pixels[iy*N*3+j]=Math.max(0,Math.min(255,row[j]+noise+.5));
  }
 }
 return pixels;
}
const neutral=[25,58,78,79,144,127,118,171,206,237].map(v=>[v,v,v]);
// Test the real optical pass and a PNG round trip in the intended output folder.
// No drafts, recipes, history, or persistent readiness flags are created.
// Geometry decisions use a common neutral exposure after the optical pass.
// Only wide shadow masks can be adjusted. Optical rays have their own locations,
// so their position, angular spread, defocus and final grain stay bit-exact.
function shadowMasks(planes) {
 const ids=[];
 for(let i=0;i<planes.length;i++){
  const p=planes[i];
  if(p[6]===0 && p[5]>=.09 && p[13]===.022)ids.push(i);
 }
 return ids;
}
function applyMasks(planes,edits){
 if(!edits?.length)return planes;
 const changed=planes.slice(),allowed=new Set(shadowMasks(planes));
 for(const {index,width,opacity,length,along,taper} of edits){
  if(!allowed.delete(index)||![width,opacity,length,along,taper].every(Number.isFinite)||
     width<.4||width>1||opacity<.4||opacity>1||length<.65||length>1||Math.abs(along)>.4||Math.abs(taper)>.9)
    throw Error("Invalid shadow adjustment");
  const p=changed[index]=planes[index].slice();
  p[0]+=p[2]*p[4]*along; p[1]+=p[3]*p[4]*along;
  p[4]*=length;p[5]*=width;p[7]*=opacity;p[9]=taper;
 }
 return changed;
}
function recipePlanes(row,d=design(row.id)){
 return applyMasks(optics(d,row.id),row.shadows);
}
function exposure(planes){
 const n=84,buf=render(planes,neutral,"layout",n,1,0),y=new Float64Array(n*n);
 for(let i=0;i<y.length;i++)y[i]=buf[i*3];
 return y;
}
function pooled(y,n){
 const m=Math.sqrt(y.length),a=new Float64Array(n*n);
 for(let i=0;i<y.length;i++)a[Math.floor(i/m*n/m)*n+Math.floor((i%m)*n/m)]+=y[i];
 return Array.from(a,x=>x*(n/m)**2);
}
// A directional histogram measures what remains visible, not the angle used
// to seed a composition. Interpolate cyclically across the 0/180 seam.
function layout(y){
 const grid=norm(pooled(y,7)),small=pooled(y,28),hist=Array(12).fill(0);
 let sum=0,cx=0,cy=0,mass=0,edge=0,total=0;
 for(let i=0;i<small.length;i++){
  const x=i%28,r=Math.floor(i/28),v=small[i],lift=Math.max(0,v-127);
  cx+=lift*(x+.5);cy+=lift*(r+.5);mass+=lift;
  if(!x||x===27||!r||r===27)continue;
  const a=small[i+1]-small[i-1],b=small[i+28]-small[i-28],g=Math.hypot(a,b);
  const k=(Math.atan2(b,a)*12/Math.PI+18)%12,j=Math.floor(k);
  hist[j]+=g*(1-(k-j));hist[(j+1)%12]+=g*(k-j);sum+=g;
  if(g>14)edge++;total++;
 }
 return {grid,views:views(grid),hist:hist.map(h=>h/(sum||1)),
         x:mass?cx/(mass*28):.5,y:mass?cy/(mass*28):.5,detail:edge/total};
}
// Compare a real exposure to one with ONLY the broad shadow masks lifted.
// A dark background doesn't count as blocked light.
function obstruction(y,open) {
 let loss=0,light=0,dark=0,glint=0,deep=0,m=0,sq=0,black=0;
 const n=Math.sqrt(y.length);
 for(let i=0;i<y.length;i++){
  const c=y[i],a=open[i],x=(i%n+.5)/n-.5,b=(Math.floor(i/n)+.5)/n-.5;
  const center=1.4-1.8*(x*x+b*b),weight=center*ease((a-100)/76);
  light+=weight;loss+=weight*clamp((a-c)/110);
  dark+=ease((76-c)/26);deep+=ease((66-c)/24);
  glint+=ease((c-138)/54);black+=center*ease((76-c)/26)*ease((a-c-10)/40);
  m+=c;sq+=c*c;
 }
 const k=y.length;
 return {occlusion:loss/Math.max(light,.08*k),dark:dark/k,deep:deep/k,masked:black/k,
         glint:glint/k,contrast:Math.sqrt(Math.max(0,sq/k-(m/k)**2))};
}
function reveal(planes) {
 const ids=shadowMasks(planes),clear=planes.slice();
 for(const i of ids){clear[i]=planes[i].slice();clear[i][7]=0}
 const y=exposure(planes),open=ids.length?exposure(clear):y;
 const before=obstruction(y,open);
 return {y,before,open,ids};
}
// Find where an occluder hides light, not just where the image is dark.
// Use the location to pull its nearer end back, rather than globally lifting blacks.
function relieveShadow(row){
 const planes=recipePlanes(row),{ids,y,open,before}=reveal(planes);
 const original={planes,shadows:row.shadows,y,before,after:before};
 const weight=.6*before.occlusion+.4*before.masked;
 if(row.shadows||!ids.length||weight<=.255||before.deep<(before.occlusion > .4 ? .09 : .12))return original;
 const impacts=ids.map(index=>{
  const test=planes.slice(),p=planes[index];
  test[index]=p.slice();test[index][7]=0;
  const without=exposure(test),n=Math.sqrt(y.length);
  let impact=0,pos=0;
  for(let i=0;i<y.length;i++){
   const x=(i%n+.5)/n-p[0],b=(Math.floor(i/n)+.5)/n-p[1];
   const gain=Math.max(0,without[i]-y[i])*(.12+ease((open[i]-95)/75));
   impact+=gain;pos+=gain*(x*p[2]+b*p[3])/p[4];
  }
  return {index,impact,pos:pos/(impact||1)};
 }).sort((a,b)=>b.impact-a.impact);
 const goal=.22-.05*clamp((weight-.255)/.2);
 let best=original,cost=weight-goal;
 for(const level of [.28,.55,.8,1]) {
  const edits=[];
  for(const {index,impact,pos} of impacts){
   const p=planes[index],relative=impact/(impacts[0].impact||1);
   if(relative<.06)continue;
   const amount=level*Math.sqrt(relative),sign=pos>0?1:-1;
   const retreat=clamp(2*Math.abs(pos))*amount;
   edits.push({index,width:1-.48*amount,opacity:1-.47*amount,
    along:-sign*.25*retreat,length:1-.13*retreat,
    taper:Math.max(-.85,Math.min(.85,p[9]-.45*sign*retreat))});
  }
  if(!edits.length)break;
  const trial=applyMasks(planes,edits),image=exposure(trial),after=obstruction(image,open);
  if(after.contrast<.80*before.contrast||after.deep<Math.max(.055,.29*before.deep)||
     after.glint<before.glint-.003||after.occlusion>=before.occlusion)continue;
  const remaining=.6*after.occlusion+.4*after.masked;
  const loss=Math.abs(remaining-goal)+.012*level+.15*Math.max(0,.92-after.contrast/before.contrast);
  if(loss<cost){best={planes:trial,shadows:edits,y:image,before,after};cost=loss}
 }
 return best;
}
function compareLayouts(a,b) {
 const shape=Math.max(...a.views.map(view=>Math.abs(corr(view,b.grid))));
 const direction=a.hist.reduce((s,v,i)=>s+Math.min(v,b.hist[i]),0);
 const location=clamp(1-1.8*Math.hypot(a.x-b.x,a.y-b.y));
 return {shape,direction,location};
}
const roundLayout=x=>JSON.parse(JSON.stringify(x,(_,v)=>typeof v==="number"?+v.toFixed(5):v));
// A large flat wedge can be dissimilar to every other frame. Require some
// texture from the light itself as well as contrast along a dark boundary.
function lightStructure(y) {
 const n=Math.sqrt(y.length);
 let light=0,mid=0,sum=0;
 for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
  const k=j*n+i,g=Math.hypot(y[k+1]-y[k-1],y[k+n]-y[k-n]);
  sum+=g;
  if(y[k]>132)light+=g;
  else if(y[k]>72)mid+=g;
 }
 return {density:sum/(10*(n-2)**2),light:light/(sum||1),mid:mid/(sum||1)};
}
function analyzeCandidate(row,locked) {
 if(!row||typeof row.id!=="string"||!/^.{1,160}\/\d+$/.test(row.id)||!/^[A-Z]{49}$/.test(row.sig))throw Error("Expected a generated recipe");
 const pal=parse(row.palette||"");
 if(pal.length!==10)throw Error("Expected ten color roles");
 let rec;
 if(locked){
  const planes=recipePlanes(row),{y,before}=reveal(planes);
  rec={y,planes,before,after:before,shadows:row.shadows};
 }else rec=relieveShadow(row);
 const form=layout(rec.y),m=rec.after;
 // A lone streak or very little local structure is a weak way to earn variety.
 const line=lightStructure(rec.y);
 const quality=.85*Math.max(0,.66-form.detail)+1.2*Math.max(0,Math.max(...form.hist)-.26)
  +1.1*Math.max(0,1.05-line.density)+1.1*Math.max(0,.32-line.light)+.5*Math.max(0,.38-line.mid)
  +1.5*Math.max(0,.09-m.glint)+.95*Math.max(0,m.masked-.21)+Math.max(0,.06-m.deep);
 return {row,form,quality,shadows:rec.shadows,before:rec.before,after:m};
}
function chooseLayouts(sourceRows,previous,count) {
 const taken=new Set(previous.map(x=>x.id)),rows=[];
 for(const row of sourceRows)if(!taken.has(row.id)){rows.push(row);taken.add(row.id)}
 if(count>rows.length)throw Error("Not enough distinct layouts for this selection");
 const all=[...rows.map(row=>analyzeCandidate(row,false)),...previous.map(row=>analyzeCandidate(row,true))];
 // Score neutral optical structure only. Hue, chroma and palette locks cannot
 // change the ranking, even across groups selected with --against.
 const pairs=all.map((a,i)=>all.map((b,j)=>i===j?null:compareLayouts(a.form,b.form)));
 const n=rows.length,prior=previous.map((_,i)=>n+i);
 function grade(set,report=false){
  let weak=0,worst=0,avg=0,axis=0,peak=0,location=0,quality=0,total=0,
      pastWorst=0,pastAxis=0,pastAvg=0,pastDir=0;
  for(let i=0;i<set.length;i++){
   const k=set[i];quality+=all[k].quality;weak=Math.max(weak,all[k].quality);
   for(let j=0;j<i;j++){
    const p=pairs[k][set[j]];
    worst=Math.max(worst,p.shape);avg+=p.shape;axis+=p.direction;
    peak=Math.max(peak,p.direction);location+=p.location;total++;
   }
   for(const j of prior){
    const p=pairs[k][j];pastWorst=Math.max(pastWorst,p.shape);pastAxis=Math.max(pastAxis,p.direction);
    pastAvg+=p.shape;pastDir+=p.direction;
   }
  }
  quality/=set.length;
  const denom=total||1;
  avg/=denom;axis/=denom;location/=denom;
  const cross=prior.length?(.14*pastWorst+.07*pastAxis+
    .12*(pastAvg+pastDir)/(prior.length*set.length)+1.8*Math.max(0,pastWorst-.66)):0;
  const loss=.28*worst+.15*avg+.24*axis+.14*peak+.06*location+.62*quality+1.14*Math.max(0,weak-.205)+cross+
    1.8*Math.max(0,worst-.62)+.45*Math.max(0,peak-.80);
  if(!report)return loss;
  return roundLayout({worstShape:worst,meanShape:avg,meanDirection:axis,worstDirection:peak,
    priorShape:prior.length?pastWorst:null,loss});
 }
 const range=rows.map((_,i)=>i);
 let best,loss=Infinity,examined=0;
 const consider=set=>{const q=grade(set);examined++;if(q<loss){loss=q;best=set.slice()}};
 let combinations=1;
 for(let j=1;j<=Math.min(count,n-count);j++)combinations=combinations*(n-j+1)/j;
 const exact=combinations<=(count<=4?3500000:80000);
 if(exact){
  const pick=[];
  function search(start){
   if(pick.length===count){consider(pick);return}
   for(let j=start;j<=n-count+pick.length;j++){pick.push(j);search(j+1);pick.pop()}
  }
  search(0);
 }else{
  // Deterministic multi-start for large sets. Improve by swapping single entries.
  for(const i of range.slice(0,16)){
   let set=[i];
   while(set.length<count){
    const choices=range.filter(j=>!set.includes(j)).map(j=>({j,loss:grade([...set,j])}));
    set.push(choices.sort((a,b)=>a.loss-b.loss)[0].j);examined+=choices.length;
   }
   consider(set);
  }
  for(let pass=0;pass<10;pass++){
   const base=best.slice(),prev=loss;
   for(let i=0;i<count;i++)for(const j of range)if(!base.includes(j)){
    const set=base.slice();set[i]=j;consider(set);
   }
   if(prev===loss)break;
  }
 }
 best.sort((a,b)=>a-b);
 // Color diagnostics start only after geometry and local shadow masks are final.
 const metrics=grade(best,true),tones=new Map();
 for(const i of [...best,...prior]){
  const t=all[i],row={...t.row,shadows:t.shadows};
  tones.set(i,proofTone(recipePlanes(row),parse(row.palette),48));
 }
 let nearest=Infinity;
 const picked=best.map(i=>{
  const t=all[i],row={...t.row},others=[...best,...prior].filter(j=>j!==i);
  if(t.shadows?.length)row.shadows=t.shadows;
  delete row.colorGap;delete row.reviewColor;
  if(others.length){
   const gap=Math.min(...others.map(j=>colorGap(tones.get(i),tones.get(j))));
   nearest=Math.min(nearest,gap);
   if(row.colorMode==="auto"){
    row.colorGap=+gap.toFixed(4);row.reviewColor=gap<reviewGap;
   }
  }
  return row;
 });
 metrics.minColorGap=Number.isFinite(nearest)?+nearest.toFixed(5):null;
 const decisions=best.map(i=>{
  const t=all[i];
  return roundLayout({id:t.row.id,candidate:i+1,adjusted:!!t.shadows?.length,
   before:t.before,after:t.after,detail:t.form.detail,dominantBin:t.form.hist.indexOf(Math.max(...t.form.hist))});
 });
 return {picked,selection:{candidates:n,prior:previous.length,exact,examined,metrics,decisions}};
}
function selectSeries(){
 const [folder,size,...inputs]=args.slice(1),k=Number(size),at=inputs.indexOf("--against");
 if(!folder||!Number.isInteger(k)||k<1||k>24||!inputs.length||at===0||at===inputs.length-1&&at>=0)
  throw Error("Use --select OUT COUNT run.json ... [--against prior.json ...]");
 if(fs.existsSync(folder))throw Error("Choose a fresh output directory");
 const read=files=>files.flatMap(f=>{
  const doc=json(f);
  if(!Array.isArray(doc.picked)||!doc.picked.length)throw Error("Expected a run.json with saved candidates");
  return doc.picked;
 });
 const rows=read(at===-1?inputs:inputs.slice(0,at)),prior=at===-1?[]:read(inputs.slice(at+1));
 if(rows.length>144||prior.length>96)throw Error("Use up to 144 candidates and 96 earlier selections");
 let dir=path.resolve(folder,"..");
 while(!fs.existsSync(dir)&&dir!==path.dirname(dir))dir=path.dirname(dir);
 requireEngine(dir);
 const result=chooseLayouts(rows,prior,k);
 const keys=result.picked.map(({sig,tone})=>({sig,tone}));
 fs.mkdirSync(path.resolve(folder,".."),{recursive:true});fs.mkdirSync(folder);
 fs.writeFileSync(path.join(folder,"run.json"),JSON.stringify({...rendererInfo,...result},null,2),{flag:"wx"});
 fs.writeFileSync(path.join(folder,"optical-signatures.json"),JSON.stringify(keys),{flag:"wx"});
 console.log(JSON.stringify(result.selection));
}

function preflight(folder) {
 let tmp;
 try {
  if(process.release.name!=="node" || Number(process.versions.node.split(".")[0])<22)
   throw Error("Node.js 22+ is required");
  const id="engine-check/1",size=32;
  const rgb=render(optics(design(id),id),neutral,id,size,1,0);
  if(rgb.length!==size*size*3 || !rgb.some(c=>c!==rgb[0]))throw Error("Optical pass failed");
  const bytes=png(rgb,size);
  tmp=fs.mkdtempSync(path.join(folder,".optical-check-"));
  const file=path.join(tmp,"probe.png");
  fs.writeFileSync(file,bytes,{flag:"wx"});
  const check=readGrid(file);
  if(check.width!==size || check.height!==size || !fs.readFileSync(file).equals(bytes))
   throw Error("PNG round trip failed");
 } finally {
  if(tmp)fs.rmSync(tmp,{recursive:true});
 }
}
function requireEngine(folder) {
 try { preflight(folder); }
 catch(error) {
  console.error(JSON.stringify({ready:false,engine:"optical-gradients",error:error.message}));
  process.exit(1);
 }
}
if(out==="--preflight"){
 if(process.argv.length>4)throw Error("Use --preflight [existing working directory]");
 requireEngine(path.resolve(process.argv[3]||"."));
 console.log(JSON.stringify({ready:true,...rendererInfo,node:process.versions.node}));
 process.exit(0);
}
if(out==="--select"){selectSeries();process.exit(0)}
if(["--render","--proof","--explain"].includes(out)){
 const item=ref(count);
 if(!item)throw Error("Use @path/run.json#N");
 const pal=parse(item.palette||"");
 if(pal.length!==10)throw Error("Use ten HEX values");
 const d=design(item.id),planes=recipePlanes(item,d);
 if(out==="--explain"){
  const grid=item.shadows?render(planes,neutral,item.id,28,1,0):raster(d,28,neutral);
  let peak=0,dark=0,light=0;
  for(let k=0;k<grid.length;k+=3){const g=grid[k];peak+=g>174;dark+=g<63;light+=g>123}
  const roles=pal.map(c=>{const [L,a,b]=lab(c);return {hex:asHex([c]),L,C:Math.hypot(a,b),h:(Math.atan2(b,a)*180/Math.PI+360)%360}});
  console.log(JSON.stringify({id:item.id,fields:d.fields,planes:d.layers.length,rays:planes.length-d.layers.length,
   peak,dark,light,shadows:item.shadows||[],similar:item.similar,sym:item.sym,roles}));
  process.exit(0);
 }
 const opts=process.argv.slice(5),gray=opts.includes("--gray");
 const get=(flag,min,max)=>{
  const i=opts.indexOf(flag),x=i<0?1:Number(opts[i+1]);
  if(!Number.isFinite(x)||x<min||x>max)throw Error(flag+" out of range");
  return x;
 };
 const focus=get("--blur",.5,2),grain=get("--grain",0,3);
 for(let i=0;i<opts.length;i++){
  if(opts[i]==="--gray")continue;
  if(!["--blur","--grain"].includes(opts[i++]))throw Error("Unknown render option");
 }
 if(!/\.png$/i.test(source)||fs.existsSync(source))throw Error("Choose a new .png file");
 requireEngine(path.dirname(path.resolve(source)));
 const N=out==="--render"?4096:512;
 const col=gray?pal.map(c=>{const g=.213*c[0]+.715*c[1]+.072*c[2];return [g,g,g]}):pal;
 const bytes=png(render(planes,col,item.id,N,focus,grain),N);
 fs.writeFileSync(source,bytes,{flag:"wx"});
 console.log(JSON.stringify({file:path.basename(source),id:item.id,width:N,height:N,gray,focus,grain}));
 process.exit(0);
}
if(fs.existsSync(out))throw Error("Choose a fresh output directory");
const fixed=ref(source),from=ref(colors),mode=colors.match(/^(auto|same)(?:\/(\d{1,3})(?:\/(\d{1,3}))?)?$/);
const manual=mode?null:parse(from?from.palette||"":colors);
if(manual&&manual.length!==10)throw Error("Use ten HEX values in role order");
const levels=fixed?.palette?parse(fixed.palette).map(c=>lab(c)[0]):null;
if(levels&&levels.length!==10)throw Error("Missing tone data");
const fresh=source==="new"||!!fixed;
const seed=fresh?require("node:crypto").randomBytes(12).toString("hex"):source;
if(!seed||seed.length>160||/[\n\r]/.test(seed))throw Error("Invalid seed");
const parent=path.dirname(path.resolve(out)),hist=[];
// Allow nested output folders while checking the nearest existing parent.
let target=parent;
while(!fs.existsSync(target)&&path.dirname(target)!==target)target=path.dirname(target);
requireEngine(target);
function include(rows){
 if(!Array.isArray(rows)||rows.some(x=>!x||!/^([A-Z]){49}$/.test(x.sig)||x.tone&&!/^[A-Za-z0-9+/]{24}$/.test(x.tone)))throw Error("Invalid history");
 for(const t of rows)hist.push({sig:t.sig,tone:t.tone});
}
if(prior)include(json(prior));
if(fresh&&fs.existsSync(parent)){
 for(const f of fs.readdirSync(parent,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  if(!f.isDirectory())continue;
  const file=path.join(parent,f.name,"optical-signatures.json");
  if(fs.existsSync(file)&&fs.lstatSync(file).isFile())include(json(file));
 }
}
const past=[...new Map(hist.map(x=>[x.sig+(x.tone||""),x])).values()];
const bank=[],used=new Set();
function add(s){
 if(used.has(s))return;
 used.add(s); bank.push(...views(norm([...s].map(c=>c.charCodeAt(0)))));
}
old.concat(past.map(h=>h.sig)).forEach(add);
const base=neutral;
const banned=("SHd5c3B4nWx+jmuAsm6Gz3uO VpCBhp2RpZ6Tl52Us5mV3IWU Q4ZxcY9bh5BkgJZxjJl3zoyN W35tlHhwsHpvonZ2wnZ6432E ZY+LjpSXsY6fnJCdwIig5n+U UXWBeXKFlnCQj3SRpXKU2nuW RIx5ZpyCg5+DhJ+IlpyLyouS VXx5fnx4pHt9pH6Br4CD3IGJ QX9sdHtYi3tagnxemXxe0Xx9 V3p5iXZ8o3Z8komMo5GR04eS UYZwdI5wlJJ4i5Z9oZd90o6H PH12YnlwjnB0e3F7lW9/vXCQ On5udnZmqWtvpXSAwH+O7YCW hZ+Or6GYxpiQtp+dxpGc7ISO P3d8gWiEqGaEpWSRwGuZ5X6Y T4d7hYqFsX94pY6NvIyR6YKM S3h0jG5uuWhzqmiA0GmG83uP SoaAhIeQsHyNmo2ZtY+g64CV Q415fKiFmZuJlKeOqqWU54WT Ynl5onR9wHR+tnaLznqT8YOL R355fJSJnYyFk5yVppub4oST PYBwdH5cmntdmYByuYF77YGR VH2GkHaXrnKZq3udxX6h7X6Y SXp3iXF1sW95oImDuJaP64SP PXtueHdasGtllWl+vGmX8nqe SZV9oKaYxZaVraKWyJSW9YCN OoRkeo5HuIxbiZxUrbB46IaP").split(" ").concat(past.map(x=>x.tone).filter(Boolean)).map(x=>Buffer.from(x,"base64"));
const series=[];
function scheme(r){
 const sign=r()<.5?1:-1;
 const h=mode[2]?+mode[2]+r(-9,9):r(0,360);
 const nearby=r()<.48,sep=sign*r(24,82);
 const light=mode[3]?+mode[3]+r(-8,8):nearby?h+sep:r()<.80?r(35,110):h+sign*r(63,158);
 const turn=((light-h)%360+540)%360-180;
 const d=Math.abs(turn)<20&&!mode[3]?sign*r(22,58):turn;
 const dark=h-sign*r(8,41),refl=h+sign*r(10,48),warm=h+d;
 const k=r(),L=.19+.36*k**2.6,M=L+r(.34,.49)*(1-L),H=Math.max(r(.85,.95),M+.17);
 const contrast=Math.abs(d)>95,depth=r(.048,.153),cool=r()<.46;
 const C=depth*(contrast&&!cool ? .58 : 1),T=r(.075,.148)*(contrast&&cool ? .58 : 1);
 const hi=warm+r(-15,15),S=H-r(.057,.107);
 return [
  rgb(L,r(.028,.066),dark),
  rgb(L+.33*(M-L),C*.62,h-sign*r(4,26)),
  rgb(L+.57*(M-L),C*.74,h+r(-19,20)),
  rgb(M,C,h),
  rgb(M+.39*(H-M),C*r(.78,1.13),refl),
  rgb(M+.51*(H-M),r(.043,.109),h-sign*r(10,42)),
  rgb(M+.14*(H-M),(C+T)*r(.30,.53)*(contrast ? .58 : 1),h+d*r(.39,.73)),
  rgb(M+.59*(S-M),T,warm+r(-13,10)),
  rgb(S,T*r(.68,.96),warm),
  rgb(H,Math.min(r(.032,.079),T*.78),hi)
 ];
}
// Keep the existing ten-role color model and all explicit palette locks.
// Evaluate automatic choices on this geometry with the final optical pass.
function palette(id,planes,lightness,fallback){
 if(manual)return manual;
 if(series.length&&mode[1]==="same")return series[0].p;
 const r=random("tone/"+id),compare=series.length>0,limited=!!mode[2];
 let best;
 for(let j=0;j<192;j++){
  let p=scheme(r);
  if(lightness)p=p.map((c,i)=>{
   const [,a,b]=lab(c);
   return rgb(lightness[i],Math.hypot(a,b),Math.atan2(b,a)*180/Math.PI);
  });
  const key=pack(p);
  let far=.16,apart=.19;
  for(const b of banned)far=Math.min(far,distance(key,b));
  for(const t of series)apart=Math.min(apart,distance(key,t.key));
  if(far<.032||apart<(limited ? .039 : .051))continue;
  let score=Math.min(.060,far)*.3+Math.min(.091,apart)+r(0,.034),tone,gap=Infinity;
  if(compare){
   tone=proofTone(planes,p);
   for(const t of series)gap=Math.min(gap,colorGap(tone,t.tone));
   // Reward a clear separation, then stop. Do not chase extreme chroma.
   // Within a narrow brief or a long run keep the best feasible candidate.
   const goal=limited ? .042 : targetGap;
   const c=lab(p[3]),h=lab(p[7]),k=lab(p[9]);
   const chroma=x=>Math.hypot(x[1],x[2]);
   const rich=Math.max(chroma(c),chroma(h));
   const penalty=Math.max(0,.095-rich)+Math.max(0,chroma(k)-.067);
   score=.35*score+Math.min(.098,gap)+Math.max(2,series.length-1)*Math.min(0,gap-goal)
     +.45*Math.min(.116,colorTravel(tone))-penalty;
  }
  if(!best||score>best.score)best={p,key,score,tone,gap};
  if(j>=21&&(!compare||j>=31&&(limited||best.gap>=targetGap)))break;
 }
 if(!best&&fallback)return fallback;
 if(!best)throw Error("Too few distinct colors. Try a smaller set or a wider hue range");
 best.tone??=proofTone(planes,best.p);
 series.push(best);return best.p;
}
// Refine the actual selection across batches. Compare with *all* other frames,
// including later ones. No edit may make the closest visible match worse.
function balanceSelection(){
 const items=refs.map(s=>{
  const row=ref(s);
  if(!row||!/^[A-Z]{49}$/.test(row.sig)||(row.colorMode!==undefined&&row.colorMode!=="auto"))
   throw Error("Use unrestricted automatic palettes with a saved shape signature");
  const p=parse(row.palette||"");
  if(p.length!==10)throw Error("Use ten HEX values");
  const planes=recipePlanes(row),key=pack(p);
  banned.push(key);
  return {row,p,key,planes,tone:proofTone(planes,p,48),recolored:false};
 });
 function nearest(item,tone){
  return Math.min(...items.filter(t=>t!==item).map(t=>colorGap(tone,t.tone)));
 }
 for(const [i,item] of items.entries()){
  if(!items.slice(0,i).some(t=>colorGap(item.tone,t.tone)<targetGap||distance(item.key,t.key)<.051))continue;
  series.length=0;
  for(const other of items)if(other!==item)series.push(other);
  const p=palette(seed+"/"+i,item.planes,item.p.map(c=>lab(c)[0]),item.p);
  if(p===item.p)continue;
  const tone=proofTone(item.planes,p,48);
  if(nearest(item,tone)<=nearest(item,item.tone))continue;
  Object.assign(item,{p,tone,key:pack(p),recolored:true});
 }
 return items.map(item=>{
  const gap=nearest(item,item.tone);
  return {...item.row,palette:asHex(item.p),tone:item.key.toString("base64"),colorMode:"auto",
   recolored:item.recolored,colorGap:+gap.toFixed(4),reviewColor:gap<reviewGap};
 });
}
const picked=balance?balanceSelection():[];
for(let i=0;i<8000&&picked.length<n;i++){
 const id=fixed?fixed.id:seed+"/"+i,d=design(id);
 const test=fixed?{sig:fixed.sig}:check(d);
 if(!test)continue;
 if(!/^[A-Z]{49}$/.test(test.sig))throw Error("Missing shape signature");
 const axis=Math.round(d.fields[0].t*180/Math.PI)%180;
 if(!fixed&&i<600&&picked.length<5&&picked.some(h=>Math.abs(axis-h.axis)<19||Math.abs(axis-h.axis)>161))continue;
 const locked=manual||(mode[1]==="same"&&series.length);
 const p=palette(seed+"/"+picked.length,locked?null:recipePlanes(fixed||{id},d),levels);
 const row={id,axis,...test,palette:asHex(p),tone:pack(p).toString("base64"),colorMode:mode?colors:"locked"};
 if(fixed?.shadows)row.shadows=fixed.shadows;
 if(mode?.[1]==="auto"&&series.length>1){
  const gap=series.at(-1).gap;
  row.colorGap=+gap.toFixed(4); row.reviewColor=gap<reviewGap;
 }
 picked.push(row);add(row.sig);
}
if(picked.length!==n)throw Error("Use a smaller batch or new seed");
fs.mkdirSync(parent,{recursive:true});fs.mkdirSync(out);
const write=(name,x)=>fs.writeFileSync(path.join(out,name),Buffer.isBuffer(x)?x:JSON.stringify(x),{flag:"wx"});
picked.forEach((p,i)=>write("map-"+(i+1)+".png",png(p.shadows?render(recipePlanes(p),parse(p.palette),p.id,400,1,0):raster(design(p.id),400,parse(p.palette)),400)));
const keys=picked.map(({sig,tone})=>({sig,tone}));
write("run.json",{...rendererInfo,seed,picked});
write("history.json",past.concat(keys));
write("optical-signatures.json",keys);
console.log(JSON.stringify({seed,history:past.length,picked}));
