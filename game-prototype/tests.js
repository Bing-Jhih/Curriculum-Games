// 裂界聯軍 原型：所有測試集中在這一份檔案（之後一律在這裡改，不再新增測試檔）
// 用法：node tests.js            跑預設組（DEFAULT）
//       node tests.js <段落名> [參數]   只跑一段；段落名見 SECTIONS
//       GAME_FILE=/路徑/index.html 可改測別的檔，預設是同資料夾的 index.html
// 預設組就是全部段落：levels（怪物等級）、smoke（各畫面與題庫）、rbrule（節奏戰鬥的規則：光圈、節奏、格擋、必中招、爆擊、評等）、rbflow（每一界、每個年級、一般怪／精英／頭目／融合怪／試煉整場打完，獎勵、組隊、契靈、沿用、暫停、道具、逃跑、舊存檔、減少動態）、school（拜師、委託、加點）、
//       cards（裂紋卡）、cardfx（每張裂紋卡的魔法特效）、opq（操作題）、forge（鍛造、收服）、fuse（交界融合怪）、worlds（十一界題庫、地圖、頭目、五招）、mech（機關）、life（題目貼近生活）、daily（題目風格、選項、短題夠不夠）、fit（面板不超出螢幕）、
//       portal（傳送陣）、seam（放射狀大世界）、dungeon（頭目地下城）、iso25（2.5D 地圖）、pretty（地面、牆、名牌）、return（離開畫面不被送回）、walk、walkmon（怪物走路）、worldmap（出征大地圖）、resp（版面）、drives（八大驅動力）、newart、spr、magic、heroes、hero3d、npcs、mix（圖和動作）、field（在地圖上直接打）、minimap（小地圖的怪物亮點）、review（帶五張卡、戰後復盤和謝禮）、fan（扇形手牌）
// spr、magic、heroes、hero3d、mix 還需要 canvas 套件。戰鬥測試共用 RBT（在下面）
// 需要 jsdom（npm i jsdom）
// 版本紀錄見同資料夾 CHANGELOG.md
const path=require('path');
const FILE=process.env.GAME_FILE||path.join(__dirname,'index.html'),DIR=path.dirname(FILE)+'/';
const SECTIONS={};
// 版本代號是「月-日＋字母」，2027 年起月份從 01 重新算，比 12 月的都新
const BOK=(b,min)=>/^\d\d-\d\d[a-z]$/.test(b)&&(b.slice(0,2)<'12'||b>=min);
// webp 的寬高（圖檔都是 webp）
const WSZ=f=>{const b=require('fs').readFileSync(f),t=b.toString('latin1',12,16);if(t==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];if(t==='VP8L'){const v=b.readUInt32LE(21);return [(v&0x3fff)+1,((v>>>14)&0x3fff)+1]}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff]};
const RCIN=(rc,[W,H])=>rc.length>0&&rc.every(r=>r.length===6&&r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=W&&r[1]+r[3]<=H);

// ===== 節奏戰鬥的共用小工具（12-29a） =====
// H.begin 選好五張卡開打、H.win／H.lose 直接打完、H.play 用自動玩家真的打一場（sd 反應誤差幾秒、skip 漏點機率、q 短題答對率）
function RBT(w){
 const g=w.__g,R=g.RB,d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()},wait=async(f,ms=5000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(10)}return false};
 if(g.FB)g.FB.off=1;   // 這裡測的是切到戰場的打法；在地圖上打的在 field 段
 R.load=()=>Promise.resolve();                       // 測試環境不下載圖
 const gs=sd=>sd*Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());
 const H={R,click,wait,sleep,$,$$,tick:(n,dt=.05)=>{for(let i=0;i<n;i++)R.tick(dt)},on:()=>!!$('#rb'),
  fight:()=>R.scr==='fight'&&!!R.F,
  // 答目前這一題：good 是 false 就當作答錯
  judge(good=true){const q=g.B.q,X=g.QT&&g.QT[q.t];if(!good)return g.judge(null,true);
   if(q.t==='c')return g.judge(q.a);if(q.t==='n')return g.judge(String(q.a));if(q.t==='o')return g.judge(q.a.slice());if(q.t==='l')return g.judge(q.a);if(q.t==='s')return g.judge(q.a.split(''));
   if(X.solve){X.solve(q);g.renderQ()}else if(q.t==='glyph'||q.t==='seq')for(const x of q.a)click($$('.qt [data-w]').find(b=>b.textContent===x));
   else if(q.t==='gap')q.a.forEach((x,j)=>{click($(`.qt [data-p="${j}"]`));click($$('.qt [data-w]').find(b=>b.textContent===x))});
   click($('#ok'))},
  ans(good=true){H.judge(good);click($('#go'))},
  card:id=>$(`.b-cd[data-c="${id}"]`),
  // 選卡直到可以開打：good 不給就按「不答，直接帶」
  cards(good){if(R.T.fx&&R.sel<0)click($('[data-fx="0"]'));for(let i=0;i<g.CARD.take&&R.picks.length<Math.min(g.CARD.take,$$('.b-cd').length);i++){click($$('.b-cd').find(b=>b.getAttribute('aria-pressed')==='false'));if(g.B.q)good===undefined?click($('#b-skip')):H.ans(good)}},
  async begin(good){H.cards(good);click($('#b-go'));return wait(H.fight)},
  async over(ms){for(let i=0;i<200&&R.F&&R.F.over!=='done';i++)R.tick(.05);return wait(()=>$('#nx'),ms)},
  async win(good){if(!H.fight())await H.begin(good);R.F.L.forEach(e=>{e.hp=0});R.F.finish('win');return H.over()},
  async lose(good){if(!H.fight())await H.begin(good);R.F.hp=0;R.F.finish('lose');return H.over()},
  flee(){const r=w.Math.random;w.Math.random=()=>0;try{click($('#b-flee'))}finally{w.Math.random=r}},
  async play({sd=.08,skip=.03,q=.85,max=400}={}){const plan=new Map();let t=0,F;while((F=R.F)&&F.over!=='done'&&t<max){R.tick(.03);t+=.03;F=R.F;if(!F||F.over)continue;
   if(F.q){if(F.pt>1.6)F.answer(Math.random()<q?F.q.a:(F.q.a+1)%F.q.ch.length);continue}
   if(F.queue===null){const i=F.cards.findIndex(c=>c.mp<=F.mp&&!(c.k==='heal'&&F.hp>F.max*.65)&&!(c.k==='def'&&F.shield>0));if(i>=0)F.card(i)}
   if(F.ph!=='combo'&&F.ph!=='foeAtk')continue;const b=F.next();if(!b)continue;if(!plan.has(b))plan.set(b,Math.random()<skip?9:gs(sd));const e=plan.get(b);if(e===9)continue;
   if(b.k==='hold'){if(!b.h){if(F.t>=b.T+Math.max(-.1,e)){F.down=1;F.tap(F.t)}}else if(F.t>=b.E+e){F.down=0;F.release(F.t)}}
   else if(b.k==='roll'){if(F.t>=b.T&&(!b.lt||F.t-b.lt>.14)){b.lt=F.t;F.tap(F.t)}}else if(F.t>=b.T+e)F.tap(F.t)}
   await wait(()=>$('#nx'));return t}};
 return H}

// ===== levels =====
// 怪物等級（lvx）：等級表、交界接得起來、題目不超過年級、走錯地方的保護、舊存檔契靈。不需要 canvas
SECTIONS['levels']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message));const g=w.__g,$=s=>w.document.querySelector(s);
let bad=0;const ok=(c,m)=>{console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};
const IDS=g.WORLDS.map(w=>w.id).filter(k=>g.SWP[k]&&g.MAPS[k]),R=g.lvxRange,Q=g.LVX,O=k=>[g.SWP[k].ox,g.SWP[k].oy];g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
// 那一界真的會長怪的草地
const wild=k=>{const M=g.MAPS[k],o=O(k),c=[];for(let y=3;y<M.length-3;y++)for(let x=1;x<M[0].length-1;x++)if(',;'.includes(M[y][x])&&g.swAt(x+o[0],y+o[1])===k&&g.swDeep(k,x,y)<=1)c.push([x,y]);return c};
const WC=Object.fromEntries(IDS.map(k=>[k,wild(k)]));
ok(IDS.length===11&&IDS.every(k=>{const r=R(k);return r.lo===1&&r.lo<r.hi&&r.hi<r.dun[0]&&r.dun[1]<r.boss}),`十一界都從 Lv ${Q.lo} 排到 Lv ${Q.hi}，地下城 ${Q.dun.join('–')}、頭目 ${Q.boss}`);
{const out=[],wrong=[];for(const k of IDS){const L=WC[k].map(([x,y])=>g.lvxAt(k,x,y)),n=[0,0,0];for(const v of L)n[v<=9?0:v<=19?1:2]++;const p=n.map(v=>Math.round(v/L.length*100));out.push(`${k} ${p.join('/')}`);if(Math.min(...L)!==Q.lo||Math.max(...L)!==Q.hi||Math.min(...p)<12)wrong.push([k,Math.min(...L),Math.max(...L),p])}
 ok(!wrong.length,'每一界的草地真的有最低等到最高等的怪，低中高三段的面積（%）：'+out.join('、')+(wrong.length?' 不對：'+JSON.stringify(wrong):''))}
// 同一界：越深等級越高
ok(IDS.every(k=>{const c=WC[k].map(([x,y])=>[g.swDeep(k,x,y),g.lvxAt(k,x,y)]).sort((a,b)=>a[0]-b[0]);return c.every((v,i)=>!i||v[1]>=c[i-1][1])}),'每一界往外走，等級只升不降');
// 整條交界一格一格量：走過去不會突然跳級；城外第一圈是最低等
{const xs=IDS.concat('town').flatMap(k=>[O(k)[0]-20,O(k)[0]+60]),ys=IDS.concat('town').flatMap(k=>[O(k)[1]-20,O(k)[1]+75]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),pr=new Set();let worst=0,town=0,n=0;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)for(const [a,b] of [[1,0],[0,1]]){const p=g.swAt(x,y),q=g.swAt(x+a,y+b);if(!p||!q||p===q)continue;const f=(k,X,Y)=>g.lvxAt(k,X-O(k)[0],Y-O(k)[1]);if(p==='town'||q==='town'){const k=p==='town'?q:p;town=Math.max(town,p==='town'?f(q,x+a,y+b):f(p,x,y));pr.add('town+'+k);continue}n++;pr.add([p,q].sort().join('+'));worst=Math.max(worst,Math.abs(f(p,x,y)-f(q,x+a,y+b)))}
 const nt=[...pr].filter(k=>k.startsWith('town')).length;ok(pr.size-nt>=11&&nt===11&&worst<=3&&town<=6,`${pr.size-nt} 條界和界的交界量了 ${n} 格，隔壁兩格最多差 ${worst} 級；${nt} 界都接到城外，城邊最高 Lv ${town}`)}
// 生怪：等級照位置、單元照這個年級、深淺對得上題數
{let n=0,wrong=[];for(const gr of [3,5,7]){g.S.grade=gr;for(const wd of g.WORLDS){if(!WC[wd.id]||gr<wd.from)continue;g.enterWorld(wd.id);const us=g.UNITS[g.B.key],C=WC[wd.id],seen=new Set();
  for(let i=0;i<60;i++){const [x,y]=C[(i*37)%C.length],f=g.mkFoe(false,{x,y});n++;const u=us.find(u=>u.id===f.weakUid),s=g.segOf(u&&u.id),d=g.lvxDepth(wd.id,f.lv);seen.add(f.need);
   if(!u||f.lv!==g.lvxAt(wd.id,x,y)||f.need!==(d<1/3?2:d<2/3?3:4)||(d<1/3?s>3:d<2/3?s<4||s>7:s<8))wrong.push([gr,wd.id,x,y,f.lv,f.need,s])}
  const b=g.mkFoe(true);if(b.lv!==Q.boss||!b.boss)wrong.push(['boss',wd.id]);if(g.F.mons.some(m=>m.f&&!m.elite&&!m.f.fx&&m.f.lv!==g.lvxAt(wd.id,m.x,m.y)))wrong.push(['野外',wd.id]);if(seen.size<3)wrong.push(['題數種類',gr,wd.id,[...seen]])}}
 ok(!wrong.length,`三個年級生了 ${n} 隻：等級照位置，弱點都是自己年級的單元，題數跟著深淺 `+JSON.stringify(wrong.slice(0,4)))}
// 融合怪、頭目旁邊的小怪
ok(IDS.every(k=>WC[k].every(([x,y])=>{const v=g.lvxFuse(k,'town',x,y),l=g.lvxAt(k,x,y);return v>l&&v<=Q.dun[1]&&v-l<=Q.fuse})),'融合怪比站的地方高一點，不會高過地下城');
{g.S.grade=5;g.enterWorld('gear');const f=g.mkFoe(false,g.lvxMate('gear',Q.boss));ok(f.lv===Q.dun[0]&&f.need===2,'頭目旁邊的小怪是地下城等級、最好打的那一種');ok(g.mkFoe(false,{lv:Q.dun[1]}).lv===Q.dun[1],'可以指定地下城等級')}
// 開戰套用：同級、走錯地方、回頭打
{g.S.grade=5;g.enterWorld('tide');const at0=g.S.attr;g.S.attr={str:10,agi:10,con:10,wis:10};const F=lv=>Object.assign(g.mkFoe(false,{lv:28}),{lv});g.S.lv=1;const f0=F(1),a=g.lvxFoe(f0),b=g.lvxFoe(F(6)),c=g.lvxFoe(F(30)),bo=g.lvxFoe(g.mkFoe(true));
 ok(f0.max===4*g.MON.hit&&a.max===f0.max&&b.max>a.max&&c.max===b.max&&c.atk===b.atk,'比你高 5 級以上不會再更硬：血量 '+[a,b,c].map(f=>f.max).join('/'));
 ok(Math.ceil(c.max/g.MON.hit)<=f0.need+1,'冒險等級 1 走到最外圍，一般怪最多多答一題');
 ok(c.atk<=Math.round(g.hpMax()/g.LVX.guard)&&bo.atk<=Math.round(g.hpMax()/g.LVX.bossGuard),`一下最多扣 ${c.atk}（頭目 ${bo.atk}），血量上限 ${g.hpMax()}`);
 g.S.lv=20;const l=g.lvxFoe(F(1)),s=g.lvxFoe(F(20));ok(s.max>l.max&&s.atk>l.atk&&g.lvxXp(F(20))>g.lvxXp(F(1))&&g.lvxXp(F(1))===1,'冒險等級 20：同級怪比 Lv 1 的怪硬、經驗值也多');g.S.lv=1;
 ok(g.lvxXp(F(30))===g.lvxXp(F(6)),'低等去打很高等的怪，經驗值也只算到高 5 級');
 const tr={trial:1,lv:9,max:3,atk:4};ok(g.lvxFoe(tr)===tr,'師父試煉不受影響');ok(g.lvxTag(3)==='Lv 3'&&g.lvxTag(4)==='Lv 4 ▲'&&g.lvxTag(6)==='Lv 6 ▲▲','名牌：高 3 級 ▲、高 5 級 ▲▲');
 g.FB.off=1;g.fight(g.mkFoe(false,{lv:31}));ok(/比你高 \d+ 級/.test($('#app').textContent),'開戰時會提醒比你高幾級');g.S.attr=at0}
// 精英、畫面文字
{g.enterWorld('gear');g.S.eliteDay=null;const e=g.spawnElite('gear','tide');e.w='gear';const C=WC.gear.slice().sort((a,b)=>g.swDeep('gear',...a)-g.swDeep('gear',...b));[e.x,e.y]=C[0];const L1=g.eliteLv(e);[e.x,e.y]=C[C.length-1];ok(L1===Q.lo+5&&g.eliteLv(e)<=Q.boss&&g.eliteLv(e)>L1,'精英等級看牠站的地方：'+L1+' → '+g.eliteLv(e));g.S.elite=null;g.B=null;
 g.S.grade=5;g.show('go');g.worldScr('law');ok($('#app').textContent.includes(g.lvRange(g.WORLDS.find(x=>x.id==='law')))&&!/undefined|NaN/.test($('#app').textContent),'世界頁寫的是新範圍 '+g.lvRange(g.WORLDS.find(x=>x.id==='law')))}
// 舊存檔契靈
{const mk=()=>{g.S.pets=[{id:'a',name:'螺絲蟲',art:'gear_screw',wid:'gear',uid:'m5lcm',lv:42,aff:3,evo:0},{id:'b',name:'舊的',art:'gear_screw',wid:'tide',uid:'',lv:45}];g.S.park=[{id:'c',name:'園裡的',art:'gear_screw',wid:'gear',uid:'m5vol',lv:49}]};mk();g.S.lvxV=0;g.lvxMigrate();const v=[...g.S.pets,...g.S.park].map(p=>p.lv);
 ok(v.every(x=>x>=Q.lo&&x<=Q.hi)&&v[0]<v[1]&&v[1]<v[2]&&g.S.pets[0].aff===3,'舊契靈換成新等級 '+v.join('、')+'，親密度沒動');
 g.S.pets[0].lv=9;ok(g.lvxMigrate()===false&&g.S.pets[0].lv===9,'只換一次');g.S.lvxV=1;ok(g.lvxMigrate()===true&&g.S.pets[0].lv===9,'12-25g、12-25h 收的契靈等級不動')}
if(errs.length){bad++;console.log('FAIL 頁面錯誤',errs.slice(0,3))}
console.log(bad?`levels：${bad} 項沒過`:'levels 全過');setTimeout(()=>process.exit(bad?1:0),50);
};

// ===== smoke =====
SECTIONS['smoke']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message));const g=w.__g,$=s=>w.document.querySelector(s);
for(const t of ['guild','party','squad','shop','rank','char','bag','report','settings','go','skills','quests','qdesk','map'])try{g.show(t)}catch(e){errs.push(t+':'+e.message)}
g.S.school='tide';g.S.sk['tide:0']={lv:1,xp:0};g.show('school');g.show('skills');
try{g.wbStart();g.wbAsk();}catch(e){errs.push('wb '+e.message)}
for(const k in g.UNITS)for(const u of g.UNITS[k])for(let i=0;i<40;i++){try{const q=u.gen();if(q.t==='c'&&!(q.a>=0&&q.a<q.ch.length))errs.push('bad '+u.id)}catch(e){errs.push(u.id+e.message)}}
console.log(errs.length?errs:'smoke ok');setTimeout(()=>process.exit(0),100);

};

// ===== rbrule =====（12-29a，從節奏時機試玩搬來）節奏戰鬥的規則：光圈範圍、八種節奏、連段、格擋、必中招、爆擊、招式、走位、鏡頭、評等
SECTIONS['rbrule']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'}),g0=dom.window.__g;
const {CFG,MV,dist,rankOf,Fight,amount,tierOf,PAT,PATS,RHY,SEQ}=g0.RB;
let pass=0,fail=0;const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const near=(a,b)=>Math.abs(a-b)<.02,DT=1/120;
// 規則測試用固定的怪物和卡牌，數字好算
const FOES={gear_robot:{name:'失序機兵',hp:660,atk:14,seq:[1,'M',2,1,2,'M',3],pool:{2:[[0,2],[0,2],[0,3]],3:[[0,2,4],[0,2,5]]}}};
for(const w in RHY)FOES[w]={name:w,hp:660,atk:14,seq:SEQ[1],pool:{2:RHY[w][2],3:RHY[w][3]}};
const DECK={gear:[{n:'穿點劍',k:'atk',mp:3,v:48,to:'one'},{n:'飛輪擲',k:'atk',mp:4,v:64,to:'many'},{n:'星衡破',k:'atk',mp:6,v:96,to:'all'},{n:'方陣盾',k:'def',mp:3,v:24},{n:'歸一回氣',k:'heal',mp:4,v:36},{n:'星軌校準',k:'buff',mp:3,v:1.5}]};
const mk=(o={})=>{const log=[];const f=new Fight({foes:[FOES[o.foe||'gear_robot']],me:{hp:140,max:140,atk:20,mp:3},tier:'mid',cards:DECK.gear.slice(0,3),ask:()=>({q:'?',ch:['a','b'],a:0}),assist:'off',pat:'steady',rand:()=>.99,on:(k,d)=>log.push([k,d]),...o});f.log=log;return f};
const until=(f,c,max=60)=>{const t0=f.t;while(!c(f)&&f.t-t0<max&&f.over!=='done')f.update(DT);return c(f)};
const inCombo=f=>until(f,f=>f.ph==='combo'),beatAt=(f,off)=>{const b=f.next();until(f,f=>f.t>=b.T+off-DT/2);return b};
// 把兩個人擺在隔多遠的地方
const at=(f,d)=>{f.used=1;f.en.x=200;f.en.y=0;f.me.x=200-d;f.me.y=0};
// 1. 時間判定：每個學年、每個邊界
for(const [tier,g] of [['low',CFG.low],['mid',CFG.mid],['high',CFG.high]]){
 for(const [off,want] of [[0,'perf'],[g.perf-.005,'perf'],[-g.perf+.005,'perf'],[g.perf+.01,'ok'],[-g.perf-.01,'ok'],[g.ok-.005,'ok'],[-g.ok+.005,'ok'],[-g.ok-.01,'miss']]){
  const f=mk({tier});inCombo(f);const b=f.next();ok(`${tier} 光圈至少 ${g.ring} 秒，而且對在拍子上`,b.T-f.t>=g.ring-.01&&b.T-f.t<g.ring+g.gap+.01&&near(b.T/g.gap,Math.round(b.T/g.gap)),b.T-f.t);until(f,f=>f.t>=b.T+off-.02);const h=f.fhp,r=f.tap(b.T+off);ok(`${tier} 差 ${off.toFixed(3)} 秒是 ${want}`,r===want,r);
  ok(`${tier} ${want} 傷害`,h-f.fhp===Math.round(CFG.atk*CFG.mul[want]),h-f.fhp);
 }
 const f=mk({tier});inCombo(f);const b=f.next();ok('太早太多不算',f.tap(b.T-g.ok-.21)==='early'&&!b.q);until(f,f=>b.q);ok(`${tier} 沒點，過了範圍算沒抓準`,b.q==='miss'&&near(f.t-b.T,g.ok)&&f.st.miss===1,f.t-b.T);ok('沒抓準照樣打 50%',f.fmax-f.fhp===10);
}
// 2. 連段：三下都抓準，最後一下 1.5 倍；中間斷掉就沒有；抓準回靈力
{const f=mk();inCombo(f);for(let i=0;i<3;i++){const b=beatAt(f,0);f.tap(b.T)}ok('三下完美 24+24+36',f.fmax-f.fhp===84,f.fmax-f.fhp);ok('每抓準一下回 1 點靈力',f.mp===6,f.mp);ok('連段 3',f.chain===3)}
{const f=mk();inCombo(f);for(const o of [.12,-.35,.12]){const b=beatAt(f,o);f.tap(b.T+o)}ok('中間沒抓準：20+10+20，沒有收尾加成',f.fmax-f.fhp===50,f.fmax-f.fhp);ok('連段從頭算',f.chain===1);ok('靈力只回兩點',f.mp===5)}
{const f=mk({tune:{combo:5}});inCombo(f);for(let i=0;i<5;i++){const b=beatAt(f,.12);f.tap(b.T+.12)}ok('連段上限 5',f.fmax-f.fhp===110&&f.chain===5,f.fmax-f.fhp)}
// 3. 格擋
const toFoe=f=>until(f,f=>f.ph==='foeAtk');
{const f=mk();toFoe(f);const b=beatAt(f,-.1);f.tap(b.T-.1);const h=f.hp;ok('提早點，怪物還沒打到不扣血',f.hp===f.max);until(f,()=>b.done);ok('擋到只受 20%',h-f.hp===3,h-f.hp);ok('打到的時間不變',near(f.t,b.T))}
{const f=mk();toFoe(f);const b=beatAt(f,.15);f.tap(b.T+.15);until(f,()=>b.done);ok('晚一點但在範圍內也擋到',f.max-f.hp===3)}
{const f=mk();toFoe(f);const b=f.next();until(f,()=>b.done);ok('沒擋是血量的 1/10，不超過 1/7',f.max-f.hp===14&&14<=f.max/7);ok('等範圍過了才算',near(f.t-b.T,.2))}
{const f=mk();toFoe(f);const b=beatAt(f,-.35);ok('太早舉盾',f.tap(b.T-.35)==='miss');until(f,()=>b.done);ok('太早舉盾照樣受傷',f.max-f.hp===14);ok('同一下不能再點',!f.beats.some(x=>x===b&&!x.q))}
// 4. 必中招
const toMust=f=>until(f,f=>f.ph==='mustQ',120);
{const f=mk();ok('第二輪出必中招',toMust(f)&&f.foeN===2);const h=f.hp,e=f.fhp;f.answer(0);until(f,f=>f.ph!=='mustHit');ok('答對完全不受傷',f.hp===h);ok('反擊等於連段收尾 30',e-f.fhp===30,e-f.fhp);ok('同一題不能再答',f.answer(0)===false)}
{const f=mk();toMust(f);const h=f.hp;f.answer(1);until(f,f=>f.ph!=='mustHit');ok('答錯受一半（28 的一半）',h-f.hp===14,h-f.hp)}
{const f=mk();toMust(f);const h=f.hp,t=f.t;until(f,f=>f.ph!=='mustQ');ok('8 秒沒答算來不及',near(f.t-t,8),f.t-t);until(f,f=>f.ph!=='mustHit');ok('來不及也只受一半',h-f.hp===14);ok('記錄是逾時',f.st.qs[0].late&&!f.st.qs[0].ok)}
{const f=mk({free:true});toMust(f);for(let i=0;i<120*40;i++)f.update(DT);ok('不限時會一直等',f.ph==='mustQ')}
for(const [t,s] of [['low',10],['high',6]]){const f=mk({tier:t});toMust(f);ok(t+' 作答秒數',f.q.limit===s)}
{const f=mk();toMust(f);ok('出題時點畫面不會變成出手',f.tap()==='')}
// 5. 爆擊時刻
const full=f=>{inCombo(f);while(f.ph==='combo'){const b=beatAt(f,.12);f.tap(b.T+.12)}};
{const f=mk({rand:()=>.1});full(f);until(f,f=>f.ph!=='critTell');ok('接滿才出爆擊題',f.ph==='critQ'&&f.q.limit===4);const e=f.fhp;f.answer(0);until(f,f=>f.ph!=='critHit');ok('答對是 2 倍 60',e-f.fhp===60,e-f.fhp)}
{const f=mk({rand:()=>.1});full(f);const e=f.fhp;until(f,f=>f.ph==='comboEnd');ok('逾時照一般傷害 30',e-f.fhp===30,e-f.fhp)}
{const f=mk({rand:()=>.1});inCombo(f);f.tap(beatAt(f,0).T);until(f,f=>f.ph==='comboEnd');ok('沒接滿不出爆擊題',f.crit===0)}
// 6. 招式
{const f=mk({cards:[{...DECK.gear[0],boost:true},DECK.gear[3],DECK.gear[4]]});ok('強化 +30%',amount(f.cards[0])===62&&amount(DECK.gear[0])===48);inCombo(f);ok('靈力夠才排得進去',f.card(2)===false&&f.card(0)===true);f.card(0);ok('再點一次取消',f.queue===null);f.card(0);full(f);const e=f.fhp;until(f,f=>f.ph==='cast');until(f,f=>f.ph==='back');ok('連段打完放招',e-f.fhp===62,e-f.fhp);ok('扣靈力',f.mp===3,f.mp)}
{const f=mk({cards:[DECK.gear[3],DECK.gear[4],DECK.gear[5]]});f.card(0);until(f,f=>f.shield>0);ok('輪到自己先放招再出手',f.shield===24&&f.ph==='cast');toFoe(f);until(f,f=>f.ph==='foeEnd');ok('護盾擋掉整下',f.hp===f.max&&f.shield===10,[f.hp,f.shield])}
{const f=mk({cards:[DECK.gear[5],DECK.gear[4],DECK.gear[3]]});f.card(0);inCombo(f);const e=f.fhp;f.tap(beatAt(f,.12).T+.12);ok('輔助讓下一輪 ×1.5',e-f.fhp===30);f.hp=50;f.mp=10;f.card(1);until(f,f=>f.hp>50);ok('治療 36',f.hp===86,f.hp)}
// 7. 時機輔助
{const f=mk({assist:'wide'});ok('放寬是一半以上',near(f.g.ok,.3));inCombo(f);const b=beatAt(f,.28);ok('放寬後差 0.28 算抓準',f.tap(b.T+.28)==='ok')}
{const f=mk({assist:'auto'});until(f,f=>f.ph==='mustQ');ok('自動：出手格擋都算抓準',f.st.miss===0&&f.st.open===0&&f.st.block===1&&f.st.ok===6,f.st)}
// 8. 走位：邊走邊打、躲、擋
const run=(f,sec)=>{const e=f.t+sec;while(f.t<e-1e-9)f.update(DT)},gap=f=>dist(f.me,f.en);
{const f=mk();inCombo(f);at(f,120);f.move(0,.3);const b=f.next(),T=b.T,y0=f.me.y;until(f,f=>f.t>=T-DT/2);ok('走路時光圈照樣縮，時間不變',near(T-f.t,0)&&f.me.y>y0+30,[f.me.y,y0]);ok('走動中抓準照樣算完美',!f.shots.length&&f.tap(T)==='perf'&&f.fmax-f.fhp===24&&f.sy>0);
 f.move(0,-.3);const c=beatAt(f,.1);ok('換方向走，第二下也接得上',f.tap(c.T+.1)==='ok'&&f.chain===2,[gap(f)]);f.move(1,0);const d=beatAt(f,0);f.tap(d.T);ok('邊走邊打滿三下，收尾 1.5 倍',f.chain===3&&f.fmax-f.fhp===24+20+36,f.fmax-f.fhp);ok('走路秒數有記',f.st.walk>1)}
{const f=mk();run(f,2);for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const g=mk();until(g,f=>f.ph==='seek');g.hold=9;g.en.x=290;const a={...g.me};g.move(x,y);run(g,.3);ok(`往 ${x},${y} 走得動`,Math.sign(Math.round(g.me.x-a.x))===x&&Math.sign(Math.round(g.me.y-a.y))===y,[g.me.x-a.x,g.me.y-a.y])}}
{const f=mk();inCombo(f);f.move(0,.6);run(f,.2);ok('推一半走比較慢',Math.abs(f.me.vy-.6*MV.walk*MV.vy)<.1);f.move(0,0);f.update(DT);const p={...f.me};run(f,.5);ok('放手就停',f.me.vx===0&&f.me.vy===0&&Math.hypot(f.me.x-p.x,f.me.y-p.y)<1,[f.me.x-p.x,f.me.y-p.y])}
// 遠攻和近攻：看距離自動換，遠的傷害低，飛一段才中
for(const [d,mode,n] of [[120,'near',24],[MV.reach+MV.lunge-5,'near',24],[MV.reach+MV.lunge+30,'far',Math.round(24*CFG.mul.shot)],[MV.shot-20,'far',Math.round(24*CFG.mul.shot)]]){const f=mk();inCombo(f);const b=f.next();until(f,f=>f.t>=b.T-DT/2);at(f,d);const q=f.tap(b.T),h=f.fhp;run(f,.42);ok(`隔 ${d} 格是${mode}`,q==='perf'&&f.st[mode==='near'?'near':'shot']===1&&f.fmax-f.fhp===n&&(mode==='near')===(h<f.fmax),[q,f.fmax-f.fhp,h]);ok('抓準回 1 點靈力',f.mp===4)}
{const f=mk();inCombo(f);for(let i=0;i<3;i++){const b=beatAt(f,.12);at(f,600);f.tap(b.T+.12)}run(f,.45);ok('遠攻也能接滿三下',f.chain===3&&f.st.full===1&&f.fmax-f.fhp===2*Math.round(20*CFG.mul.shot)+Math.round(20*1.5*CFG.mul.shot),[f.fmax-f.fhp])}
{const f=mk();inCombo(f);const b=f.next();until(f,f=>f.t>=b.T-DT/2);at(f,MV.shot+120);ok('超過遠攻距離才揮空，不扣血、不回靈力',f.tap(b.T)==='out'&&f.fhp===f.fmax&&f.mp===3&&f.chain===0&&f.st.out===1)}
// 怪物也看距離：近的撲過來，遠的丟東西
for(const [d,far] of [[150,0],[600,1]]){const f=mk();until(f,f=>f.ph==='foeTell');for(;f.ph==='foeTell';f.update(DT))at(f,d);const b=f.beats[0];until(f,()=>{if(!b.lk)at(f,d);return b.lk});ok(`隔 ${d} 格，怪物${far?'遠攻':'撲過來'}`,!!b.far===!!far&&dist(f.me,b.z)<2);const x=f.en.x,h=f.hp;until(f,()=>b.done);ok(far?'遠攻時怪物站在原地':'近攻時怪物衝到旁邊',far?Math.abs(f.en.x-x)<2:gap(f)<150,[x,f.en.x]);ok('兩種一樣痛',h-f.hp===14);ok(far?'遠攻多丟一次':'近攻照原本的下數',f.beats.length===(far?2:1))}
{const f=mk();toFoe(f);f.used=1;at(f,620);const b=f.beats[0];until(f,()=>{if(!b.lk)at(f,620);return b.lk});f.move(0,1);until(f,()=>b.done);ok('遠攻也躲得掉',f.st.dodge===1&&f.hp===f.max)}
{const f=mk();until(f,f=>f.ph==='seek');at(f,680);f.move(0,.0);inCombo(f);const g0=gap(f);run(f,.8);ok('玩家站遠，怪物會慢慢逼近',gap(f)<g0-25,[g0,gap(f)])}
// 單手：放開就算出手或格擋，接著連點
const G=CFG.mid;
{const f=mk();inCombo(f);at(f,120);f.move(0,.3);const b=beatAt(f,0);f.move(0,0);ok('走路時光圈重合放開，算完美出手',f.release(b.T)==='perf'&&f.chain===1&&f.st.rel===1);for(let i=0;i<2;i++){const c=beatAt(f,0);f.tap(c.T)}ok('放開後連點，接滿三下',f.chain===3&&f.fmax-f.fhp===84,f.fmax-f.fhp)}
{const f=mk();inCombo(f);for(let i=0;i<3;i++){f.move(i%2?1:-1,0);const b=beatAt(f,.1);f.move(0,0);f.release(b.T+.1)}ok('每一下都用拖曳放開，也接得滿',f.chain===3&&f.st.rel===3)}
{const f=mk();inCombo(f);const b=f.next();for(const o of [-1,-.7,-G.ok*CFG.rel-.03]){until(f,f=>f.t>=b.T+o);ok(`早 ${(-o).toFixed(2)} 秒放開只是停下來`,f.release(b.T+o)===''&&!b.q&&f.st.miss===0)}ok('之後照樣點得到',f.tap(beatAt(f,0).T)==='perf'&&f.chain===1)}
{const f=mk();inCombo(f);const b=beatAt(f,-G.ok*1.4);ok('早一點點放開算抓準',f.release(b.T-G.ok*1.4)==='ok'&&f.st.miss===0)}
{const f=mk();inCombo(f);f.tap(beatAt(f,0).T);const n=f.chain;run(f,.15);f.release();ok('兩個光圈中間放開，連段不會斷',f.chain===n&&f.st.miss===0);f.tap(beatAt(f,0).T);ok('接著點照樣接上',f.chain===2)}
for(const ph of ['seek','comboEnd','back','foeTell']){const f=mk();until(f,f=>f.ph===ph);const h=f.fhp;ok(ph+' 時放開沒事',f.release()===''&&f.fhp===h&&f.st.miss===(ph==='seek'?0:3))}
{const f=mk();toFoe(f);f.move(0,.4);const b=beatAt(f,-.05);f.move(0,0);ok('放開算格擋',f.release(b.T-.05)==='perf');const h=f.hp;until(f,()=>b.done);ok('放開格擋只受 20%',h-f.hp===3&&f.st.block===1)}
{const f=mk();until(f,f=>f.ph==='foeAtk'&&f.beats.length===2,200)||0;if(f.beats.length===2){const h=f.hp;const a=beatAt(f,0);f.release(a.T);const c=beatAt(f,0);f.tap(c.T);until(f,f=>f.ph!=='foeAtk');ok('放開加連點，連續擋兩下',h-f.hp===6,h-f.hp)}else ok('有兩下的攻擊',false,f.ph)}
{const f=mk();inCombo(f);f.move(1,0);const b=beatAt(f,0);f.move(0,0);f.release(b.T);f.update(DT);f.move(0,1);const y=f.me.y;run(f,.15);ok('放開後馬上再拖，走位立刻接上',f.me.y>y+8);const c=beatAt(f,.05);ok('拖著時另一手點也算',f.tap(c.T+.05)==='perf'&&f.chain===2)}
{const f=mk();until(f,f=>f.ph==='mustQ',120);ok('出題時放開沒事',f.release()===''&&f.ph==='mustQ')}
{const f=mk();inCombo(f);f.used=1;f.me.x=f.en.x-MV.reach-30;const b=f.next();until(f,f=>f.t>=b.T-DT/2);const d=gap(f);ok('差一步時，抓準會往前跨、打得到',d>MV.reach&&f.tap(b.T)==='perf'&&f.fhp<f.fmax,d);run(f,.3);ok('真的往前跨了',gap(f)<d-15,[d,gap(f)])}
{const f=mk();until(f,f=>f.ph==='seek');f.me.x=-400;f.en.x=400;f.move(-1,0);const t=f.t;until(f,f=>f.ph==='foeTell'||f.ph==='foeAtk');ok('一直躲遠，2.6 秒後換怪物追過來',near(f.t-t,MV.seek+.2)&&f.turnN===1,f.t-t);const x=f.en.x;run(f,1);ok('怪物會追',f.en.x<x-60,[x,f.en.x])}
// 閃躲：停圈以後走出去，不扣血
const lockd=f=>{toFoe(f);const b=f.beats[0];until(f,()=>b.lk);return b};
for(const [tier,dx,dy] of [['low',0,1],['mid',-1,0],['mid',0,-1],['high',-1,0]]){const f=mk({tier});const b=lockd(f);ok(tier+' 紅圈停在主角腳下',dist(f.me,b.z)<2);const z={...b.z};if(tier==='high')run(f,.12);f.move(dx,dy);until(f,()=>b.done);ok(`${tier} 停圈後往 ${dx},${dy} 走得出去`,f.hp===f.max&&f.st.dodge===1&&f.st.open===0,[dist(f.me,b.z),f.hp]);ok('紅圈停住就不再動',b.z.x===z.x&&b.z.y===z.y)}
{const f=mk();const b=lockd(f);f.move(0,1);until(f,f=>f.t>=b.T-.42);f.move(0,0);until(f,f=>f.t>=b.T-DT/2);ok('走一點點還在圈裡：要靠抓準',dist(f.me,b.z)<=b.z.r&&f.tap(b.T)==='perf');until(f,()=>b.done);ok('走動中格擋只受 20%，還回 1 點靈力',f.max-f.hp===3&&f.st.block===1&&f.mp===4,[f.hp,f.mp])}
{const f=mk();const b=lockd(f);f.move(-1,0);until(f,f=>f.t>=b.T-.1);f.tap(b.T-.1);until(f,()=>b.done);ok('在圈外就是躲開',f.st.dodge===1&&f.st.block===0&&f.hp===f.max)}
{const f=mk({tier:'high'});toFoe(f);f.me.x=60;f.en.x=180;f.move(-1,0);const b=f.beats[0];until(f,()=>b.done);ok('國中：一直往同一邊走，紅圈會抓在前面，躲不掉',f.st.dodge===0&&f.st.open===1);const g=mk({tier:'low'});toFoe(g);g.me.x=60;g.en.x=180;g.move(-1,0);const c=g.beats[0];until(g,()=>c.done);ok('低年級：紅圈只跟著人，走著就躲得掉',g.st.dodge===1)}
// 必中招：怎麼走都躲不掉
{const f=mk();until(f,f=>f.ph==='mustTell',120);f.move(-1,0);const x=f.me.x;run(f,.8);ok('必中招預告時不能走',Math.abs(f.me.x-x)<1);until(f,f=>f.ph==='mustQ');f.me.x=-300;f.me.y=60;const h=f.hp;f.answer(1);until(f,f=>f.ph!=='mustHit');ok('站再遠也打得到',h-f.hp===14)}
// 出題：停住，結束後不會衝出去
for(const [nm,a] of [['答對',0],['答錯',1]]){const f=mk({rand:()=>.1});inCombo(f);while(f.ph==='combo'){f.move(0,.3);const b=beatAt(f,.12);f.tap(b.T+.12)}ok('爆擊預告就停',f.ph==='critTell'&&f.sy===0);until(f,f=>f.ph==='critQ');ok('出題時推搖桿不會動',f.move(1,1)===false);const p={...f.me};run(f,1);ok('題目開著，人停在原地',Math.hypot(f.me.x-p.x,f.me.y-p.y)<1);f.answer(a);until(f,f=>f.ph==='comboEnd');const q={...f.me};run(f,.3);ok(nm+'以後不會突然衝出去',Math.hypot(f.me.x-q.x,f.me.y-q.y)<12&&f.me.vx===0,[f.me.x-q.x])}
{const f=mk();until(f,f=>f.ph==='mustQ',120);const p={...f.me};f.answer(1);until(f,f=>f.ph==='seek');const q={...f.me};run(f,MV.hold-.1);ok('必中招結束後先停一下才靠近',f.me.vx===0&&Math.hypot(f.me.x-q.x)<16,[q.x,f.me.x])}
// 場地和站位
{const f=mk();until(f,f=>f.ph==='seek');for(let i=0;i<4000;i++){if(i%40===0)f.move(Math.sin(i*7.3),Math.cos(i*3.1));f.update(1/60);if(f.q)f.answer(0);for(const o of [f.me,f.en])if(Math.abs(o.x)>MV.ax+.01||o.y<MV.ay[0]-.01||o.y>MV.ay[1]+.01||!isFinite(o.x+o.y)){ok('走不出場地',false,o);i=9e9;break}if(f.over)break}ok('亂走一整場不會壞',isFinite(f.me.x))}
// 評等
{const R=(st,hp=140)=>rankOf({hp,max:140,st:{perf:0,ok:0,miss:0,out:0,block:0,open:0,qs:[],...st}});ok('評等：全部抓準是 S，一半漏掉不到 A，輸了沒有',R({perf:20,block:6,qs:[{ok:1}]})==='S'&&['B','C'].includes(R({perf:5,ok:5,miss:10,qs:[{ok:1}]},60))&&R({perf:9},0)==='',[R({perf:5,ok:5,miss:10,qs:[{ok:1}]},60)])}
// 認真起來
{const f=mk();until(f,f=>f.ph==='back');f.fhp=f.fmax*.5;f.st.chain=MV.rage.chain;until(f,f=>f.ph==='foeTell');ok('連續抓準 6 下，怪物多打一下、傷害變高',f.rage===1&&f.atk.length===2&&f.fatk===20);const g=mk();until(g,f=>f.ph==='back');g.fhp=g.fmax*.5;g.st.chain=MV.rage.chain-1;until(g,f=>f.ph==='foeTell');ok('沒有連續抓準就不會',!g.rage&&g.atk.length===1)}

{const f=mk({tune:{map:50}});until(f,f=>f.ph==='seek');f.hold=9;f.move(-1,0);run(f,3);ok('場地調小，邊界跟著變',Math.abs(f.me.x+MV.ax/2)<1,f.me.x)}

// 節奏：每一種都對在拍子上、間隔正確、全部抓準能接滿
const q1=t=>CFG[t].gap/2,playPat=(f,off=0)=>{const L=f.beats;while(f.ph==='combo'){const b=f.next();if(b.k==='hold'){until(f,f=>f.t>=b.T+off-DT/2);f.tap(b.T+off);until(f,f=>f.t>=b.E+off-DT/2);f.release(b.E+off)}else if(b.k==='roll'){until(f,f=>f.t>=b.T);for(let i=0;i<b.need;i++){f.tap();run(f,.12)}until(f,()=>b.q)}else{until(f,f=>f.t>=b.T+off-DT/2);f.tap(b.T+off)}}return L};
const WANT={steady:[0,2,4],swing:[0,3,4],triple:[0,1,2],rest:[0,1,4],sync:[0,1.5,3],accel:[0,2,3.5,4.5],hold:[0,2],roll:[0,2],twin:[0,1,3,4],wave:[0,1.5,2.5,4.5]};
ok('一共十種節奏，兩種只有難的怪會出',Object.keys(PAT).length===10&&Object.keys(WANT).every(k=>PAT[k]));
for(const tier of ['low','mid','high'])for(const k in WANT){const f=mk({tier,pat:k});inCombo(f);const L=f.beats,q=q1(tier),h=f.fhp;ok(`${tier} ${PAT[k].n} 的拍子`,L.length===WANT[k].length&&L.every((b,i)=>near((b.T-L[0].T)/q,WANT[k][i])),L.map(b=>(b.T-L[0].T)/q));ok('第一下在大鼓上',near(L[0].T/(q*2),Math.round(L[0].T/(q*2))));
 playPat(f);ok(`${tier} ${PAT[k].n} 全部抓準就接滿`,f.st.full===1&&f.chain===L.length&&f.st.pats[k].full===1&&f.st.miss===0,[f.st.perf,f.st.ok,f.st.miss]);const d=f.fmax-f.fhp;ok(`${PAT[k].n} 的總傷害和穩拍差不多`,d>=80&&d<=104,d);
 const g=mk({tier,pat:k});inCombo(g);until(g,f=>f.ph!=='combo');ok(`${PAT[k].n} 都不點也會走完`,g.st.miss===g.beats.length&&g.st.full===0,g.st.miss);
 const a=mk({tier,pat:k,assist:'auto'});inCombo(a);until(a,f=>f.ph!=='combo');ok(`${PAT[k].n} 自動也接滿`,a.st.full===1,a.st);
 for(const n of [4,5]){const e=mk({tier,pat:k,tune:{combo:n}});inCombo(e);const m=e.beats.length;playPat(e);ok(`${PAT[k].n} 連段 ${n} 下也接得滿`,e.st.full===1&&m===(PAT[k].k?n-1:n+(PAT[k].more||0)),[m,e.st])}}
// 快的節奏：兩下的範圍不重疊，點一次只算一下
{const f=mk({pat:'triple'});inCombo(f);const L=f.beats;ok('兩下靠近時範圍縮小、不重疊',L.every((b,i)=>!i||L[i-1].T+f.okOf(L[i-1])<=b.T-f.okOf(b)+1e-6));until(f,f=>f.t>=L[0].T);f.tap(L[0].T);ok('一次點擊只算一下',L[0].q==='perf'&&!L[1].q)}
// 長按：按住時可以走，太早放開不算，按太久也算，還沒到就先按著也算
{const f=mk({pat:'hold'});inCombo(f);f.tap(beatAt(f,0).T);const b=f.next();until(f,f=>f.t>=b.T);f.tap(b.T);ok('按下去開始蓄力',b.h===1&&!b.q);f.move(0,.5);const y=f.me.y;run(f,.3);ok('按著也能走',f.me.y>y+10);const h=f.fhp;f.release(b.T+.3);ok('太早放開就沒抓準',b.q==='miss'&&f.st.full===0&&h-f.fhp===20,h-f.fhp)}
{const f=mk({pat:'hold'});inCombo(f);f.tap(beatAt(f,0).T);const b=f.next();until(f,f=>f.t>=b.T-.35);ok('太早按下去不扣分',f.tap(b.T-.35)==='early'&&!b.q);f.down=1;until(f,()=>b.h);ok('先按著，等到重合就開始',b.q0==='ok'&&near(f.t,b.T));until(f,()=>b.q);ok('一直按著不放，時間到自動打出去',b.q==='ok'&&f.st.full===1,b.q)}
{const f=mk({pat:'hold'});inCombo(f);f.tap(beatAt(f,0).T);const b=f.next(),mp=f.mp;until(f,f=>f.t>=b.T);f.tap(b.T);until(f,f=>f.t>=b.E-.12);ok('早一點放也算抓準',f.release(b.E-.25)==='ok');ok('長按回 2 點靈力',f.mp===mp+2,f.mp-mp)}
// 連打：照次數算
for(const [n,q] of [[6,'perf'],[9,'perf'],[4,'ok'],[3,'miss'],[0,'miss']]){const f=mk({pat:'roll'});inCombo(f);f.tap(beatAt(f,0).T);const b=f.next();until(f,f=>f.t>=b.T);for(let i=0;i<n;i++){f.tap();run(f,.1)}until(f,()=>b.q);ok(`連打 ${n} 下是 ${q}`,b.q===q&&near(b.at,b.E)&&b.n===n,[b.q,b.n])}
{const f=mk({pat:'roll',assist:'wide'});inCombo(f);ok('放寬時連打次數減少',f.beats[1].need===4,f.beats[1].need)}
// 輪流出：第一輪穩拍，不連續重複，一輪內每種都會出現，下一場接著輪
{const bag=[],seen=[];for(let j=0;j<3;j++){const f=mk({pat:'mix',rand:Math.random,bag});for(let i=0;i<6;i++){const p=f.pick();seen.push(p);ok('節奏不連續重複',!i||p!==f.pat,p);f.pat=p;f.comboN++}}ok('每場第一輪是穩拍',seen[0]==='steady'&&seen[6]==='steady'&&seen[12]==='steady');ok('兩場內七種新節奏都出過',new Set(seen.slice(0,12)).size===8,seen)}
{const bag=[];const s=new Set();const f=mk({tier:'low',pat:'mix',rand:Math.random,bag});for(let i=0;i<30;i++){f.pat=f.pick();s.add(f.pat);f.comboN++}ok('低年級不出切分拍和加速拍',!s.has('sync')&&!s.has('accel')&&s.size===6,[...s])}
// 怪物的節奏也對在拍子上，間隔不會快到來不及
for(const foe in FOES)for(const tier of ['low','mid','high']){const f=mk({foe,tier,rand:Math.random});let bad=0,n=0;for(let i=0;i<40;i++){f.fhp=f.fmax;f.hp=f.max;until(f,f=>f.ph==='foeAtk'||f.ph==='mustQ');if(f.ph==='mustQ')f.answer(0);else{const L=f.beats,u=q1(tier);n++;if(Math.abs(L[0].T/(u*2)-Math.round(L[0].T/(u*2)))>.01||L.some((b,i)=>i&&b.T-L[i-1].T<u*1.5-.01))bad++;until(f,f=>f.ph!=='foeAtk')}}ok(`${foe} ${tier} 出手對在拍子上`,!bad&&n>20,[bad,n])}


// ---- 原型多出來的規則 ----
const F2=[{name:'甲',hp:100,atk:10,seq:[1],pool:{}},{name:'乙',hp:200,atk:10,seq:[1],pool:{}}];
{const f=mk({foes:F2});until(f,f=>f.ph==='seek');f.hitFoe(100,'fin');ok('兩隻怪：第一隻倒了還沒贏，換下一隻',!f.over&&f.ph==='enter');until(f,f=>f.ph!=='enter');ok('第二隻上來是滿血',f.fi===1&&f.F.name==='乙'&&f.fhp===200);f.hitFoe(200,'fin');ok('都倒了才贏',f.over==='win')}
{const f=mk({foes:F2,cards:DECK.gear.slice(0,3)});f.mp=10;f.applyCard(DECK.gear[2]);ok('全體招式：前面吃滿，後面等的那隻七成',f.L[0].hp===4&&f.L[1].hp===200-67,[f.L[0].hp,f.L[1].hp]);const g=mk({foes:F2});g.applyCard(DECK.gear[1]);ok('多體招式：後面那隻六成',g.L[0].hp===36&&g.L[1].hp===200-38,[g.L[0].hp,g.L[1].hp])}
{const f=mk({foes:[...F2,{name:'丙',hp:200,atk:10,seq:[1],pool:{}}]});f.applyCard(DECK.gear[1]);ok('多體只打兩隻',f.L[2].hp===200);const g=mk({foes:[...F2,{name:'丙',hp:200,atk:10,seq:[1],pool:{}}]});g.applyCard(DECK.gear[2]);ok('全體打場上所有敵人',g.L[1].hp<200&&g.L[2].hp<200)}
{const f=mk({intel:true});inCombo(f);const d=[];for(let k=0;k<3;k++){inCombo(f);const h=f.fhp;f.tap(beatAt(f,.12).T+.12);d.push(h-f.fhp);until(f,f=>f.ph!=='combo');f.hp=f.max;until(f,f=>f.ph==='combo'||f.ph==='mustQ',30);if(f.ph==='mustQ')f.answer(0)}ok('情報：前兩輪傷害 +20%，第三輪恢復',d[0]===24&&d[1]===24&&d[2]===20,d)}
{const f=mk({foes:[{name:'頭目',hp:1000,atk:10,seq:[1],pool:{},seq2:[2],pool2:{2:[[0,2]]},boss:1}]});f.fhp=500;f.foeTurn();ok('頭目血剩一半，換一套節奏',f.cur.swap===1&&f.atk.length===2)}
{const f=mk();f.applyCard({k:'stall',v:1});until(f,f=>f.ph==='back');until(f,f=>f.ph!=='back');ok('怪物停手一輪',f.ph==='foeEnd'&&f.skip===0,f.ph)}
{const f=mk();f.applyCard({k:'ward',v:20});ok('守護卡擋傷害，也保一次必中招',f.shield===20&&f.safe===1);until(f,f=>f.ph==='mustQ',120);f.shield=0;const h=f.hp;f.answer(1);until(f,f=>f.ph!=='mustHit');ok('答錯也不受傷',f.hp===h&&f.safe===0)}
{const f=mk({mustInfo:()=>({heal:1,to:'all'}),crew:[{role:'攻擊手',acc:1,pow:1}]});until(f,f=>f.ph==='mustQ',120);f.fhp=300;f.answer(1);until(f,f=>f.ph!=='mustHit');ok('帶回復的必中招沒擋下：怪物補 8%',f.fhp===300+Math.round(660*.08),f.fhp);ok('全體必中招也會打到隊友',f.crew[0].hp<f.crew[0].max)}
{const f=mk({crew:[{role:'攻擊手',acc:1,pow:1},{role:'治療師',acc:1,pow:1}]});f.hp=50;for(let k=0;k<4;k++){until(f,f=>f.ph==='combo'||f.ph==='mustQ',40);if(f.ph==='mustQ')f.answer(0);until(f,f=>f.ph!=='combo',40)}run(f,1);ok('隊友會自己打、治療師會補血',f.crew[0].dmg>0&&f.crew[1].heal>0,[f.crew[0].dmg,f.crew[1].heal])}
{const f=mk({cards:[{n:'連斬',k:'atk',mp:3,v:60,hits:3},...DECK.gear.slice(1,3)]});f.card(0);until(f,f=>f.ph==='cast');const h=f.fhp;run(f,1.4);ok('分三下打的卡，三下加起來一樣多',h-f.fhp===60&&f.log.filter(x=>x[0]==='hitFoe').length===3,h-f.fhp)}
{const f=mk();f.hitFoe(9999,'fin');until(f,()=>false,5);const n=f.log.filter(x=>x[0]==='end').length;ok('打贏只結算一次',f.over==='done'&&n===1)}
ok('學年對到時間',tierOf(2)==='low'&&tierOf(3)==='mid'&&tierOf(5)==='mid'&&tierOf(7)==='high');
console.log(fail?fail+' FAILED':'all '+pass+' passed');process.exit(fail?1:0);
};

// ===== rbflow =====（12-29a）節奏戰鬥接進遊戲：每一界、每個年級、每種怪都打得完，獎勵、組隊、契靈、沿用、暫停、道具、逃跑、舊存檔、減少動態
// 用法：node tests.js rbflow [flow|play|3|5|7] [界]，不給參數就全部跑
SECTIONS['rbflow']=async function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const src=fs.readFileSync(FILE,'utf8'),only=process.argv[2],one=process.argv[3];
const errs=[];let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL '+m)}else if(process.env.SHOW)console.log('ok '+m)};
const boot=before=>{const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse:before}),w=dom.window;w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};const g=w.__g,H=RBT(w);g.PTL.on=0;g.DRIVE.chest.on=false;g.FX.enc=0;g.FX.mon=99999;g.MON.elite.wild=g.MON.elite.party=0;g.PARTY.length=0;g.closeDlg();return {w,g,H,S:g.S,R:g.RB,d:w.document,$:H.$,$$:H.$$,click:H.click}};
const text=(d,h)=>{const e=d.createElement('div');e.innerHTML=h;return e.textContent.trim()};
try{
 // ---- 一、每一界、每個年級：一般怪、精英、頭目、融合怪、試煉都打得完 ----
 for(const gr of [3,5,7]){if(only&&only!==String(gr))continue;const {w,g,H,S,R,d,$,$$,click}=boot(),RING=g.SW.ring;S.grade=gr;S.lv=5;let kinds=0;
  for(const x of g.WORLDS.filter(x=>x.set&&x.foes&&x.from<=gr&&(!one||x.id===one))){const id=x.id,T=m=>`${gr} 年級 ${x.name}：${m}`;S.school='';S.contrib={};
   g.enterWorld(id);g.closeDlg();
   const names=new Set();for(let i=0;i<60&&names.size<x.foes.length-1;i++){const f=g.mkFoe();if(names.has(f.name))continue;names.add(f.name);g.startTac([f],{});
     if(names.size===1){ok($$('.b-cd').length>=3,T('準備畫面有卡牌可以選'));const e=S.exp+S.lv*1e6;await H.begin(true);const c=R.F.cards;ok(c.length===5&&c.every(c=>c.boost&&c.v>0),T('五題答對都有強化'));ok(await H.win(),T(f.name+' 打完有結算'));ok(S.exp+S.lv*1e6>e&&/經驗值/.test($('#rbp').textContent),T('打贏有經驗值'));click($('#nx'));g.closeDlg();ok(!!$('#fv')&&!H.on(),T('回到地圖'))}
     else{await H.begin();ok(R.FV[0].mv.length>=3&&R.F.fmax>=40&&R.F.fatk>0,T(f.name+' 有招式、血量和傷害'));await H.win();click($('#nx'));g.closeDlg()}kinds++}
   const nb=g.SWP[id].nb.find(z=>!g.swLocked(z)&&(g.FUSE.mon[g.fuseKey(id,z)]));
   if(nb){g.startTac([g.mkFuse(id,nb,{x:17,y:20})],{});ok($$('.b-fxb').length===3,T('融合怪有三個弱點'));await H.begin(true);ok(R.F.cards.every(c=>c.boost),T('融合怪的題目答得到'));ok(await H.win(),T('融合怪打得完'));click($('#nx'));g.closeDlg();
    const m0=S.mat.rift||0;S.eliteDay=null;S.elite=Object.assign(g.makeElite(id,nb),{w:id});g.startTac([g.eliteFoe()],{elite:1});ok(/區域精英/.test($('#rbp').textContent),T('精英的說明'));await H.begin(true);ok(await H.win(),T('精英打得完'));ok((S.mat.rift||0)>m0,T('精英答對一半以上掉裂晶'));click($('#nx'));g.closeDlg()}
   g.F.wins=9;g.startTac([g.mkFoe(true)],{boss:true});click($('#b-lit'));H.ans(true);await H.begin(true);ok(R.F.L[0].f.boss&&R.F.L[0].f.seq2&&R.F.intel===2,T('頭目血量一半會換節奏，情報答對有加成'));await H.win();click($('#nx'));ok(!!$('.res')&&S.cleared[x.set+gr],T('打贏頭目，這一層通關'));
   g.B=null;g.show('map');g.closeDlg();g.startTrial(id);ok(!$('#b-lit')&&R.T.o.trial===id,T('入門試煉開得起來'));await H.begin(true);await H.win();ok(S.school===id&&S.sk[id+':0'],T('通過試煉，學會第一招'));click($('#nx'));g.closeDlg();
   ok(S.pts>=0&&!errs.length,T('沒有錯誤 '+errs.slice(0,2)))}
  ok(one||kinds>=9,gr+' 年級一共打了 '+kinds+' 種一般怪')}
 // ---- 二、流程 ----
 if(!only||only==='flow'){const {w,g,H,S,R,d,$,$$,click}=boot();S.grade=5;S.lv=8;S.school='gear';for(let i=0;i<4;i++)S.sk['gear:'+i]={lv:1,xp:0};g.enterWorld('gear');g.closeDlg();
  const mob=()=>{let f;do f=g.mkFoe();while(f.lv>S.lv);return f},go=async(L,o={})=>{g.closeDlg();g.startTac(L||[mob()],o);return H.wait(H.on)},back=()=>{click($('#nx'));g.closeDlg()};
  // 開打後的畫面
  await go();ok(/強化|變強/.test($('#rbp').textContent)&&!!$('#b-flee'),'準備畫面有說明和逃跑');await H.begin();ok(!!$('#rbc')&&$$('.b-hc').length===5&&!!$('#rbjoy')&&!!$('#rbz'),'打鬥畫面：畫布、五張卡、搖桿、暫停');
  // 暫停、道具
  S.bag.potion=1;S.bag.ether=1;R.F.hp=20;R.F.mp=1;R.pause();ok(R.paused&&!$('#rbpause').hidden,'可以暫停');const t0=R.F.t;H.tick(10);ok(R.F.t===t0,'暫停時戰鬥停住');
  {const h=R.F.hp;click($('[data-p="pot"]'));ok(R.F.hp>=h+35&&S.bag.potion===0&&!R.paused,'喝療傷藥回血 '+(R.F.hp-h));R.pause();ok($('[data-p="pot"]').disabled,'沒有藥就不能喝');const m=R.F.mp;click($('[data-p="eth"]'));ok(R.F.mp===Math.min(10,m+5)&&S.bag.ether===0,'吞回氣丹回 5 點靈力')}
  R.pause();click($('[data-p="set"]'));{const b=$$('#rbpause .b-set button').find(b=>b.dataset.seg==='assist'&&b.dataset.v==='auto');click(b);ok(S.rb.assist==='auto'&&R.F.o.assist==='auto','打到一半也能開時機輔助');click($$('#rbpause .b-set button').find(b=>b.dataset.seg==='assist'&&b.dataset.v==='off'));click($('#rbpause [data-p="go"]'));ok(!R.paused&&!$('#rbpause .b-set'),'好了就繼續')}
  // 鍵盤：方向鍵走、空白鍵出手、數字放招
  {H.tick(60);const K=(k,t='keydown')=>w.dispatchEvent(new w.KeyboardEvent(t,{key:k,code:k===' '?'Space':/^\d$/.test(k)?'Digit'+k:k,bubbles:true}))||1;const F=R.F;while(!F.free)H.tick(1);const y=F.me.y;K('ArrowDown');H.tick(6);K('ArrowDown','keyup');ok(F.me.y>y,'方向鍵可以走');H.tick(1);F.mp=10;K('1');ok(F.queue===0||F.st.cards>0,'數字鍵可以放招');}
  await H.win();ok(!S.rb.use,'五張都沒答對，就沒有卡牌可以沿用');ok(!!$('.b-rk')&&$$('.b-stats > div').length===6,'結算有評等和六個數字');const w0=g.F.wins;back();ok(!!$('#fv'),'回到地圖');
  // 沿用上次的卡牌
  await go();await H.begin(true);await H.win();back();await go();ok(!!$('#b-use')&&/還能用 3 場/.test($('#b-use').textContent),'下一場可以沿用上次的卡牌');click($('#b-use'));ok(await H.wait(H.fight)&&!g.B.q&&R.F.cards.length===5,'一按就開打，不用再答題');await H.win();back();await go();ok(/還能用 2 場/.test($('#b-use').textContent),'用一場少一場');
  // 逃跑
  H.flee();ok(!H.on()&&!!$('#fv')&&g.F.calm>Date.now(),'逃跑回到地圖，怪物先不追');
  {S.lv=1;let f;for(let i=0;i<200;i++){f=g.mkFoe();if(f.lv>=6)break}f.lv=Math.max(f.lv,8);await go([f]);const r=w.Math.random;w.Math.random=()=>.999;click($('#b-flee'));w.Math.random=r;ok(H.on()&&$('#b-flee').disabled&&/沒有跑掉/.test($('#rbp').textContent),'等級高很多的怪可能跑不掉，要打完');ok(R.fleeP()>=.4,'最少也有四成');await H.begin();await H.lose();ok(/倒下/.test($('#rbp').textContent)&&!$('.b-rk'),'打輸有結算，沒有評等');const ex=S.exp;back();ok(!!$('.res')&&S.exp===ex,'打輸回城，不扣經驗');S.lv=8}
  // 組隊、兩隻怪、契靈
  g.PARTY.push(...g.BOTS.slice(0,3));g.enterWorld('gear');g.closeDlg();S.pets=[{id:'p1',name:'小機兵',art:'gear_robot',uid:'m5frac',w:'gear',lv:1,aff:0,evo:0}];S.petOn='p1';const pc=g.petCur&&g.petCur();
  await go([mob(),mob()]);ok(R.T.crew.length===3+(pc?1:0),'三個隊友'+(pc?'和契靈':'')+'一起上');ok(/一隻一隻上/.test($('#rbp').textContent),'兩隻怪會先講');await H.begin();{const F=R.F;ok(F.L.length===2&&F.crew.length===R.T.crew.length,'兩隻怪一起帶進來');F.fhp=0;F.fell();H.tick(60);ok(F.fi===1&&!F.over&&R.foe===R.FV[1],'第一隻倒了換第二隻上')}await H.win();ok(R.T.crew.every(c=>$('#rbp').textContent.includes(c.name)),'結算寫出每個隊友做了什麼');back();ok(g.B.team.every(m=>m.hp>0&&m.hp<=m.max),'隊友的血量帶回地圖');
  // 頭目帶小怪
  await go([g.mkFoe(true),mob()],{boss:true});await H.begin();ok(!R.F.L[0].f.boss&&R.F.L[1].f.boss,'組隊打頭目，小怪先上');await H.win();click($('#nx'));g.PARTY.length=0;S.pets=[];S.petOn='';g.show('map');g.closeDlg();g.enterWorld('gear');g.closeDlg();
  // 精英：答對不到一半沒有裂晶
  {const m0=S.mat.rift||0;S.elite=Object.assign(g.makeElite('gear','tide'),{w:'gear'});await go([g.eliteFoe()],{elite:1});await H.begin(false);await H.win();ok((S.mat.rift||0)===m0&&/沒有掉裂晶/.test($('#rbp').textContent),'精英的題目答對不到一半，沒有裂晶');back()}
  // 右手、減少動態、放寬、短題不限時
  S.hand='R';S.rb.side='L';S.calm=true;d.documentElement.classList.add('calm');await go();await H.begin();ok($('#rb').classList.contains('calm')&&$('#rb').dataset.side==='L','減少動態、換手都有帶進戰鬥');H.tick(200);await H.win();back();S.calm=false;d.documentElement.classList.remove('calm');S.hand='L';
  S.timed=true;await go();click($$('.b-cd')[0]);ok(!!$('#tmr'),'開了限時，準備題有計時條');H.ans(true);S.timed=false;H.flee();
  // 小一、小二：短題不限時、逃跑一定成功
  S.grade=2;await go([Object.assign(mob(),{lv:20})]);ok(R.fleeP()===1,'小一小二一定逃得掉');await H.begin();ok(R.F.o.free&&R.F.o.tier==='low','小一小二：短題不限時、範圍放寬');S.grade=5;await H.win();back();
  // 招式熟練、短題算進今天的題數但不算精熟度
  {const x=JSON.stringify(S.sk['gear:0']);await go();R.picks=[];R.again();click(H.card('sk:gear:0'));click($('#b-skip'));await H.begin();const i=R.F.cards.findIndex(c=>c.id==='sk:gear:0');R.F.mp=10;while(!R.F.free)H.tick(1);R.F.beats=[];R.F.queue=i;R.F.cast('seek');H.tick(40);const c0=S.day.c,ms=JSON.stringify(S.mast);R.F.ask('mustQ',9);R.F.answer(R.F.q.a);ok(S.day.c===c0+1&&JSON.stringify(S.mast)===ms,'短題算進今天的題數，不算進精熟度');await H.win();ok(JSON.stringify(S.sk['gear:0'])!==x,'戰鬥中放過的招式會變熟練');back()}
  // 鎖在戰鬥裡切頁面不會留下東西
  await go();await H.begin();g.B=null;g.show('settings');await H.sleep(120);ok(!H.on()&&!errs.length,'戰鬥中離開畫面不會出錯 '+errs.slice(0,2));ok(!!$('.b-set'),'設定頁有戰鬥設定');
  ok(!/data:image/.test(JSON.stringify(S))&&(S.rb.load||[]).length<=g.CARD.take&&JSON.stringify(S.rb).length<900,'存檔沒有多塞東西')}
 // ---- 三、舊存檔 ----
 if(!only||only==='flow'){const a=boot();a.g.show('map');const key=(src.match(/const KEY='([^']+)'/)||[])[1],o=JSON.parse(JSON.stringify(a.S));delete o.rb;Object.assign(o,{lv:12,grade:7,name:'小測',bspd:'fast',autoCmd:1,camFol:1,bzoom:1});const old={[key]:JSON.stringify(o)};
  const b=boot(w=>{for(const k in old)w.localStorage.setItem(k,old[k])});ok(!!key&&b.S.lv===12&&b.S.grade===7,'舊存檔讀得進來（Lv '+b.S.lv+'）');b.g.enterWorld('gear');b.g.closeDlg();b.g.startTac([b.g.mkFoe()],{});await b.H.begin(true);ok(await b.H.win()&&b.S.rb&&b.S.rb.assist==='off','舊存檔直接打得了新戰鬥');ok(!errs.length,'舊存檔沒有錯誤 '+errs.slice(0,2))}
 // ---- 四、真的打一場 ----
 if(!only||only==='play'){const {w,g,H,S,R,$,$$,click}=boot();
  for(const [gr,lv] of [[3,3],[5,8],[7,15]]){S.grade=gr;S.lv=lv;for(const [k,mk] of [['一般怪',()=>g.mkFoe()],['頭目',()=>g.mkFoe(true)]]){let win=0,t=0;const N=k==='頭目'?3:4;for(let i=0;i<N;i++){g.startRun('gear',[]);g.closeDlg&&g.closeDlg();let f=mk();if(k!=='頭目')for(let j=0;j<40&&f.lv>lv+1;j++)f=mk();else f.lv=lv;g.startTac([f],k==='頭目'?{boss:true}:{});await H.begin(true);t+=await H.play();win+=R.F.hp>0;if(!$('#nx')){ok(false,k+' 沒有打完');break}click($('#nx'));g.closeDlg()}
    ok(win>=N-1&&t/N<150,`${gr} 年級 ${k}：自動玩家打 ${N} 場贏 ${win} 場，平均 ${(t/N).toFixed(0)} 秒`);console.log(`  ${gr} 年級 ${k}：贏 ${win}/${N}，平均 ${(t/N).toFixed(0)} 秒`)}}
  ok(!errs.length,'沒有錯誤 '+errs.slice(0,3))}
 // ---- 五、十一界的短題、曲子 ----
 if(!only||only==='flow'){const {g,R,d}=boot();const bad=/魔物|宿敵|裂界|越界|招式|怪物|交界城/;let n0=0;
  for(const x of g.WORLDS.filter(x=>x.set&&x.foes))for(const gr of [3,5,7].filter(k=>k>=x.from)){const seen=new Set();for(let i=0;i<80;i++){const q=R.shortQ(x.id,gr),c=q.ch.map(h=>text(d,h));seen.add(q.q);if(new Set(c).size!==c.length||c.length<2||!(q.a>=0&&q.a<c.length)||/undefined|NaN/.test(q.q+c)||text(d,q.q).length>46){ok(false,`${x.name} ${gr} 年級短題壞了：${text(d,q.q)}／${c}`);break}if(bad.test(q.q)&&x.set!=='m'&&!0)ok(false,'短題有遊戲用語 '+q.q)}n0+=seen.size;ok(seen.size>=6,`${x.name} ${gr} 年級的短題有 ${seen.size} 種`)}
  console.log('  短題一共看了 '+n0+' 種');const ids=g.WORLDS.filter(x=>x.set&&x.foes).map(x=>x.id);ok(ids.every(k=>R.SONG[k])&&new Set(ids.map(k=>JSON.stringify(R.SONG[k]))).size===ids.length,'十一界各有一首不同的曲子');ok(ids.every(k=>R.RHY[k]&&fs.existsSync(DIR+'assets/bt/bg_'+k+'.webp')),'十一界各有節奏手感和背景圖')}
}catch(e){fails++;console.log('ERROR',e.stack)}
ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
console.log(fails?fails+' FAILED / '+n:'all '+n+' passed');process.exit(fails?1:0);
};

// ===== school =====（原本的 tac 段落，12-29a 改成節奏戰鬥）拜師、委託、打怪、組隊、精英、頭目、加點、學招式
SECTIONS['school']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],g=w.__g,H=RBT(w),R=H.R,click=H.click,waitFor=H.wait,sleep=H.sleep;
const out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};g.DRIVE.chest.on=false;
(async()=>{
 g.FX.step=0;g.FX.enc=0;g.FX.mon=60;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.FIELD.respawn=0.2;
 ok(!errs.length,'boot without errors '+errs.join('|'));
 ok($$('.ac.npc').length===Object.keys(g.SCHOOLS).length+1,'town shows every master + quest desk NPC');
 g.openMenu();ok($$('.menu .mgrid button').length===10,'system menu has 10 entries: '+$$('.menu .mgrid button').map(b=>b.textContent).join('、'));g.closeMenu();
 g.doAct(g.FOBJ.town.find(o=>o.sid==='gear'));ok($('.dlg')&&$('.dlg').textContent.includes('等你到冒險等級'),'master asks for Lv 2 first');g.closeDlg();
 g.S.lv=2;g.doAct(g.FOBJ.town.find(o=>o.sid==='gear'));const tb=$$('.dlg button').find(b=>b.textContent==='接受試煉');ok(!!tb,'Lv 2 master offers trial');click(tb);
 ok(H.on()&&/入門試煉/.test($('#rbp').textContent)&&$('#b-flee').textContent==='下次再說','the trial opens the card screen');H.flee();ok(!!$('#fv')&&!g.S.school,'you can come back another time');
 g.startTrial('gear');await H.lose();ok(/試煉沒過/.test($('#rbp').textContent)&&!g.S.school,'losing the trial: try again later');click($('#nx'));g.closeDlg();
 g.startTrial('gear');ok(await H.win(true),'trial can be won');ok(g.S.school==='gear'&&g.S.sk['gear:0']&&g.S.sk['gear:0'].lv===1,'joined 衡星流 and learned first skill');
 click($('#nx'));ok(!!$('#fv'),'back to town after trial');g.closeDlg();
 g.masterTalk('tide');ok($('.dlg').textContent.includes('只能拜一個師父'),'second master refuses (one school only)');g.closeDlg();
 g.show('qdesk');ok($$('[data-take]').length===g.QUESTS.filter(q=>!q.w||g.openAt(q.w)).length,'quest desk lists the quests of every open world');click($('[data-take="k_gear"]'));click($('[data-take="elite"]'));ok(g.S.quests.length===2,'took 2 quests');
 g.show('map');g.doAct(g.FOBJ.town.find(o=>o.id==='well'));g.closeDlg();
 g.show('go');click($('.isle[data-w="gear"]'));ok(!/六角|陣戰/.test($('#view').textContent),'world screen no longer talks about hex battles');click($('#enter'));g.closeDlg();
 ok(g.F.map==='gear'&&g.F.mons.length>=g.monN('gear')-3&&g.F.mons.length<=g.monN('gear'),g.F.mons.length+' visible monsters spawned');ok(g.F.mons.every(m=>/[,;]/.test(g.swTile('gear',m.x,m.y))),'monsters stand on grass');
 const m0=g.F.mons[0];ok(g.solid(m0.x,m0.y),'monster blocks the way');
 const pos=JSON.stringify(g.F.mons.map(m=>[m.x,m.y]));await sleep(400);ok(JSON.stringify(g.F.mons.map(m=>[m.x,m.y]))!==pos,'monsters wander');
 let m=g.F.mons[0];g.F.mons.forEach(x=>x.x=-9);m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.fieldAct();
 ok(await waitFor(H.on),'bumping a monster starts a battle');ok(R.X0.foes.length===1,'solo fight has 1 foe ('+R.X0.foes[0].name+' Lv '+R.X0.foes[0].lv+')');ok(!!H.card('sk:gear:0'),'your school skill is one of the cards');
 const pot0=g.S.pot;await H.win(true);ok(g.S.pot>pot0,'win gives 潛能');ok(g.S.quests.find(q=>q.id==='k_gear').p===1,'kill quest progressed');
 click($('#nx'));g.closeDlg();ok(!!$('#fv')&&g.F.wins===1,'back to field, wins=1');const left=g.F.mons.length;ok(left<=g.monN('gear')-1&&!g.F.mons.includes(m),'defeated monster removed');ok(await waitFor(()=>g.F.mons.length>left,3000),'monster respawns');
 m=g.F.mons.find(x=>!x.elite);g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.fieldAct();await waitFor(H.on);H.flee();ok(!!$('#fv')&&g.F.mons.includes(m),'fled back to field, monster still there');
 g.PARTY.push(g.BOTS[0],g.BOTS[1]);g.B.team=g.PARTY.map(b=>({b,hp:60,max:60,c:0,t:0,dmg:0,heal:0}));
 m=g.F.mons.find(x=>!x.elite);g.F.calm=0;g.F.x=m.x;g.F.y=m.y+1;g.F.busy=false;g.engage(m);await waitFor(H.on);ok(R.T.crew.length===2&&R.X0.foes.length===2,'party fight: 2 allies vs 2 foes');await H.win();click($('#nx'));g.closeDlg();g.PARTY.length=0;g.B.team=[];
 // 精英：會追人、兩科輪流、委託完成
 const e=g.spawnElite('gear','tide');e.w='gear';e.x=null;g.mapView();const em=g.F.mons.find(x=>x.elite);ok(!!em&&!!$('.ac.mon.elg'),'elite visible on map with glow');
 g.F.calm=0;g.F.x=em.x;g.F.y=em.y+1;if(g.solid(g.F.x,g.F.y))g.F.y=em.y-1;g.mapView();ok(await waitFor(H.on,3000),'elite chases and engages when adjacent');
 const uids=[];for(let i=0;i<3;i++){click($$('.b-cd').find(b=>b.getAttribute('aria-pressed')==='false'));uids.push(g.B.q.uid);H.ans(true)}ok(uids[0].slice(0,1)!==uids[1].slice(0,1)&&uids[2]==='integ','elite questions alternate worlds, the third is the 整合題: '+uids);
 await H.win();ok(g.S.quests.every(q=>q.id!=='elite'),'elite quest completed');click($('#nx'));g.closeDlg();
 g.F.wins=3;g.F.busy=false;g.doAct(g.FOBJ.gear.find(o=>o.act==='boss'));click($$('.dlg button')[0]);await waitFor(H.on);ok(R.T.o.boss&&!!$('#b-lit'),'boss fight starts with an 情報 question');click($('#b-lit'));ok(g.B.q.lit,'it is a 素養題');H.ans(true);ok($('#b-lit').disabled&&/情報到手/.test($('#b-lit').textContent),'only once');await H.win(true);click($('#nx'));ok(!!$('.res')&&g.S.cleared['m'+g.S.grade],'boss win goes to result and clears layer');g.closeDlg();
 // 加點和學招式
 g.S.pts=3;g.show('char');const hp1=g.hpMax();click($('[data-a="con"]'));ok(g.hpMax()===hp1+6&&g.S.pts===2,'根骨 +1 raises HP max by 6');
 g.S.pot=200;g.show('school');const lb=$('[data-l="1"]');ok(lb&&!lb.disabled,'can learn 飛輪擲 with 潛能');click(lb);ok(g.S.sk['gear:1'].lv===1,'learned 飛輪擲');
 g.show('skills');ok($('#view').textContent.includes('飛輪擲')&&/靈力/.test($('#view').textContent),'skills view lists learned skills');
 g.S.gem=50;g.show('shop');click($('[data-i="x_ether"]'));ok(g.S.bag.ether>=1,'buy 回氣丹');g.show('bag');ok($('#view').textContent.includes('回氣丹'),'bag shows 回氣丹');
 g.show('quests');ok($('#view').textContent.includes('流派任務'),'quests view from menu');
 ok(!errs.length,'no runtime errors '+errs.slice(0,3).join(' | '));
 console.log(out.join('\n'));console.log(fails?`${fails} FAILED`:`all ${out.length} passed`);process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.stack,errs);process.exit(1)});
};

// ===== iso25 =====
SECTIONS['iso25']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const file=FILE;
const html=fs.readFileSync(file,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;   // 這一段測的是舊功能：野外不放謎匣，免得擋在測試走的路上
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const key=(k,type='keydown')=>d.dispatchEvent(new w.KeyboardEvent(type,{key:k,code:k,bubbles:true}));
const scr=()=>g.isoPos(g.F.x,g.F.y);
const put=(x,y,dir='f')=>{g.closeDlg();g.F.x=x;g.F.y=y;g.F.dir=dir;g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.touch=null};
(async()=>{
 g.FX.enc=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 ok(!errs.length,'boot without errors '+errs.join('|'));
 g.closeDlg();
 // 畫面
 ok(!!$('.gnd')&&d.querySelector('style').textContent.includes('.gnd{position:absolute;transform:matrix(.7071'),'ground layer uses isometric matrix');
 ok($$('.wblk').length>20,'raised wall blocks drawn: '+$$('.wblk').length);
 ok($$('.ob').length>10&&$$('.ob').every(o=>o.style.bottom&&o.style.zIndex),'buildings stand on the ground with depth order');
 const p=g.isoPos(3.3,5.7),q=g.isoInv(p.x,p.y);ok(Math.abs(q.x-3.3)<1e-6&&Math.abs(q.y-5.7)<1e-6,'screen and map positions convert both ways');
 const tz=()=>+$$('.ob').find(o=>o.src.includes('c_pagoda')).style.zIndex;
 put(16,18,'f');ok(+$('#hero').style.zIndex>tz(),'hero in front of tower when south of it');
 put(16,13,'f');ok(+$('#hero').style.zIndex<tz(),'hero behind tower when north of it');
 // 鍵盤：畫面右
 put(16,18);let s0=scr(),x0=g.F.x,y0=g.F.y;key('ArrowRight');await sleep(300);key('ArrowRight','keyup');let s1=scr();
 ok(s1.x-s0.x>20&&Math.abs(s1.y-s0.y)<3,`ArrowRight moves straight right on screen (dx=${(s1.x-s0.x).toFixed(1)} dy=${(s1.y-s0.y).toFixed(1)})`);
 ok(g.F.x>x0&&g.F.y<y0,'which is diagonal on the map grid');
 ok(g.F.x%1!==0,'position is continuous, not tile steps ('+g.F.x.toFixed(2)+')');
 // 斜走
 put(16,18);s0=scr();key('ArrowUp');key('ArrowLeft');await sleep(300);key('ArrowUp','keyup');key('ArrowLeft','keyup');s1=scr();
 ok(s1.x<s0.x-5&&s1.y<s0.y-3,`Up+Left moves up-left on screen (dx=${(s1.x-s0.x).toFixed(1)} dy=${(s1.y-s0.y).toFixed(1)})`);
 const kept=scr();await sleep(150);ok(Math.abs(scr().x-kept.x)<.01,'stops when keys released');
 // 搖桿任意角度
 for(const ang of [20,75,160,250,310]){put(16,18);s0=scr();const r=ang*Math.PI/180;g.F.jv={x:Math.cos(r),y:Math.sin(r),m:1};await sleep(250);g.F.jv=null;s1=scr();
  const got=Math.atan2(s1.y-s0.y,s1.x-s0.x)*180/Math.PI;const df=Math.abs(((got-ang)%360+540)%360-180);ok(df<6&&Math.hypot(s1.x-s0.x,s1.y-s0.y)>5,`joystick at ${ang} degrees moves at ${got.toFixed(0)} degrees on screen`)}
 put(16,18);g.F.jv={x:1,y:0,m:.45};s0=scr();await sleep(300);g.F.jv=null;const slow=scr().x-s0.x;put(16,18);g.F.jv={x:1,y:0,m:1};s0=scr();await sleep(300);g.F.jv=null;const fast=scr().x-s0.x;
 ok(fast>slow*1.6,`pushing the stick further walks faster (${slow.toFixed(0)} vs ${fast.toFixed(0)} px)`);
 // 撞牆滑動、不穿牆
 put(1.2,12,'l');let bad=0;g.F.jv={x:-1,y:-.2,m:1};for(let i=0;i<20;i++){await sleep(30);if(g.hitAt(g.F.x,g.F.y))bad++}g.F.jv=null;
 ok(!bad&&g.F.x>=.79,'never walks into the west wall (x='+g.F.x.toFixed(2)+')');
 put(1,12);g.F.hold='b';const yy=g.F.y;await sleep(250);g.F.hold=null;ok(g.F.y<yy-.5,'slides north along the wall');
 // 點地面找路
 put(16,18);ok(g.tapAt(g.isoPos(12,21).x,g.isoPos(12,21).y),'tap on ground sets a path');ok(!!$('.tapm'),'tap marker shown');
 ok(await waitFor(()=>Math.hypot(g.F.x-12,g.F.y-21)<.2,5000),'walks to the tapped spot ('+g.F.x.toFixed(2)+','+g.F.y.toFixed(2)+')');
 // 點 NPC 走過去並對話
 g.S.lv=1;put(16,20);const np=g.FOBJ.town.find(o=>o.sid==='tide'),pp=g.isoPos(np.b[0],np.b[1]);ok(g.tapAt(pp.x,pp.y-20),'tap on a master');
 ok(await waitFor(()=>$('.dlg'),6000)&&$('.dlg').textContent.includes('冒險等級'),'walks over and talks to the master');g.closeDlg();
 // 推進建築門口
 put(16,18,'b');g.F.hold='b';ok(await waitFor(()=>$('#ipr'),3000)&&$('#ipr').textContent.includes('集會所')&&!!$('#fv'),'walking up to the tower asks first instead of going in');g.F.hold=null;
 click($('#ipyes'));ok(!$('#fv'),'saying yes opens 集會所');g.show('map');
 ok(!!$('#fv')&&g.F.y>=17,'came back out in front of the tower');await sleep(300);ok(!!$('#fv'),'not bounced back in');
 // 互動提示：走開自動消失、按「不要」收起、調查鈕等於按「是」
 { put(16,17,'b');g.fieldTick();ok(!!$('#ipr')&&$('#ipyes').textContent==='進入'&&!!$('#fv'),'standing at the tower door shows a prompt, nothing opens by itself');
  { const ip=$('#ipr'),css=$$('style').map(x=>x.textContent).join('');ok(ip.firstElementChild.tagName==='P'&&ip.lastElementChild.classList.contains('ipb')&&ip.querySelectorAll('.ipb button').length===2&&/\.ipr\{[^}]*flex-direction:column/.test(css),'the question is on top and the choices sit in a row underneath'); }
  await sleep(300);ok(!!$('#fv')&&!!$('#ipr'),'the prompt waits; it does not go in on its own');
  put(16,22,'b');g.fieldTick();ok(!$('#ipr'),'walking away makes the prompt disappear');
  put(16,17,'b');g.fieldTick();click($('#ipno'));ok(!$('#ipr'),'不要 closes the prompt');g.fieldTick();ok(!$('#ipr'),'and it stays closed while you stand there');
  put(16,22,'b');g.fieldTick();put(16,17,'b');g.fieldTick();ok(!!$('#ipr'),'come back later and it asks again');
  click($('#abtn'));ok(!$('#fv')&&!!$('.gtabs'),'the 調查 button answers yes');g.show('map');
  const np=g.FOBJ.town.find(o=>o.sid==='gear');put(np.b[0],np.b[1]+1,'b');g.F.bots=[];g.fieldTick();ok(!!$('#ipr')&&$('#ipr').textContent.includes(g.SCHOOLS.gear.master),'walking up to a master asks before talking');
  ok(!$('.dlg'),'no dialog opens until you say yes');click($('#ipyes'));ok(!!$('.dlg'),'yes starts the talk');g.closeDlg(); }
 // 調查
 put(20,17.6,'f');g.F.face={x:.9,y:.4};g.fieldAct();ok($('.dlg')&&$('.dlg').textContent.includes(g.F?'冒險等級':''),'investigate talks to the nearby master: '+($('.dlg')||{}).textContent);g.closeDlg();
 // 隊友跟在後面
 g.PARTY=[g.BOTS[0],g.BOTS[1]];put(16,20);g.F.hold='f';await sleep(500);g.F.hold=null;await sleep(40);
 const fol=$$('.ac.fol').map(e=>[parseFloat(e.style.left),parseFloat(e.style.top)]),hp=[parseFloat($('#hero').style.left),parseFloat($('#hero').style.top)];
 ok(fol.length===2&&fol.every(f=>f[1]<hp[1]&&Math.hypot(f[0]-hp[0],f[1]-hp[1])<160),'2 party members follow behind');g.PARTY=[];
 // 野外：碰到怪
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 ok(g.F.map==='gear'&&$$('.ac.mon[data-z="gear"]').length===g.F.mons.length&&g.F.mons.length>=g.monN('gear')-3,'gear field drawn with '+g.F.mons.length+' monsters');
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;put(5,15,'b');g.F.hold='b';
 ok(await waitFor(()=>$('#rb')),'walking into a monster starts the battle');if(g.F)g.F.hold=null;
 ok($$('.b-cd').length>=5&&!$('#b-go').disabled,'the battle opens on the card screen, and can start right away');ok(await H.begin(),'five cards and one tap start the fight');
 ok(H.R.F.me.x<H.R.F.en.x&&H.R.F.me.face===1&&H.R.F.en.face===-1,'hero on the left, foe on the right, facing each other');
 ok(!errs.length,'no errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.stack);process.exit(1)});

};

// ===== pretty =====
SECTIONS['pretty']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const file=FILE;
const html=fs.readFileSync(file,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;   // 這一段測的是舊功能：野外不放謎匣，免得擋在測試走的路上
const css=d.querySelector('style').textContent;
(async()=>{
 g.closeDlg();
 // 地面：整張畫在一張畫布上，戰鬥格子的樣式不能影響地圖
 ok(!/\.tgrid|\.tc\.|\.tu\b|hxmap/.test(css),'no styles left from the old hex battle');
 ok(!$('.tl')&&!$$('.gnd[data-z="town"] i:not(.fp):not(.gbar)').length,'map ground is not built from thousands of tiles');
 ok(!!$('#gc')&&typeof g.swDraw==='function','地面是一張跟畫面一樣大的畫布');
 // 牆：不能沾到世界頭目卡片的紫色漸層，要用像素石牆貼圖
 const wb=$$('.wblk');ok(wb.length>20&&!$$('svg.wb').length,'walls use their own class');
 ok(wb.every(s=>{const im=s.querySelectorAll('image');return im.length===3&&!s.querySelector('pattern')&&/\/side\.webp$/.test(im[0].getAttribute('href'))&&/\/side\.webp$/.test(im[1].getAttribute('href'))&&/\/top\.webp$/.test(im[2].getAttribute('href'))}),'each wall block shows the stone texture on top and both sides');
 ok(!d.querySelector('.wblk .we'),'no outline stroke on wall tops (it made seams)');
 ok(!/\.wblk[^{]*\{[^}]*gradient/.test(css),'no gradient on wall blocks');
 // 名牌：遠的不顯示
 g.closeDlg();g.F.x=2;g.F.y=30;g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();
 const npcs=$$('.ac.npc .nt');ok(npcs.length>=3,'npc name tags exist');
 ok(npcs.every(t=>t.classList.contains('off')),'far name tags are hidden');
 const m=g.FOBJ.town.find(o=>o.npc);g.F.x=m.b[0];g.F.y=m.b[1]+1;g.mapView();g.closeDlg();
 const near=$$('.ac.npc .nt').filter(t=>!t.classList.contains('off'));ok(near.length>=1,'name tag shows when you walk up');

 // 走路動作
 g.closeDlg();g.F.x=12;g.F.y=21;g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();
 const hero=$('#hero'),hi=hero.querySelector('img');
 g.F.keys.add('d');const srcs=new Set(),bobs=new Set();let wkn=0,rots=0;
 for(let i=0;i<14;i++){await sleep(34);srcs.add(hi.getAttribute('src'));bobs.add(hi.style.translate);if(hero.classList.contains('walking'))wkn++;if(hi.style.rotate)rots++}
 ok(!rots,'body does not sway left and right while walking');
 ok(!/@keyframes t?hop\{[^}]*rotate/.test(css),'others and battle steps do not sway either');
 ok(wkn>=8,'hero is marked as walking while moving');
 ok([...srcs].some(x=>/_f2\.webp/.test(x))&&[...srcs].some(x=>/_f\.webp/.test(x)),'front walk alternates two step frames');
 ok(bobs.size>=4,'body bobs up and down while walking: '+bobs.size);
 g.F.keys.clear();await sleep(200);
 ok(!hero.classList.contains('walking')&&!hi.style.translate,'bob stops when standing still');
 // 其他玩家走一格時有步伐
 g.F.bots=[{b:g.BOTS[0],x:3,y:4,d:'f',say:'x'}];g.mapView();g.closeDlg();const bt=$('.ac.bt');g.F.bots[0].x=4;g.drawActors();
 ok(bt.classList.contains('step'),'other players take a step with a hop when they move');
 ok(!$('img.ob.gate')&&g.FOBJ.town.some(o=>o.act==='gate'),'城牆開了缺口，舊城門拿掉，改用路牌打開大地圖');
 // 建築腳下有影子
 ok($$('.gnd .fp').length+$$('img.ob.iso').length>=15,'buildings and props have ground shadows or their own drawn base: '+$$('.gnd .fp').length+'+'+$$('img.ob.iso').length);

 // 每張地圖：水邊、交界、外圍、出口的路
 for(const id of ['town','gear','tide']){
  g.closeDlg();if(id==='town'){g.F.map='town';g.F.x=16;g.F.y=24;g.F.trail=[];g.mapView()}else{g.enterWorld(id);g.closeDlg()}g.closeDlg();
  const M=g.MAPS[id];
  ok([[-30,-30],[200,200],[-20,60],[80,-20]].every(([x,y])=>g.SWART[g.swG(x,y).w]),id+': 世界外面也有地面');
  if(id==='town'){const rd=[];M.forEach((r,y)=>[...r].forEach((c,x)=>{if(c==='=')rd.push([x,y])}));ok(rd.length>60&&rd.every(([x,y])=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>'=.:-'.includes((M[y+dy]||'')[x+dx]||'#')).length>=1),'town: sand avenues are joined up, no lone path pieces ('+rd.length+')')}else ok(!M.some(r=>r.includes('=')),id+': no stray path pieces inside the map');
  ok($$('#wd .wblk').length>20&&!!$('#hero')&&$$('#wd img.ob').length>=5,id+': walls, objects and the hero are on the map');
 }
 ok([39,40,41].every(y=>g.swTile('town',16,y)==='.'||g.swTile('town',16,y)==='='),'town: a road leads away from the south wall');
 // 地圖放大成大約五倍面積
 { const area=id=>g.MAPS[id].length*g.MAPS[id][0].length;
  ok(area('town')>=255*4.5,'town map is about 5x bigger ('+g.MAPS.town[0].length+'x'+g.MAPS.town.length+')');
  ok(area('gear')>=352*4.5&&area('tide')>=352*4.5,'world maps are about 5x bigger ('+g.MAPS.gear[0].length+'x'+g.MAPS.gear.length+')');
  ok(['town','gear','tide'].every(id=>g.MAPS[id].every(r=>r.length===g.MAPS[id][0].length)),'every map row has the same width');
  const sp=g.SPOT;ok(!!sp&&['start','back'].every(k=>'.:'.includes(g.MAPS.town[sp.town[k][1]][sp.town[k][0]])),'town start and return spots stand on stone');
  ok(g.SW.ring.every(id=>{const q=g.swGate(id);return q&&'.,'.includes(g.swTile(id,q[0],q[1]))&&!g.swObj(id,q[0],q[1])&&g.swDeep(id,q[0],q[1])<g.swDeep(id,...g.SW.dg[id].out)}),'world entry spot sits on the road nearest the town');
  ok(g.SW.ring.every(id=>g.monN(id)>=28&&g.monN(id)<=45),'more monsters in the bigger fields ('+g.SW.ring.map(id=>g.monN(id))+')');
  g.closeDlg();g.F.map='town';g.F.x=16;g.F.y=24;g.F.bots=[];g.F.trail=[];g.mapView();g.closeDlg();
  ok(g.F.bots.length>=10&&g.F.bots.every(b=>'.:='.includes(g.MAPS.town[b.y][b.x])&&!g.FOBJ.town.some(o=>o.b&&b.x>=o.b[0]&&b.x<o.b[0]+o.b[2]&&b.y>=o.b[1]&&b.y<o.b[1]+o.b[3])),'town has more players walking around ('+g.F.bots.length+')');
  ok(g.FOBJ.town.filter(o=>o.act==='talk').length>=8,'more people and houses to talk to in town');
  const T=g.MAPS.town,op=s=>[...s].filter(c=>c!=='#').length;ok(op(T[0])===13&&op(T[38])===13&&op(T.map(r=>r[0]).join(''))===13&&op(T.map(r=>r[32]).join(''))===13,'交界城四面城牆各開 13 格');
 }
 // 浮動搖桿（12-17b）：平常看不到，手指按住拖動才出現在按下的地方；調查鈕在右下
 { const jr=(css.match(/\.joy\{[^}]*\}/)||[''])[0],ar=(css.match(/\.abtn\{[^}]*\}/)||[''])[0];
  ok(/opacity:0/.test(jr)&&/pointer-events:none/.test(jr)&&/\.joy\.on\{opacity:1\}/.test(css),'joystick is hidden until a finger drags on the map');
  ok(/margin:calc\(var\(--joy\) \/ -2\) 0 0 calc\(var\(--joy\) \/ -2\)/.test(jr),'joystick centres on the point the finger pressed');
  ok(/width:42%/.test(css.match(/\.joy i\{[^}]*\}/)[0]),'joystick knob grows with the pad');
  ok(/right:16px/.test(ar)&&/bottom:calc\(20px \+ env\(safe-area-inset-bottom\)\)/.test(ar),'調查 button sits bottom-right');
  g.mapView();g.closeDlg();ok(!!$('#joy')&&!!$('#abtn'),'joystick and 調查 button are on the map'); }
 ok(!errs.length,'still no errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?`${fails} FAILED`:`all ${out.length} passed`);process.exit(fails?1:0);
})();

};

// ===== return =====
SECTIONS['return']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const file=FILE;
const html=fs.readFileSync(file,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;   // 這一段測的是舊功能：野外不放謎匣，免得擋在測試走的路上
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%4}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (good?q.a:q.a.slice().reverse()))click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}click($('#go'))};
const waitFor=async(fn,ms=3000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(30)}return false};
const winFight=()=>H.win();
// joystick held: hold set and never released (pointerup lost when screen changes)
const holdInto=async(x,y,dir,test)=>{g.closeDlg();g.F.bots=[];g.F.x=x;g.F.y=y;g.F.dir=dir;g.mapView();g.F.bots=[];g.F.joy=1;g.F.hold=dir;if(!await waitFor(()=>$('#ipyes')||test()))return false;if(test())return 'no prompt';click($('#ipyes'));return await waitFor(test)};
(async()=>{
 g.FX.step=0;g.FX.enc=0;g.PARTY=[];if(g.MON)g.MON.elite.wild=g.MON.elite.party=0;
 for(let round=1;round<=3;round++){
  ok((await holdInto(16,17,'b',()=>$('.gtabs')))===true,`r${round} joystick into tower asks, then opens 集會所`);
  click($('#tomap'));await sleep(400);
  ok($('#fv')&&!$('.gtabs'),`r${round} back to map stays on map (guild)`);
  ok(g.F.dir==='f'&&g.F.y===18,`r${round} turned around and stepped back from tower (y=${g.F.y},dir=${g.F.dir})`);
  ok((await holdInto(13,18,'l',()=>$('.gtabs')))===true,`r${round} joystick into stall asks, then opens 交易所`);
  click($('#tomap'));await sleep(400);ok($('#fv')&&!$('.gtabs'),`r${round} back to map stays on map (shop)`);
  ok((await holdInto(18,35,'b',()=>$('.isles')))===true,`r${round} joystick into the signpost asks, then opens world select`);
  click($('#tomap'));await sleep(400);ok($('#fv')&&!$('.isles'),`r${round} back to map stays on map (gate)`);
  ok(g.F.dir==='f'&&g.F.y>=34,`r${round} stepped back from the signpost (y=${g.F.y})`);
  // world screen back button
  g.F.x=18;g.F.y=35;g.F.dir='b';g.mapView();g.F.hold='b';g.F.joy=1;await waitFor(()=>$('#ipyes'));if($('#ipyes'))click($('#ipyes'));await waitFor(()=>$('.isles'));
  click($('.isle[data-w="gear"]'));click($('#bk'));await sleep(300);
  ok(!$('#fv')||!$('.isles'),`r${round} world screen back does not bounce`);
  if(!$('.isles'))click($('#tomap')||{dispatchEvent(){}});
  // enter gear
  g.show('go');click($('.isle[data-w="'+(round===2?'tide':'gear')+'"]'));click($('#enter'));g.closeDlg();
  const wid=g.F.map;ok(wid!=='town',`r${round} entered ${wid}`);
  // battle and return
  // hold the joystick into a visible monster: battle, then return must not bounce
  const mon=g.F.mons[0];g.F.mons.forEach(m=>{if(m!==mon)m.x=-9});mon.x=5;mon.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.F.hold='b';g.F.joy=1;
  ok(await waitFor(()=>$('#rb')),`r${round} joystick into monster starts battle`);
  ok(await winFight(),`r${round} won fight`);const px=g.F.x,py=g.F.y;
  click($('#nx'));await sleep(400);
  ok($('#fv')&&!$('#rb')&&g.F.x===px&&g.F.y===py,`r${round} back to same spot after battle, no bounce ${[g.F.x,px,g.F.y,py,g.F.map]}`);
  // flee
  g.closeDlg();const m2=g.F.mons.find(m=>!m.elite);g.F.mons.forEach(m=>{if(m!==m2)m.x=-9});m2.x=5;m2.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.F.hold='b';g.F.joy=1;
  if(await waitFor(()=>$('#rb'))){H.flee();await sleep(400);ok($('#fv')&&!$('#rb'),`r${round} flee back to map stays`)}
  else ok(false,`r${round} second battle`);
  const MN=g.FIELD.per;g.F.mons.length=0;g.FIELD.per=0;
  // walk out the bottom while still holding
  g.closeDlg();{const p=g.SWP[wid],t=g.SWP.town,m=[t.ox+16,t.oy+19],c=g.SW.zc[wid].filter(([x,y])=>g.swTile(wid,x,y)===','&&!g.swObj(wid,x,y)).sort((a,b)=>Math.hypot(a[0]+p.ox-m[0],a[1]+p.oy-m[1])-Math.hypot(b[0]+p.ox-m[0],b[1]+p.oy-m[1]))[0];g.swTravel(wid,...c);ok(g.goTo(t.ox+16-p.ox,(wid==='tide'?t.oy+37:t.oy+1)-p.oy),`r${round} 從${wid}靠城的路口點城裡，找得到路`)}
  {const fv=$('#fv');ok(await waitFor(()=>g.F.map==='town',9000),`r${round} 從${wid}一路走進交界城`);ok($('#fv')===fv&&!$('.res')&&!$('.dlg'),`r${round} 走過去沒有換頁、沒有對話框`);ok(!!$('.trip')&&/打贏 1 場/.test($('.trip').textContent),`r${round} 這一趟的成果用小卡顯示：${($('.trip')||{}).textContent}`);g.stopMove&&g.stopMove();g.F.path=[];g.F.joy=0;g.F.hold=null}
  await sleep(400);g.FIELD.per=MN;
  ok($("#fv")&&g.F.map==="town"&&!$(".isles"),`r${round} back in town, not bounced into world select (${g.F.map} x=${g.F.x},y=${g.F.y} rows=${g.MAPS[g.F.map].length})`);
 }
 ok(!errs.length,'no errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.stack);process.exit(1)});

};

// ===== drives =====
// 八大驅動力：界核修補、成就牆、招式符紋、圖鑑、同伴求援、裂隙潮、謎匣、界燈與裂痕回流
SECTIONS['drives']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%q.ch.length}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (good?q.a:q.a.slice().reverse()))click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}click($('#go'))};
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const cell=(x,y)=>$(`.tc[data-x="${x}"][data-y="${y}"]`);
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
(async()=>{
 await sleep(300);g.closeDlg();g.S.grade=5;
 const S=g.S,D=g.DRIVE,day=g.dayNow();
 // 大廳四張卡
 g.show('guild');ok(!!$('.card2.core')&&!!$('#surge')&&!!$('.card2.help')&&!!$('.card2.lamp'),'guild shows 界核修補、裂隙潮、同伴求援、界燈 cards');
 ok(!!$('[data-core="gear"]')&&!!$('[data-core="tide"]'),'core progress for 齒輪界 and 潮港界');
 ok($('.card2.core').textContent.includes('模擬'),'core card says other players are simulated');
 // 界核：答對一題補一塊、四段共鳴
 const n0=g.coreS().n.gear||0,p0=g.corePct('gear');
 // 同伴求援（也順便驗證答對會修補界核、點亮界燈）
 click($('#helpgo'));ok(!!$('#pa')&&$('.where').textContent.includes('同伴求援')&&$('.where').textContent.includes('電腦控制'),'help request opens a quiz screen with the bot labelled 電腦控制');
 const hr=g.B.o;click($('#pa'));ok(g.B.q&&g.B.q.uid===hr.u.id,'help question comes from the unit the bot is stuck on');
 ans(false);ok($('#panel').textContent.includes('沒解出來')&&!!$('#pa'),'wrong answer lets you try again');click($('#pa'));
 const wid=hr.wid,c0=g.coreS().n[wid]||0;ans(true);
 ok(S.aid===D.help.pts&&S.aidN===1,'right answer gives 援助點');
 ok((g.coreS().n[wid]||0)===c0+1&&S.coreAll>=1,'right answer repairs one piece of that world core');
 ok(g.lampS().last===day&&g.lampS().streak===1,'first right answer of the day lights the 界燈');
 click($('#pback'));ok(!!$('.card2.help')&&$('.card2.help').textContent.includes('已經回應'),'back in guild, help card shows it was answered');
 ok($('#feed').textContent.includes('謝謝'),'bot thanks you in the lobby feed');
 g.coreS().n.gear=400;ok(g.corePct('gear')===100&&g.coreLv('gear')===4,'core 100% gives 4 resonance steps');g.coreS().n.gear=n0;ok(g.corePct('gear')===p0,'core percent comes back down when reset');
 // 界燈：護燈
 const L=g.lampS();L.last=day-3;L.streak=5;L.guard=2;g.lampTouch();ok(L.streak===6&&L.guard===0,'two missed days use two 護燈 and keep the streak');
 L.last=day-4;L.guard=2;g.lampTouch();ok(L.streak===1&&L.best>=6,'missing more days than 護燈 restarts the streak but keeps the best record');
 // 裂痕回流
 const U=g.UNITS.m5[0];S.mast[U.id]={c:3,t:3,streak:3,last:Date.now()-8*864e5};
 ok(g.cracked().some(c=>c.u.id===U.id),'unit unpractised for 8 days shows a crack');
 g.show('report');ok(!!$(`[data-crack="${U.id}"]`)&&$('.card2.crack').textContent.includes('不會被扣'),'report lists the crack and says mastery is not reduced');
 g.pzStart('help',{wid:'gear',bot:g.BOTS[0],u:U,k:-1});click($('#pa'));ans(true);
 ok(!g.crackOf(S.mast[U.id])&&S.mast[U.id].streak===4,'answering that unit right repairs the crack');g.pzQuit();
 // 成就牆
 g.show('ach');const done0=$$('.card2.ach.done').length;ok($$('.card2.ach').length===g.ACH.length,'achievement wall lists '+g.ACH.length+' achievements');
 ok(S.ach.aid3===undefined&&S.ach.q10===undefined,'achievements start locked');
 S.mast.fake={c:12,t:12,streak:0,last:Date.now()};const gem0=S.gem;const got=g.achCheck();
 ok(got.some(a=>a.id==='q10')&&S.gem===gem0+2*got.length,'reaching 10 right answers unlocks 初次出手 and gives 2 界晶 each');
 delete S.mast.fake;g.show('ach');ok($$('.card2.ach.done').length>done0,'achievement shown as done');
 // 招式符紋
 S.school='gear';S.sk['gear:0']={lv:1,xp:0};S.sk['gear:1']={lv:1,xp:0};S.runes={};S.slot={};
 g.show('skills');ok(!!$('[data-rs="gear:1"]')&&$$('[data-rs="gear:1"] option').length===1,'each skill has a rune slot (empty bag shows only 不裝)');
 g.runeGive('reach');g.runeGive('thrift');g.show('skills');
 const sel=$('[data-rs="gear:1"]');sel.value='reach';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
 let sk=g.mySkills().find(x=>x.i===1);ok(S.slot['gear:1']==='reach'&&sk.r===4,'遠射符紋 adds 1 range to 飛輪擲 (3 → 4)');
 ok(g.runeFree('reach','gear:0')===0&&!$$('[data-rs="gear:0"] option').some(o=>o.value==='reach'),'one rune can only sit on one skill at a time');
 const sel2=$('[data-rs="gear:0"]');sel2.value='thrift';sel2.dispatchEvent(new w.Event('change',{bubbles:true}));
 sk=g.mySkills().find(x=>x.i===0);ok(sk.mp===2&&$('#view').textContent.includes('省靈符紋'),'省靈符紋 lowers 穿點劍 mana from 3 to 2');
 S.runes.power=1;S.slot['gear:0']='power';ok(g.mySkills().find(x=>x.i===0).pow===1.875,'強擊符紋 raises power by 25%');
 // 圖鑑
 S.mdex={};let msg=g.mdexAdd({name:'螺絲蟲'},'gear');ok(msg.includes('★')&&g.starsOf(1)===1&&g.starsOf(5)===2&&g.starsOf(15)===3,'monster dex stars at 1/5/15 kills');
 g.show('dex');ok(!$('[data-dex="螺絲蟲"]').classList.contains('unk')&&$('[data-dex="半塊兵"]').classList.contains('unk'),'dex shows met monsters and hides unmet ones');
 ok($('#view').textContent.includes('符紋收藏')&&$('#view').textContent.includes('故事殘頁'),'dex page also shows runes and story pages');
 // 選單
 g.show('map');g.closeDlg();g.openMenu();ok($$('.menu .mgrid button').some(b=>b.textContent.includes('成就牆'))&&$$('.menu .mgrid button').some(b=>b.textContent.includes('圖鑑')),'system menu has 成就牆 and 圖鑑');g.closeMenu();
 // 謎匣
 g.enterWorld('gear');g.closeDlg();ok(!!g.F.chest&&!!$('.ac.chest'),'a 謎匣 appears on the field map');ok($('#hud').textContent.includes('謎匣'),'HUD mentions the chest');
 D.chest.odds=[['rune',1]];const r0=Object.values(S.runes).reduce((a,b)=>a+b,0);
 g.openChest();ok(g.B.mode==='pz'&&!!$('#pa')&&$('.where').textContent.includes('謎匣'),'bumping the chest opens the chest quiz');
 ok(!!$('.pzart.chest .pzbox .pzbase')&&!!$('.pzart.chest .pzlid')&&!$('.pzart.chest.open'),'chest screen: sealed chest (lid and body) in the middle');ok($('#pa').classList.contains('pzgo')&&!!$('#pa .lk'),'unlock button looks like a key/lock');
 const pick=good=>{const q=g.B.q;if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%q.ch.length}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (good?q.a:q.a.slice().reverse()))click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}};
 click($('#pa'));ok($('#panel').classList.contains('seal')&&!!$('#panel .qh .lk')&&$('#panel .qh').textContent.includes('謎匣封印'),'chest question is shown as a lock seal');
 pick(false);ok($('.pzart.chest').classList.contains('shake'),'wrong answer shakes the chest right away');click($('#go'));
 ok($('#panel').textContent.includes('還在原地')&&!!g.F.chest,'wrong answer keeps the chest');ok($('.pzart.chest.shake')&&!!$('.pzclk')&&!$('.pzbeam'),'after a wrong answer the lock rattles and the chest stays shut');ok(!$('#panel').classList.contains('seal'),'seal look only while asking');
 click($('#pa'));pick(true);ok($('.pzart.chest').classList.contains('glint'),'right answer makes the chest glow first');click($('#go'));
 ok(S.chests===1&&Object.values(S.runes).reduce((a,b)=>a+b,0)===r0+1&&!g.F.chest,'right answer opens it: got a rune, chest gone');
 ok(!!$('.pzart.chest.open .pzlid')&&!!$('.pzbeam')&&$$('.pzsp i').length===10,'opened chest: lid up, light beam, burst of sparks');ok(($('.pzloot').getAttribute('src')||'').includes('rn_'),'the rune pops out of the chest');ok($('#panel').textContent.includes('封印解開'),'text says the seal broke');
 {const html=d.documentElement.innerHTML;ok(html.includes('.pzart.chest.open .pzlid{transform:translate(-4%,-30%) rotate(-16deg)')&&html.includes('.pzart .pzloot{position:absolute;left:50%;top:-56%'),'still frame of the opened chest is the end pose (works with animations off)');
 ok(html.includes('@media (prefers-reduced-motion:reduce){*{animation:none!important')&&html.includes('html.calm *,html.calm *::before,html.calm *::after{animation:none!important'),'reduce-motion: device setting and game setting both turn animations off')}
 click($('#pback'));ok(!!$('#fv')&&g.B&&g.B.mode==='run','back on the field with the run kept');ok(!$('.ac.chest[data-z="gear"]'),'opened chest removed from map');
 g.F.chestAt=0;g.monTick();ok(!!g.F.chest,'a new chest appears later');
 D.chest.odds=[['page',1]];g.F.x=g.F.chest.x;g.F.y=g.F.chest.y;g.F.calm=0;g.F.busy=false;g.F.chestLock=0;g.fieldTick();ok(g.B.mode!=='pz'&&!!$('#ipr')&&$('#ipr').textContent.includes('謎匣'),'walking onto a chest asks first');click($('#ipyes'));ok(g.B.mode==='pz','saying yes opens it');
 click($('#pa'));ans(true);ok(S.pages.length===1&&$('#panel').textContent.includes('故事殘頁'),'chest can hold a story page');click($('#pback'));
 // 減少動態
 g.show('settings');ok(!!$('#calm')&&!$('#calm').checked,'settings has a 減少動態 switch');$('#calm').checked=true;$('#calm').dispatchEvent(new w.Event('change'));ok(S.calm===true&&d.documentElement.classList.contains('calm'),'turning it on calms the page');$('#calm').checked=false;$('#calm').dispatchEvent(new w.Event('change'));ok(!d.documentElement.classList.contains('calm'),'turning it off brings animations back');
 // 裂隙潮
 S.surgeDemo=0;const before=g.surgeOn();g.show('settings');click($('#sdemo'));ok(g.surgeOn()&&$('#sdemo').textContent.includes('進行中'),'settings can start a 10-minute 裂隙潮 demo (it was '+(before?'already on':'off')+')');
 g.show('guild');ok($('#surge').classList.contains('on')&&$('#surge').textContent.includes('×3'),'guild shows the surge is on with ×3 elites');
 // 裂隙潮的精英掉稀有符紋
 D.surge.rune=1;S.runes.leech=0;S.eliteDay=null;g.enterWorld('gear');g.closeDlg();
 const e=g.spawnElite('gear','tide');e.w='gear';e.x=null;g.mapView();g.closeDlg();const em=g.F.mons.find(x=>x.elite);
 g.F.calm=0;g.F.busy=false;g.engage(em);ok(await waitFor(()=>$('#rb'),3000),'elite fight starts');
 await H.win(true);
 ok(!!$('#nx')&&S.runes.leech===1&&$('#rbp').textContent.includes('回生符紋'),'surge elite drops the rare 回生符紋');click($('#nx'));
 // 打一般怪：圖鑑和擊倒數
 const k0=S.kills||0,m=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.engage(m);await waitFor(()=>$('#rb'));
 const mf=H.R.T.list[0];await H.win();
 ok(!!$('#nx')&&S.kills===k0+1&&!!S.mdex[mf.name],'beating a monster records it in the dex');click($('#nx'));
 ok(errs.length===0,'no errors '+JSON.stringify(errs));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.stack,JSON.stringify(errs));process.exit(1)});
};

// ===== newart =====
// 使用者提供的素材：戰場地磚、齒輪＋潮港精英、成就徽章、援助點、界燈、謎匣、界核、四種符紋、三位 NPC
SECTIONS['newart']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const has=n=>fs.existsSync(DIR+'assets/'+n+'.webp'),src=el=>el?el.getAttribute('src')||el.getAttribute('href')||'':'';
(async()=>{
 const A=g.ART;
 ok([A.icon.core,A.icon.lamp,A.icon.aid,A.icon.chest,...Object.values(A.icon.medal),...Object.values(A.rune),'spr/npc_gear','spr/npc_tide'].every(has),'icon, rune and NPC pictures in assets/');
 ok(A.elite['gear+tide']==='el_hermit'&&[0,1,2].every(i=>has('el_hermit_'+i)),'gear + tide elite has its own 3-frame art');
 ok(Object.keys(g.RUNES).every(id=>A.rune[id]),'every rune has an icon');
 // 精英：平常、血量剩三分之一
 {const f={elite:1,e:{a:'tide',b:'gear'}};ok(g.RB.artOf(f,1)==='el_hermit_0','elite normal frame');ok(g.RB.artOf(f,.3)==='el_hermit_2','elite cracked frame when it is low');ok(g.RB.artOf({art:'tide_crab'},1)==='tide_crab','plain monsters keep their own art')}
 // 主城 NPC
 g.show('map');g.closeDlg&&g.closeDlg();
 const ns=$$('.ac.npc img').map(src);ok(ns.length>=12&&ns.every(s=>/^assets\/npc_\w+\.webp$/.test(s)&&fs.existsSync(DIR+s))&&new Set(ns).size===ns.length,'town NPCs use the new pictures: '+ns.length);
 ok($$('.ac.npc img').every(i=>!/hue-rotate/.test(i.getAttribute('style')||'')),'NPC pictures are not recoloured');
 // 集會所：界核、援助點、界燈
 g.show('guild');ok(src($('.card2.core h3 img')).endsWith('i_core.webp')&&src($('.card2.help h3 img')).endsWith('i_aid.webp')&&src($('.card2.lamp h3 img')).endsWith('i_lamp.webp'),'hall cards show 界核, 援助點, 界燈 icons');
 // 成就牆：銅銀金徽章，沒達成的是灰的
 g.S.ach={};g.show('ach');const md=$$('.card2.ach .medal');
 ok(md.length===g.ACH.length&&md.every(m=>m.classList.contains('off')),'one medal per achievement, grey until earned');
 ok(['i_medal_b','i_medal_s','i_medal_g'].every(n=>md.some(m=>src(m).endsWith(n+'.webp'))),'bronze, silver and gold medals all used');
 g.S.ach={q10:g.dayNow()};g.show('ach');ok(!$('.card2.ach[data-ach="q10"] .medal').classList.contains('off'),'earned medal lights up');
 // 符紋
 g.show('dex');ok($$('.rico').length===4&&$$('.rico').every(i=>/rn_/.test(src(i))),'rune collection shows 4 rune icons');
 g.show('skills');ok($$('.rico').length===4,'rune bag shows the rune icons');
 g.show('char');ok($$('.dico.sm').length===2,'character page shows 援助點 and 界燈 icons');
 // 謎匣
 g.pzStart('chest',{wid:'gear'});ok(src($('.pzart img')).endsWith('i_chest.webp')&&!$('.pzart svg'),'chest quiz shows the chest picture');
 ok(!errs.length,'no runtime errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== worldmap =====
// 出征大地圖（六邊形立體地塊、每個世界一塊地貌、一格比角色大）和戰鬥題目的熱血字體
SECTIONS['worldmap']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
(async()=>{
 await sleep(300);g.closeDlg();g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.S.grade=5;
 g.show('go');
 ok(!!$('.isles.wmap svg'),'world select is one big hex map');
 const tiles=$$('.wmap image.hx'),hs=tiles.map(i=>i.getAttribute('href'));
 ok(tiles.length>=150,'map is made of hex tiles ('+tiles.length+')');
 ok(new Set(hs.filter(h=>/hx_\w+\.webp$/.test(h))).size>=12&&hs.some(h=>/_h\.webp$/.test(h))&&hs.some(h=>/_r\.webp$/.test(h))&&hs.some(h=>/_g\.webp$/.test(h)),'every world uses its own ground, high ground and rock tiles');
 const ids=$$('.wmap .isle').map(e=>e.getAttribute('data-w'));
 ok(g.WORLDS.every(x=>ids.includes(x.id))&&ids.includes('novice')&&!!$('.wmap .wcity'),'every world, 萌芽村 and the city have their own area');
 ok($$('.wmap .isle').every(e=>e.querySelectorAll('polygon').length>=3),'every area covers several hexes');
 ok($$('.wmap .isle:not(.lock)').map(e=>e.getAttribute('data-w')).sort().join()===g.WORLDS.filter(x=>x.set&&x.foes&&x.from<=5).map(x=>x.id).sort().join(),'grade 5: exactly the worlds that open by grade 5 are open');
 const labs=$$('.wmap .wlab .n').map(t=>t.textContent);ok(labs.includes('齒輪界')&&labs.includes('潮港界')&&labs.includes(g.GAME?g.GAME.city:'交界城')||labs.length>=13,'areas are named on the map');
 // 一格比角色大
 const S2=2*g.WMAP.s,ws=$$('.wmap image.wlm').filter(i=>!/b_gate/.test(i.getAttribute('href')));
 ok(ws.length>=12&&ws.every(i=>+i.getAttribute('height')<S2),'every character on the map is shorter than one hex ('+(ws[0]&&ws[0].getAttribute('height'))+' < '+S2+')');
 ok(!!$('.wmap image.wlm.me'),'you stand on the city');
 // 點地貌
 click($('.wmap .isle[data-w="tech"]'));await sleep(10);ok(!$('#enter')&&!!$('.wmap'),'locked area stays on the map');ok(!!$('.toast')&&$('.toast').textContent.includes('還沒開放'),'locked area says it is not open yet');
 $$('.wmap .isle[data-w="tide"]')[0].dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));ok(!!$('#enter')&&$('#view').textContent.includes('潮港界'),'Enter on an open area opens that world');
 g.show('go');click($('.wmap .wcity'));ok(!!$('#fv')&&g.F.map==='town','tapping the city goes back to town');
 // 滿屏地圖＋懸浮說明
 g.S.wmHelp=undefined;g.show('go');
 const css0=$$('style').map(x=>x.textContent).join('');
 ok(!!$('#wmv')&&!$('#view')&&!$('.top')&&/\.wmv\{[^}]*flex:1/.test(css0)&&/\.isles\.wmap\{[^}]*position:absolute;inset:0/.test(css0),'world map fills the whole screen (no page around it)');
 ok(/\.wmbar\{[^}]*position:absolute/.test(css0)&&/\.wmhelp\{[^}]*position:absolute/.test(css0)&&/\.wmhb\{[^}]*position:absolute/.test(css0),'top bar, help and help button float over the map');
 ok(!$('#wmhelp').hidden&&$('#wmhb').hidden&&$('#wmhelp').textContent.includes('拖曳')&&!!$('#wmhelp .chap'),'help floats open the first time, with the how-to and the chapter');
 click($('#wmx'));ok($('#wmhelp').hidden&&!$('#wmhb').hidden&&$('#wmhb').textContent.includes('說明')&&$('#wmhb').getAttribute('aria-expanded')==='false','收起 shrinks the help into a 說明 button');
 ok(g.S.wmHelp===0,'closed help is remembered');g.show('go');ok($('#wmhelp').hidden&&!$('#wmhb').hidden,'help stays closed next time');
 click($('#wmhb'));ok(!$('#wmhelp').hidden&&$('#wmhb').hidden&&g.S.wmHelp===1,'說明 button opens the help again');
 g.S.wmHelp=0;g.S.eliteDay=null;g.spawnElite('tide','gear');g.show('go');ok(!!$('#wmhb.alert i'),'help button gets a dot when a regional elite is out');click($('#wmhb'));ok(!!$('#wmhelp .elcard'),'elite card is inside the help');
 g.S.eliteDay=null;g.show('go');click($('#tomap'));ok(!!$('#fv'),'回到地圖 button on the world map still works');
 // 滑鼠拖曳
 g.show('go');const bx=$('#wmap'),pe=(t,x,y)=>{const e=new w.MouseEvent(t,{clientX:x,clientY:y,bubbles:true,button:0});Object.defineProperty(e,'pointerType',{value:'mouse'});return e};
 const isle=$('.wmap .isle[data-w="gear"]');bx.scrollLeft=200;bx.scrollTop=200;isle.dispatchEvent(pe('pointerdown',100,100));bx.dispatchEvent(pe('pointermove',60,70));bx.dispatchEvent(pe('pointerup',60,70));click(isle);await sleep(10);
 ok(!$('#enter')&&!!$('#wmap'),'mouse drag over a world does not open it');
 w.PointerEvent=w.PointerEvent||class extends w.MouseEvent{constructor(t,o={}){super(t,o);this.pointerId=o.pointerId;this.pointerType=o.pointerType}};const tp=(type,el,x,y,id)=>el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:id,button:0,pointerType:'touch'}));
 ok(/\.isles\.wmap\{[^}]*touch-action:none/.test(css0),'the browser leaves finger gestures on the map to the game');
 g.show('go');const wb=$('#wmap'),sv=wb.querySelector('svg'),wz0=g.zoomOf().w,w0=+sv.getAttribute('width'),gi=$('.wmap .isle[data-w="gear"]');
 tp('pointerdown',gi,200,300,41);tp('pointerdown',gi,260,300,42);tp('pointermove',gi,140,300,41);tp('pointermove',gi,320,300,42);tp('pointerup',gi,140,300,41);tp('pointerup',gi,320,300,42);click(gi);await sleep(10);
 const wz1=g.zoomOf().w;ok(wz1>wz0*2&&+sv.getAttribute('width')>w0*2,'two fingers spread apart zoom the world map in ('+wz0+' → '+wz1.toFixed(2)+')');
 ok(!$('#enter')&&!!$('#wmap'),'pinching over a world does not open it');
 for(let i=0;i<6;i++){tp('pointerdown',wb,200,300,51);tp('pointerdown',wb,260,300,52);tp('pointermove',wb,40,300,51);tp('pointermove',wb,420,300,52);tp('pointerup',wb,40,300,51);tp('pointerup',wb,420,300,52)}
 ok(Math.abs(g.zoomOf().w-g.WMAP.zoom[1])<1e-6,'world map stops at the largest zoom');
 wb.dispatchEvent(new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:400,ctrlKey:true,clientX:100,clientY:100}));ok(g.zoomOf().w<g.WMAP.zoom[1],'Ctrl + wheel zooms the world map out on a computer');
 g.wmZoom(wb,1,0,0);await sleep(350);tp('pointerdown',gi,200,300,61);tp('pointerup',gi,200,300,61);click(gi);ok(!!$('#enter'),'a plain tap still opens the world');
 g.show('go');g.wmZoom($('#wmap'),1.5,0,0);g.show('go');ok(Math.abs(g.zoomOf().w-1.5)<1e-6&&+$('#wmap svg').getAttribute('width')>+$('#wmap svg').getAttribute('viewBox').split(' ')[2]*1.4,'zoom level is kept when coming back to the map ('+g.zoomOf().w+')');g.wmZoom($('#wmap'),1,0,0);
 // 戰鬥題目
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#rb')),'battle starts');if(g.F)g.F.hold=null;
 click($$('.b-cd')[0]);ok(!!g.B.q&&!!$('#rbsheet #panel .q')&&!!$('#b-skip'),'tapping a card opens its question, with a skip button');
 {const css=$$('style').map(x=>x.textContent).join('');ok(!/\.q\{[^}]*(skew|italic|text-stroke)/.test(css),'question text itself stays upright and easy to read')}
 ok(!errs.length,'no runtime errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== life =====
// 題目改成生活情境：數學題從題目文字自己算一次答案，確認跟遊戲的答案一樣；英語題都要有中文的生活情境
SECTIONS['life']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const plain=h=>h.replace(/<span class="fr"><b>(\d+)<\/b><i>(\d+)<\/i><\/span>/g,' $1/$2 ').replace(/<[^>]+>/g,' ').replace(/−/g,'-');
const nums=t=>(t.replace(/\d+\/\d+/g,' ').match(/-?\d+(\.\d+)?/g)||[]).map(Number);
const near=(a,b)=>Math.abs(a-b)<1e-9;
const G=(a,b)=>b?G(b,a%b):a,L=(a,b)=>a/G(a,b)*b;
const evalX=(e,x)=>Function('return '+e.replace(/<[^>]+>/g,'').replace(/−/g,'-').replace(/(\d)x/g,'$1*x').replace(/x/g,'('+x+')'))();
const N=150,bad={},check=(id,c,why)=>{if(!c)(bad[id]=bad[id]||[]).push(why)};
const ver={
 m3mul:(q,t,n)=>near(n[0]*n[1],q.a),
 m3dec:(q,t,n)=>near(t.includes('還剩')?n[0]-n[1]:n[0]+n[1],q.a),
 m3len:(q,t,n)=>q.a===n[0]*10+n[1],
 m3div:(q,t,n)=>{const c=plain(q.ch[q.a]);return c.startsWith(Math.floor(n[0]/n[1])+' ')&&c.includes('剩 '+(n[0]%n[1])+' ')},
 m5lcm:(q,t,n)=>q.a===(t.includes('最少')?L(n[0],n[1]):G(n[0],n[1])),
 m5area:(q,t,n)=>near(q.a,t.includes('三角形')?n[0]*n[1]/2:t.includes('平行四邊形')?n[0]*n[1]:(n[0]+n[1])*n[2]/2),
 m5dec:(q,t,n)=>near(q.a,n[0]*n[1]),
 m5vol:(q,t,n)=>q.a===(t.includes('小積木')?n[1]**3:n[0]*n[1]*n[2]),
 m7int:(q,t,n)=>{const [x,y,z]=n.slice(-3);return t.includes('攝影機')?near(q.a,(y-x)/z):q.a===x+y*z},
 m7eq:(q,t,n)=>{const [b,a,d,c]=n.length===4?n:[0,...n];return a*q.a+b===c*q.a+d&&q.a>0},
 m7ratio:(q,t,n)=>t.includes('比例尺')?q.a===n[0]*n[2]/100:q.a===n[2]/n[1]*n[0],
 m7abs:(q,t,n)=>t.includes('捷運站')?q.a===Math.abs(n[1])+Math.abs(n[3]):q.a===n[n.length-1]-n[n.length-2],
 m7alg:(q,t,n)=>{const b=t.includes('折')?-n[0]:n[0],a=n[1],c=n[2];return [3,7,10].every(x=>near(evalX(q.ch[q.a],x),a*(x+b)-c*x))&&c<a},
 m3frac:(q,t)=>{const f=(t.match(/\d+\/\d+/g)||[]).map(x=>x.split('/').map(Number));const [[a,d],[b]]=[f[0],f[1]];const v=t.includes('還剩')?a-b:a+b;const c=plain(q.ch[q.a]).trim().split(/\s+/).join('');const want=v%d===0?String(v/d):null;return f.length===2&&(want?c===want||c===(v/d)+'':(()=>{const m=c.match(/(\d+)\/(\d+)/);const w=c.match(/^(\d+)又/);const val=(w?+w[1]:0)+(m?m[1]/m[2]:0);return near(val,v/d)})())},
 m5frac:(q,t)=>{const f=(t.match(/\d+\/\d+/g)||[]).map(x=>x.split('/').map(Number));const v=t.includes('還剩')||t.includes('還要')?f[0][0]/f[0][1]-f[1][0]/f[1][1]:f[0][0]/f[0][1]+f[1][0]/f[1][1];const c=plain(q.ch[q.a]).replace(/\s+/g,'');const m=c.match(/(\d+)\/(\d+)/),wh=c.match(/^(\d+)又/);const val=m?(wh?+wh[1]:0)+m[1]/m[2]:+c;return near(val,v)}
};
const bare=/^[\s\d.+\-×÷()=？x:|\/]*$/;
for(const k of ['m3','m5','m7'])for(const u of g.UNITS[k]){let kinds=new Set();for(let i=0;i<N;i++){const q=u.gen(),t=plain(q.q),n=nums(t);kinds.add(t.replace(/-?\d+(\.\d+)?/g,'#'));
  check(u.id,!/=\s*？/.test(t)&&!bare.test(t),'bare formula: '+t);
  check(u.id,(t.match(/[一-鿿]/g)||[]).length>=12,'too short to be a story: '+t);
  check(u.id,!/齒輪|晶石|嗶嗶|機油|萬嶺界/.test(t),'game-world wording instead of daily life: '+t);
  if(ver[u.id])check(u.id,ver[u.id](q,t,n),'answer does not match the story: '+t+' => '+JSON.stringify(q.a));
  check(u.id,!/undefined|NaN/.test(q.q+(q.ex||'')+JSON.stringify(q.ch||'')),'undefined text');}
 ok(!bad[u.id],u.id+' '+u.name+'：生活情境、答案從題目算得出來（'+kinds.size+' 種題型）'+(bad[u.id]?' — '+bad[u.id].slice(0,2).join(' | '):''));
 ok(!!ver[u.id],u.id+' has an independent answer check')}
for(const k of ['e3','e5','e7'])for(const u of g.UNITS[k]){const scene=new Set();let short=[];for(let i=0;i<60;i++){const q=u.gen(),t=plain(q.q);scene.add(t);const zh=(t.match(/[一-鿿]/g)||[]).length;if(zh<8)short.push(t)}
 ok(!short.length,u.id+' '+u.name+'：每題都有中文的生活情境'+(short.length?' — '+short[0]:''))}
{const t=[...Array(40)].map(()=>plain(g.UNITS.e5.find(u=>u.id==='e5talk').gen().q)).join('');ok(!t.includes('船長'),'conversation unit is everyday shops and friends now')}
{const u=g.UNITS.e3.find(u=>u.id==='e3word');let blank=0,mean=0;for(let i=0;i<80;i++){const q=u.gen(),t=plain(q.q);if(t.includes('___')){blank++;if(!q.ch[q.a].includes('<span class="en">'))fails++}else if(t.includes('這句話裡'))mean++}ok(blank>5&&mean>5,'vocabulary comes as a sentence from daily life (fill the blank or say what it means)')}
console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
};

SECTIONS['resp']=function(){
// 版面適應：手機直式／橫式、平板、電腦。jsdom 不排版也不跑 media query，所以這裡只能檢查樣式規則有沒有寫對，
// 以及假裝不同視窗大小時各畫面能不能正常開、地圖格子和戰鬥鏡頭的大小算得對不對。真的長怎樣要在真瀏覽器看。
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,HB=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const css=$$('style').map(x=>x.textContent).join('');
const after=css.slice(css.indexOf('版面適應'));
const block=q=>{const i=after.indexOf(q);if(i<0)return '';let j=after.indexOf('{',i),dep=0,k=j;for(;k<after.length;k++){if(after[k]==='{')dep++;else if(after[k]==='}'&&--dep===0)break}return after.slice(j+1,k)};
(async()=>{
 await sleep(300);g.closeDlg();g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.S.grade=5;
 // 樣式規則
 ok(css.indexOf('版面適應')>css.indexOf('#app{height:100%;max-width:520px'),'responsive block comes after the old rules so it wins');
 ok(/#app\{max-width:none;width:100%;height:100vh;height:100dvh\}/.test(after),'game fills the whole window (no 520px column), using the real visible height on phones');
 ok(/<meta name="viewport" content="width=device-width, initial-scale=1"/.test(fs.readFileSync(FILE,'utf8')),'viewport meta keeps phones at real size');
 const wide=block('@media (min-width:700px)');
 ok(/\.scr,\.panel,\.nav\{padding-left:max\(12px,calc\(\(100% - 900px\) \/ 2\)\)/.test(wide),'tablet/PC: menus and pages are centred, at most 900px wide');
 ok(/\.cards,\.worlds,\.shop,\.mgrid,\.dexg\{grid-template-columns:repeat\(auto-fill,minmax\(200px,1fr\)\)\}/.test(wide),'tablet/PC: card grids get more columns');
 ok(/\.dlg:not\(\.note\)\{max-width:560px;margin:0 auto\}/.test(wide)&&!/translate/.test(wide),'tablet/PC: dialogs stay a readable width, centred');
 ok(/\.menu\{align-items:center;justify-content:center\}/.test(wide)&&/\.menu \.sheet\{width:min\(640px,calc\(100% - 32px\)\)/.test(wide),'tablet/PC: pop-up sheets sit in the middle, not stretched edge to edge');
 const pc=block('@media (min-width:1100px)');
 const land=block('@media (orientation:landscape) and (max-height:560px)');
 ok(/\.hero\{height:clamp\(120px,34vh,200px\)\}/.test(land),'phone sideways: big top picture is shorter');
 ok(/\.joy\{--joy:clamp\(96px,30vh,140px\)\}/.test(land),'phone sideways: floating joystick is smaller');
 ok(/\.abtn\{bottom:calc\(14px \+ env\(safe-area-inset-bottom\)\)\}/.test(land),'phone sideways: action button sits lower in the corner');
 ok(!/\.tbat \.tlog\{[^}]*(top|bottom):/.test(land),'phone sideways: battle log position still set by the camera code (no fixed top/bottom)');
 ok(/\.menu \.sheet\{max-height:94%\}/.test(land),'phone sideways: sheets can use almost all the height');
 ok(BOK(g.BUILD,'12-16b'),'version code is set (now '+g.BUILD+')');
 // 假裝不同視窗大小
 const app=$('#app');
 const SIZES=[['手機直式',375,667],['手機橫式',844,390],['平板直式',820,1180],['平板橫式',1180,820],['電腦',1440,900]];
 for(const [name,W,H] of SIZES){
  Object.defineProperty(w,'innerWidth',{value:W,configurable:true});Object.defineProperty(w,'innerHeight',{value:H,configurable:true});
  Object.defineProperty(app,'clientWidth',{value:W,configurable:true});Object.defineProperty(app,'clientHeight',{value:H,configurable:true});
  w.dispatchEvent(new w.Event('resize'));
  const e0=errs.length;
  for(const p of ['hub','char','skills','bag','shop','settings','dex','ach','guild','quests','go']){try{g.show(p)}catch(x){errs.push(p+': '+x.message)}}
  ok(errs.length===e0&&!!$('.wmap'),name+' '+W+'×'+H+'：主城、角色、技能、背包、商店、設定、圖鑑、成就、公會、委託、出征大地圖都打得開');
  click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
  const ts=g.F&&g.F.ts!=null?g.F.ts:null;
  ok(!!$('#fv')&&!!$('#joy')&&!!$('.hud')&&errs.length===e0,name+'：行走地圖有搖桿和資訊框');
  const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
  const fought=await waitFor(()=>$('#rb'));if(g.F)g.F.hold=null;
  ok(fought,name+'：戰鬥打得開');
  if(fought){
   ok(await HB.begin(),name+'：選好卡牌打得起來');HB.R.fit();HB.tick(6);ok(!!$('#rbc')&&!!$('#rbpad')&&$$('.b-hc').length===5&&!!$('#rbz'),name+'：戰鬥畫面、操作區、五張卡、暫停鈕都在');
   HB.R.leave();g.B=null;g.show('hub')}
  ok(errs.length===e0,name+'：沒有錯誤'+(errs.length>e0?' — '+errs.slice(e0).join(' | '):''));
 }
 ok(!errs.length,'no script errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH '+e.stack);process.exit(1)});
};

// ===== walk =====
// 2026-12-17 行走地圖畫面整理：菜圃畫在地上、沙路連續、木柵沿格線、草地不排成格子、擺設的腳下不重疊也不壓牆
SECTIONS['walk']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
(async()=>{
 await sleep(300);g.closeDlg();
 g.show('map');g.closeDlg();g.F.map='town';g.F.x=4;g.F.y=20;g.F.trail=[];g.mapView();g.closeDlg();
 const M=g.MAPS.town,farms=g.FOBJ.town.filter(o=>o.farm),cell=(x,y)=>g.swG(x+g.SWP.town.ox,y+g.SWP.town.oy);
 ok(farms.length===2&&!g.FOBJ.town.some(o=>o.n==='b_carrot'||o.n==='b_cabbage'),'town farm plots are ground patches now, not standing bed pictures');
 let soil=0,tiles=0,nearWall=0;for(const o of farms)for(let y=o.b[1];y<o.b[1]+o.b[3];y++)for(let x=o.b[0];x<o.b[0]+o.b[2];x++){tiles++;const c=cell(x,y);if(c&&c.c==='f')soil++;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((M[y+dy]||'')[x+dx]==='#')nearWall++}
 ok(soil===tiles,'every farm tile is painted as soil on the ground ('+soil+'/'+tiles+')');
 ok(nearWall===0,'farm plots keep at least one tile away from the town wall');
 const crops=$$('#wd .ob.crop');ok(crops.length===tiles,'one crop per farm tile ('+crops.length+')');
 const TS=parseFloat($('#fv').style.getPropertyValue('--t'));
 ok(crops.every(c=>parseFloat(c.style.width)<TS*.75),'crops are smaller than a tile');
 ok(farms.some(o=>o.act)&&crops.some(c=>g.F.hits.some(h=>String(h.i)===c.dataset.oi&&h.o.act)),'the farmer talk still works from the carrot plot');
 const fence=$$('#wd img[data-n="town_fence"]');ok(fence.length===1&&parseFloat(fence[0].style.width)>TS*2,'木柵是一整段斜角的圖');
 const fo=g.FOBJ.town.find(o=>/fence/.test(o.n)),br=g.FOBJ.town.find(o=>/barrow/.test(o.n)&&o.b[1]<25);
 ok(br&&fo&&(br.b[0]>fo.b[0]+fo.b[2]||br.b[1]<fo.b[1]-1),'wheelbarrow no longer sits on the fence');
 // 沙路
 let pathBad=0,pathN=0;M.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch!=='='&&ch!=='-')return;pathN++;if(cell(x,y).c!==ch)pathBad++}));
 ok(pathN>50&&!pathBad,'every sand road tile is painted as road');
 ok(fs.existsSync(DIR+'assets/sea/town/ground.webp')&&fs.existsSync(DIR+'assets/b_carrot1.webp')&&fs.existsSync(DIR+'assets/b_cab1.webp'),'new ground and crop pictures exist');
 // 草地轉向
 for(const id of ['town','gear','tide']){
  if(id!=='town'){g.F.map=id;g.F.x=17;g.F.y=45;g.mapView();g.closeDlg()}
  // 擺設的腳下不壓牆、不互相重疊
  const Mm=g.MAPS[id],seen=new Map();let wall=[],over=[];
  for(const o of g.FOBJ[id]){if(!o.b||o.pass)continue;for(let y=o.b[1];y<o.b[1]+o.b[3];y++)for(let x=o.b[0];x<o.b[0]+o.b[2];x++){const k=x+','+y;if((Mm[y]||'')[x]==='#'&&!/_gate|_post/.test(o.n))wall.push((o.n||o.farm||o.npc||'?')+'@'+k);if(seen.has(k))over.push((o.n||o.farm||o.npc)+'/'+seen.get(k)+'@'+k);seen.set(k,o.n||o.farm||o.npc||'x')}}
  ok(!wall.length,id+': no object stands on a wall tile '+wall.slice(0,4).join(' '));
  ok(!over.length,id+': no two objects share a tile '+over.slice(0,4).join(' '));
 }
 ok(!errs.length,'no script errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 // ---- 12-17b 東方城鎮：斜角建築、門口朝路、擺設減半、浮動搖桿、名牌一位、擋住時半透明 ----
 { const T=g.FOBJ.town,IA=g.ISOART,OL=T.filter(o=>o.n||o.boss||o.farm);
  const named=T.filter(o=>o.n&&!o.sw).length;ok(named<=50,'town has about half the props it had (94 before, now '+named+')');
  ok(!T.some(o=>/^b_(lamp|anvil|brass|cottage|stall|tower|works|tree|birch|crates|table|flowers)$/.test(o.n)),'western lamps, anvils, cottages, stalls and trees are gone from town');
  const bld=T.filter(o=>IA[o.n]);ok(bld.length>=20&&bld.every(o=>o.b),'town uses the eastern isometric pictures, each with a footprint ('+bld.length+')');
  // 每棟建築的門口方向（原圖）：+x＝畫面右下、+y＝畫面左下；flip 互換。現在這批圖六種都朝左下（01-01p 逐張看過）；換圖時要一起改
  const DOOR={c_pagoda:'y',c_temple:'y',c_hall:'y',c_shop:'y',c_house2:'y',c_shop2:'y'};
  const walk=c=>'=-.:'.includes(c);
  for(const o of bld.filter(o=>DOOR[o.n])){let dr=DOOR[o.n];if(o.flip)dr=dr.replace(/[xy]/g,c=>c==='x'?'y':'x');
   const [x0,y0,bw,bh]=o.b;let hit=false;
   for(let k=1;k<=1&&!hit;k++){if(dr.includes('x'))for(let y=y0;y<y0+bh;y++)if(walk((M[y]||'')[x0+bw-1+k]||''))hit=true;
    if(dr.includes('y'))for(let x=x0;x<x0+bw;x++)if(walk((M[y0+bh-1+k]||'')[x]||''))hit=true}
   ok(hit,o.n+(o.flip?'(翻面)':'')+'@'+o.b.slice(0,2)+' 的大門正對著路或廣場，門前沒有隔著草地')}
  // 底部尖角對齊腳下格子最下面的角
  g.F.map='town';g.F.x=16;g.F.y=20;g.mapView();g.closeDlg();
  const bad=[];$$('#wd img.ob.iso[data-z="town"]').forEach(im=>{const o=OL[+im.dataset.oi],[bx,dl,dr,iw]=IA[o.n],fl=!!o.flip,BX=fl?iw-bx:bx,wv=parseFloat(im.style.width),sc=wv/iw,v=g.isoPos(o.b[0]+o.b[2]-.5,o.b[1]+o.b[3]-.5),WH=0;
   if(Math.abs(parseFloat(im.style.left)+BX*sc-v.x)>1||Math.abs(WH-parseFloat(im.style.bottom)-v.y-1)>1||Math.abs(sc*(dl+dr)-g.ISO.a*g.TS*(o.b[2]+o.b[3]))>1||(fl!==/scaleX\(-1\)/.test(im.style.transform)))bad.push(o.n)});
  ok($$('#wd img.ob.iso[data-z="town"]').length===T.filter(o=>IA[o.n]&&o.b).length&&!bad.length,'every isometric picture stands with its bottom corner on its footprint '+bad.join(','));
  // 名牌最多一個
  g.F.x=16;g.F.y=20;g.mapView();g.closeDlg();g.tags(1);const vis=$$('.ac:not(.fol) .nt').filter(t=>!t.classList.contains('off'));ok(vis.length<=1,'only the nearest name tag shows ('+vis.length+')');
  // 浮動搖桿
  const fv=$('#fv'),joy=$('#joy'),pe=(t,x,y)=>{const e=new w.MouseEvent(t,{bubbles:true,clientX:x,clientY:y});Object.defineProperty(e,'pointerId',{value:7});fv.dispatchEvent(e);if(!('on'+t in w.HTMLElement.prototype)&&fv['on'+t])fv['on'+t](e)};   // jsdom 不認得 onpointerdown，直接叫
 
  ok(!joy.classList.contains('on'),'joystick is hidden before touching');
  pe('pointerdown',200,500);ok(!joy.classList.contains('on'),'a press alone does not show the joystick yet');
  pe('pointermove',260,500);ok(joy.classList.contains('on')&&joy.style.left==='200px'&&joy.style.top==='500px'&&g.F.jv&&g.F.jv.x>0,'dragging shows the joystick where the finger pressed and walks that way');
  pe('pointerup',260,500);ok(!joy.classList.contains('on')&&!g.F.jv,'letting go hides it and stops');
  g.F.bots=[];g.F.path=[];const tp=g.isoPos(16,22),tp2=g.isoPos(16,20);pe('pointerdown',tp.x,tp.y-4);pe('pointerup',tp.x+1,tp.y-3);
  const pth=g.F.path||[],last=pth[pth.length-1];
  ok(pth.length>0&&last&&Math.round(last.x)===16&&Math.round(last.y)===22&&!joy.classList.contains('on'),'a quick tap still walks to the tapped spot');
  g.F.path=[];
  // 走到建築後面：那棟變半透明
  const st=OL.findIndex(o=>o.n==='c_shop2'&&o.act==='talk');g.F.map='town';g.F.x=23;g.F.y=11;g.F.bots=[];g.mapView();g.closeDlg();g.drawActors();
  const sim=$(`#wd img.ob.iso[data-oi="${st}"]`);ok(sim&&sim.classList.contains('see'),'standing behind the fruit stall makes it see-through');
  g.F.x=16;g.F.y=20;g.drawActors();ok(!sim.classList.contains('see'),'and solid again when you walk away');
  // ---- 12-17c 一般提示：畫面中央、毛玻璃、字大，點任何地方關 ----
  const css=d.querySelector('style').textContent;
  g.F.map='town';g.F.x=16;g.F.y=20;g.F.bots=[];g.mapView();g.closeDlg();
  const sw=T.find(o=>o.act==='village');g.doAct(sw);let nt=$('.dlg.note');
  ok(nt&&!nt.querySelector('button')&&nt.querySelector('.nbox p')&&/新手區/.test(nt.textContent),'a plain notice (no choices) shows as the centred notice without an OK button');
  ok(/點畫面任何地方關閉/.test(nt.textContent),'the notice says tapping anywhere closes it');
  ok(/\.dlg\.note\{left:0;right:0;top:0;bottom:0;[^}]*display:flex;align-items:center;justify-content:center/.test(css),'notice covers the map and centres its box');
  ok(/\.dlg\.note \.nbox\{[^}]*-webkit-backdrop-filter:blur\(14px\)[^}]*backdrop-filter:blur\(14px\)/.test(css)&&/@supports not \(\(backdrop-filter/.test(css),'notice box has a frosted-glass background (with a solid fallback)');
  ok(/\.dlg\.note p\{margin:0 0 calc\(5px \* var\(--sp,1\)\);font-size:15px;font-weight:700;line-height:calc\(1\.3 \+ \.15 \* var\(--sp,1\)\)/.test(css),'notice text is clear but compact (15px bold, spacing follows the setting)');
  ok(/\.dlg\.note \.nbox\{width:fit-content;max-width:min\(100%,340px\);padding:calc\(11px \* var\(--sp,1\)\) calc\(16px \* var\(--sp,1\)\) calc\(8px \* var\(--sp,1\)\)/.test(css)&&/\.dlg\.note small\{[^}]*font-size:11px/.test(css),'notice box hugs its text, at most 340px wide, padding follows the setting, small hint line');
  ok(g.F.busy,'the hero waits while the notice is up');
  nt.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));ok($('.dlg.note'),'a click in the same instant it appeared does not close it');
  await sleep(300);const p0=g.F.path.length;nt.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true}));nt.dispatchEvent(new w.MouseEvent('pointerup',{bubbles:true}));nt.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  ok(!$('.dlg.note')&&!g.F.busy&&g.F.path.length===p0,'tapping anywhere closes it, and the tap does not make the hero walk');
  g.doAct(sw);await sleep(300);d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}));ok(!$('.dlg.note'),'Enter also closes it');
  g.doAct(sw);await sleep(300);d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));ok(!$('.dlg.note'),'Esc also closes it');
  const tk=T.find(o=>o.act==='talk'&&o.say);g.doAct(tk);ok($('.dlg.note'),'people and signs that only talk use the same notice');g.closeDlg();
  g.F.msg='測試進場提示';g.mapView();ok($('.dlg.note')&&/測試進場提示/.test($('.dlg.note').textContent),'the first notice when you arrive somewhere uses it too');g.closeDlg();
  const qd=T.find(o=>o.act==='quest');g.doAct(qd);const ch=$('.dlg');
  ok(ch&&!ch.classList.contains('note')&&ch.querySelectorAll('button').length===2,'notices with choices keep their buttons and stay at the bottom');
  ch.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));ok($('.dlg'),'tapping a choice notice outside its buttons does not close it');g.closeDlg();
  ok(/html\.calm \*,html\.calm \*::before,html\.calm \*::after\{animation:none!important/.test(css)&&/@keyframes noteIn/.test(css),'notice fade-in is turned off by Reduce motion');
  // ---- 12-17e 題目畫面更緊密、設定頁的文字排版間距滑桿 ----
  const R=(sel)=>{const m=new RegExp(sel.replace(/[.{}()]/g,'\\$&')+'([^}]*)\\}').exec(css);return m?m[1]:''};
  ok(/font-size:16px;line-height:calc\(1\.3 \+ \.12 \* var\(--sp,1\)\)/.test(R('.q{'))&&/padding:calc\(8px \* var\(--sp,1\)\) calc\(11px \* var\(--sp,1\)\)/.test(R('.q{')),'question text is 16px with tight lines and padding that follow the setting (was 18px, 1.55)');
  ok(/font-size:18px/.test(R('.fight .q{')),'battle question text is 18px (was 20px)');
  ok(/gap:calc\(6px \* var\(--sp,1\)\)/.test(R('.chs{'))&&/min-height:calc\(40px \+ 4px \* var\(--sp,1\)\)/.test(R('.ch{'))&&/font-size:16px/.test(R('.ch{')),'answer buttons are closer together but still at least 40px tall');
  ok(/min-height:calc\(40px \+ 4px \* var\(--sp,1\)\)/.test(R('.pad button{'))&&/\n\.w\{[^}]*min-height:40px/.test(css)&&/\n\.tools button\{[^}]*min-height:40px/.test(css),'number pad, word cards and helper buttons stay at least 40px tall');
  ok(/padding:calc\(8px \* var\(--sp,1\)\) calc\(10px \* var\(--sp,1\)\) calc\(10px \* var\(--sp,1\)\)/.test(R('.panel{')),'question panel padding follows the setting');
  ok(g.TSPACE.v.length===5&&g.TSPACE.v[g.TSPACE.def]===1&&g.TSPACE.v[0]<1&&g.TSPACE.v[4]>1,'spacing setting has 5 steps, the middle one is the new compact default');
  delete g.S.tsp;g.spApply();ok(d.documentElement.style.getPropertyValue('--sp')==='1','with nothing saved, spacing is the default');
  g.show('settings');const rg=$('#tsp');
  ok(rg&&rg.type==='range'&&rg.min==='0'&&rg.max==='4'&&rg.value===String(g.TSPACE.def)&&$('#tspn').textContent==='預設','settings page has a spacing slider set to the default');
  ok($('.tsp .pv .q')&&$('.tsp .pv .ch'),'the slider has a small sample question to preview');
  rg.value='0';rg.dispatchEvent(new w.Event('input',{bubbles:true}));
  ok(g.S.tsp===0&&d.documentElement.style.getPropertyValue('--sp')===String(g.TSPACE.v[0])&&$('#tspn').textContent===g.TSPACE.n[0],'moving the slider changes the spacing at once and shows its name');
  rg.value='4';rg.dispatchEvent(new w.Event('input',{bubbles:true}));rg.dispatchEvent(new w.Event('change',{bubbles:true}));
  ok(d.documentElement.style.getPropertyValue('--sp')==='1.5'&&rg.getAttribute('aria-valuetext')==='很寬','widest step works and screen readers hear its name');
  const saved=JSON.stringify(w.localStorage);ok(/tsp/.test(saved)&&/"tsp":4/.test(saved.replace(/\\"/g,'"')),'the choice is saved on this device');
  g.S.tsp=99;g.spApply();ok(d.documentElement.style.getPropertyValue('--sp')==='1','a broken saved value falls back to the default');
  delete g.S.tsp;g.spApply();
  ok(BOK(g.BUILD,'12-17e'),'version code is 12-17e or later');
  ok(!errs.length,'no errors '+errs.join('|')); }
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH '+e.stack);process.exit(1)});
};

// ===== cards =====
SECTIONS['cards']=function(){
// 12-20b：裂紋卡。戰鬥出牌要答對卡上的單元、卡能、牌組共鳴、三選一、強化試煉、褪色、謎匣掉卡
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%q.ch.length}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){const ws=good?q.a:q.a.slice().reverse();if(!good&&ws.join(' ')===q.a.join(' '))ws.push(ws.shift());for(const wd of ws)click($$('[data-w]').find(b=>b.textContent===wd&&!b.disabled));click($('#ok'))}click($('#go'))};
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
(async()=>{
 await sleep(300);g.closeDlg();const S=g.S,C=g.CARD,D=g.CARDDEF;
 // ---------- 設定 ----------
 ok(D.length>=14&&new Set(D.map(c=>c.id)).size===D.length,D.length+' cards with unique ids');
 ok([1,2,3,4,5,6,7,8].every(k=>D.some(c=>c.dr===k)),'every one of the eight drives has at least one card');
 ok(D.every(c=>fs.existsSync(DIR+'assets/'+c.ic+'.webp')),'every card picture exists in assets/');
 ok(D.every(c=>{const W=g.WORLDS.find(x=>x.id===c.w);return [3,5,7].filter(gr=>gr>=W.from).every(gr=>{const us=g.UNITS[W.set+gr];return us&&us[c.u]})}),'every card is tied to a real curriculum unit in every grade its world is open');
 ok(D.filter(c=>c.src).map(c=>c.src).sort().join()==='boss,chest,surge','three rare cards come only from the boss, the rift surge and mystery chests');
 ok(!/付費|儲值|購買卡包/.test(src.slice(src.indexOf('const CARD='),src.indexOf('const PAGES=')))&&/沒有付費抽卡/.test(src),'no paid card packs');
 // ---------- 起始卡與牌組頁 ----------
 g.cardS();ok(Object.keys(S.cards).length===5&&S.deck.join()===C.start.join(),'a new player starts with 5 cards in the deck: '+S.deck.join());
 g.show('map');g.closeDlg();g.openMenu();ok($$('.menu .mgrid button').some(b=>b.textContent.includes('卡牌')),'the system menu has 卡牌');g.closeMenu();
 g.show('cards');ok($$('#kdeck .kcard').length===5&&$$('#kall .kcard').length===D.length,'cards page: 5 in the deck, one slot per card in the collection');
 ok($$('#kall .kcard.unk').length===D.length-5&&$('#kall .kcard.unk[data-kid="x_core"]').textContent.includes('守關頭目'),'cards you do not have show as ？？？ with where to get them');
 ok($$('#kdeck [data-out]').every(b=>b.disabled),'the deck cannot go below 5 cards');
 const k0=$('#kdeck .kcard');ok(/驅動力・/.test(k0.textContent)&&/出題：/.test(k0.textContent)&&k0.querySelector('.kc'),'each card shows its cost, its drive and which unit it asks');
 g.cardGive('g_gear');g.cardGive('g_scale');ok(S.deck.length===7,'new cards go straight into the deck while there is room');
 const dust0=S.dust;g.cardGive('g_gear');ok(S.dust===dust0+C.dupDust&&Object.keys(S.cards).length===7,'a duplicate turns into card dust');
 g.show('cards');click($('#kdeck [data-out="g_scale"]'));ok(!S.deck.includes('g_scale'),'a card can be taken out of the deck');
 click($('#kall [data-in="g_scale"]'));ok(S.deck.includes('g_scale'),'and put back in');
 ok(g.deckReso()==='gear','4 math cards in the deck: 齒輪界 resonance');
 // ---------- 戰鬥：七張卡挑五張，答對變強；沒選滿會自動補 ----------
 g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;const R=H.R;
 const fight=async()=>{if(!g.F||g.F.map!=='gear')g.enterWorld('gear');g.closeDlg();g.F.busy=false;g.F.calm=0;const m=g.F.mons.find(x=>!x.elite&&!x.fx);g.F.x=m.x;g.F.y=m.y+1;g.engage(m);return H.wait(H.on)};
 ok(await fight(),'battle starts');ok(R.pool().filter(c=>c.id.startsWith('k:')).length===S.deck.length&&$$('.b-cd').length===R.pool().length,'every card in the deck can be picked: '+$$('.b-cd').length);
 ok(R.X0.me.mp===4,'resonance: the battle starts with '+R.X0.me.mp+' 靈力 instead of 3');
 ok($$('.b-cd').every(b=>/靈力 \d/.test(b.textContent)&&b.querySelector('img')&&b.querySelector('em').textContent.length>2),'each card shows its cost and what it does');
 click(H.card('k:g_tick'));const u0=g.cardUnit(g.cardOf('g_tick'));ok(g.B.q.uid===u0.id,"the question is from the card's own unit: "+u0.name);
 H.judge(true);ok(/強化成功/.test($('.fb').textContent),'answer right: '+$('.fb').textContent.slice(0,60));click($('#go'));ok(H.card('k:g_tick').classList.contains('up'),'the card is powered up');
 click(H.card('k:g_grid'));H.ans(false);ok(R.picks.length===2&&!R.ans['k:g_grid'].ok,'answer wrong: the card comes along with its normal power');
 click(H.card('k:g_scale'));click($('#b-skip'));ok(R.picks.length===3&&!R.ans['k:g_scale']&&!$('#b-go').disabled,'or skip the question and take it as it is');
 click(H.card('k:g_grid'));ok(R.picks.length===2&&!$('#b-go').disabled&&/其他 3 張自動帶/.test($('#b-go').textContent),'tapping a picked card takes it off; the rest fill up by themselves');click(H.card('k:g_grid'));ok(!g.B.q&&R.picks.length===3,'a card already answered goes back in without asking again');
 {const a=R.kCard('g_tick'),v=R.amount({...a,boost:true,bx:1.3});ok(v===Math.round(a.v*1.3),'powered up = +30% ('+a.v+' → '+v+')')}
 click($('#b-go'));ok(await H.wait(H.fight),'fight starts');ok(R.F.cards.length===5&&new Set(R.F.cards.map(c=>c.id)).size===5&&R.F.cards.filter(c=>c.boost).length===1,'three picked + two filled in = five different cards, only the answered one is stronger');const F=R.F;F.mp=10;const ready=()=>{let k=0;while((!F.free||F.ph==='intro')&&k++<400)R.tick(.05);F.mp=10;F.beats=[]};
 const i0=F.cards.findIndex(c=>c.id==='k:g_tick'),i1=F.cards.findIndex(c=>c.id==='k:g_grid');
 ready();let h0=F.fhp,c0=S.cuse||0;ok(F.card(i0),'tapping a card in the fight queues it');for(let k=0;k<200&&!F.st.used[i0];k++)R.tick(.05);ok(F.mp<=10-F.cards[i0].mp+1,'the 靈力 is spent');for(let k=0;k<60;k++)R.tick(.05);ok(F.fhp<h0||F.over,'and it hits');
 // 每一張卡都放得出來、都有效果
 {const bad=[];for(const c of D){const k=R.kCard(c.id);if(!k||!(k.mp>=3&&k.mp<=7)||!R.desc(c.id))bad.push(c.id)}ok(!bad.length,'all '+D.length+' cards turn into fight cards costing 3 to 7 '+bad)}
 for(const k of ['x_lamp','t_horn','g_orbit','x_core','t_call','x_box'])if(!S.cards[k])g.cardGive(k);
 const use=async id=>{F.over='';F.fhp=F.fmax;F.hp=Math.round(F.max*.5);F.shield=0;F.buff=1;F.skip=0;F.safe=0;F.cards[0]=R.kCard(id);F.go('seek',99);ready();F.queue=null;const b={fhp:F.fhp,hp:F.hp};F.queue=0;F.cast("seek");for(let k=0;k<44;k++)R.tick(.05);return b};
 ok(typeof F.cast==='function','(cards can be cast directly)');
 {let b=await use('g_grid');ok(F.shield>0||F.st.block>0||F.hp<=b.hp,'方格陣 gives a shield');await use('g_orbit');ok(F.buff>1||F.buffNow>1,'星軌校準 makes the next streak stronger');b=await use('t_call');ok(F.fhp<b.fhp,'同伴呼聲 hits');b=await use('x_core');ok(F.fhp<b.fhp,'界核共鳴 hits');await use('x_lamp');ok(F.safe===1||F.shield>0,'守燈札 guards one 必中招')}
 // 打贏：卡塵、首勝三選一
 S.cfirst=null;S.cpick=0;S.coffer=null;S.exp=-9999;const du=S.dust;F.over='';await H.win();
 ok(await waitFor(()=>$('#nx')),'the battle is won');
 ok(S.dust>=du+C.winDust&&S.cpick===1,'winning gives card dust and the first win of the day gives a pick');
 ok($$('#kpick .kcard').length===3,'the result panel offers three cards to choose from');
 const pk=$('#kpick [data-pick]').dataset.pick,had=!!S.cards[pk];click($('#kpick [data-pick]'));ok(S.cpick===0&&(had||!!S.cards[pk])&&!$('#kpick'),'picking one adds it (or dust) and closes the choice');
 const p0=S.cpick;S.exp=0;g.gainExp(60+S.lv*30+1);ok(S.cpick===p0+1,'every level up gives one more pick');S.cpick=0;S.coffer=null;
 // ---------- 強化 ----------
 g.show('map');g.closeDlg();S.dust=30;const lv0=g.cardLv('g_tick');g.show('cards');click($('#kall [data-up="g_tick"]'));
 ok(g.B&&g.B.kind==='cup'&&/卡牌強化/.test($('.top').textContent)&&$('.pzart.kup .kcard'),'強化 opens a short practice with the card on screen');
 click($('#pa'));ok(g.B.q&&g.B.q.uid===g.cardUnit(g.cardOf('g_tick')).id,'the practice asks the card\'s own unit');ans(false);
 ok(S.dust===30&&g.cardLv('g_tick')===lv0&&!!$('#pa'),'a wrong answer costs no dust; you can try again');
 click($('#pa'));ans(true);ok($('#pa')&&/再答一題/.test($('#pa').textContent)&&g.cardLv('g_tick')===lv0,'one right answer: one more to go');
 click($('#pa'));ans(true);ok(g.cardLv('g_tick')===lv0+1&&S.dust===30-C.up.dust[lv0],'two right answers: the card goes up to level '+(lv0+1)+' and the dust is spent');
 ok(g.cardOf('g_tick').m>1&&/★★☆/.test(g.cardHTML('g_tick')),'a stronger card shows more stars');
 click($('#pback'));ok($('#kall'),'back to the cards page');
 // ---------- 褪色 ----------
 const uid=g.cardUnit(g.cardOf('g_grid')).id;S.mast[uid]={streak:1,c:3,t:3,last:Date.now()-30*864e5};
 ok(g.cardFaded(g.cardOf('g_grid'))&&/kcard[^"]*fade/.test(g.cardHTML('g_grid'))&&/褪色/.test(g.cardHTML('g_grid')),'a card whose unit has not been practised fades, with a note on how to restore it');
 // ---------- 謎匣掉卡 ----------
 delete S.cards.x_box;g.pzStart('chest',{wid:'gear'});g.DRIVE.chest.odds=[['card',1]];const r=g.chestReward();ok(!!S.cards.x_box&&/裂紋卡/.test(r),'a mystery chest can hold the 謎匣卡');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);console.log(out.join('\n'));process.exit(1)});
};

// ===== mech =====
// 點地面走路（路線小點、走不到打叉）、地圖機關（齒輪界刻度轉盤、潮港界潮汐滑筏）、搖桿照舊（12-22a）
SECTIONS['mech']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const ptr=(type,el,x,y)=>{const fv=$('#fv');const e={type,target:el||fv,pointerId:7,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}};fv['on'+type](e)};
const scr=(x,y)=>g.isoPos(x,y);
const walk=async(n=200)=>{for(let i=0;i<n&&g.F.path.length;i++)await sleep(30)};
(async()=>{
 await sleep(300);g.closeDlg();
 ok(BOK(g.BUILD,'12-22a'),'build 12-22a or later');
 // 設定與地圖
 for(const id of ['gear','tide']){const M=g.MAPS[id],ms=g.MECH[id];ok(ms&&ms.length===1,id+': one map mechanism');
  for(const m of ms){const sw=g.mechSweep({d:m}),bad=sw.filter(([x,y])=>!(m.k==='turn'&&x===m.p[0]&&y===m.p[1])&&M[y][x]!=='~');ok(!bad.length,id+': every tile the '+m.name+' can cover is water on the map '+bad.join(' '));
   ok(M[m.dial[1]][m.dial[0]]!=='#'&&M[m.dial[1]][m.dial[0]]!=='~','dial of '+m.name+' stands on walkable ground');}
  const r=g.FOBJ[id].find(o=>o.act==='relic');ok(r&&M[r.b[1]][r.b[0]]==='.','界痕石 sits on a small stone islet in '+id);
  ok(M.every(row=>row.length===M[0].length),id+': map rows are still the same width');}
 // 齒輪界
 g.enterWorld('gear');await sleep(60);
 ok(/刻度轉盤/.test($('.dlg').textContent),'entering the gear world explains the dial');g.closeDlg();g.F.mons=[];
 const m=g.F.mech.g1;
 ok($$('#wg .gnd .mech.mp.turn').length===1&&$$('#wg .gnd .mech.mk').length===1,'turntable plank and dial are drawn inside the ground layer (they lean with the map)');
 ok(/rotate\(90/.test($('.mech.mp.turn').style.transform),'turntable starts turned 90 degrees (path is broken)');
 ok($('.mkl:not(.lockl)').textContent==='刻度轉盤 90°','dial label shows the angle: '+$('.mkl:not(.lockl)').textContent);
 ok(g.solidT(8,17)&&!g.solidT(9,17)&&!g.solidT(9,16),'water under the turned-away arms blocks, the hub and the turned arms can be stood on');
 g.F.x=5;g.F.y=17;g.F.trail=[];
 ok(!g.goTo(10,17),'cannot walk to the far side before the turntable is turned');
 ok(g.mechHelps(10,17)&&!g.mechHelps(20,1),'hint only when turning a mechanism would open the way');
 const p0=scr(10,17);g.tapAt(p0.x,p0.y);
 ok(!!$('.tapm.no'),'tapping a place you cannot reach shows a red cross mark');
 ok($('.bub')&&/機關/.test($('.bub').textContent),'and a hint to turn the mechanism');
 await sleep(800);
 // 點刻度盤＝轉 90 度
 const dq=scr(6,17);ptr('pointerdown',$('.mech.mk'),dq.x,dq.y);ptr('pointerup',$('.mech.mk'),dq.x,dq.y);
 ok(m.mv===1,'tapping the dial starts turning');
 ok(g.F.mo.get('8,17')===2,'tiles the plank sweeps are blocked while it turns');
 await sleep(800);
 ok(m.v===2&&!g.solidT(8,17)&&!g.solidT(10,17)&&g.solidT(9,16),'after one tap the plank lies across: (8,17)-(10,17) open');
 ok(/rotate\(180/.test($('.mech.mp.turn').style.transform)&&$('.mkl:not(.lockl)').textContent==='刻度轉盤 180°','plank and label show 180°');
 ok($('.bub')&&/接上/.test($('.bub').textContent),'a line says the path is connected');
 // 點地面：路線小點
 ok(g.goTo(10,17),'now the far end can be reached');
 const n=g.F.path.length,dots=$$('#wg .pdot').length;ok(n>=5&&dots===n-2,'path dots mark the way ('+dots+' dots for '+n+' steps)');
 await walk();
 ok(Math.round(g.F.x)===10&&Math.round(g.F.y)===17,'hero walks along the path onto the plank end');
 ok($$('#wg .pdot').length===0,'dots are gone after arriving');
 const pc=g.promptCands();ok(pc[0]&&pc[0].key==='o:11,17,1,1','next to the 界痕石 the first prompt is to look at it');
 ok(pc.some(c=>c.key==='mech:g1'),'standing on the plank you can also turn it from the prompt (keyboard)');
 const gem=g.S.gem;g.doAct(g.FOBJ.gear.find(o=>o.act==='relic'));ok(g.S.gem===gem+g.MECHA.relic.gem,'界痕石 gives 界晶 once');g.closeDlg();
 g.doAct(g.FOBJ.gear.find(o=>o.act==='relic'));ok(g.S.gem===gem+g.MECHA.relic.gem&&/明天/.test($('.dlg').textContent),'only once a day');g.closeDlg();
 // 站在轉盤上被帶著轉
 g.mechStep(m);await sleep(800);
 ok(g.F.x===9&&g.F.y===18&&m.v===3,'hero on the plank rides along (10,17) to (9,18)');
 // 拖曳轉盤本身
 const pa=scr(11,17),pb=scr(9,19),pc2=scr(7,17);
 ptr('pointerdown',$('.mech.mp.turn'),pa.x,pa.y);ptr('pointermove',null,pa.x+20,pa.y+25);ptr('pointermove',null,pb.x,pb.y);
 ok(m.mv===1&&!g.F.joy,'dragging on the plank turns it instead of moving the joystick');
 ptr('pointermove',null,pc2.x,pc2.y);
 const liveA=m.a,a0=m.a0;ptr('pointerup',null,pc2.x,pc2.y);await sleep(900);
 ok(liveA>a0+1.5&&m.v===1,'dragging half a circle around the hub turns it about 180° and it snaps ('+(liveA-a0).toFixed(2)+' quarter turns, v '+m.v+')');
 ok(Math.abs(g.F.x-9)<.01&&Math.abs(g.F.y-16)<.01,'the rider moves with the drag too ('+g.F.x+','+g.F.y+')');
 // 點轉盤本身＝點地面走過去（不轉）
 g.mechStep(m);await sleep(800);g.F.x=9;g.F.y=17;const pv2=scr(8,17),v0=m.v;
 ptr('pointerdown',$('.mech.mp.turn'),pv2.x,pv2.y);ptr('pointerup',$('.mech.mp.turn'),pv2.x,pv2.y);
 ok(m.v===v0&&g.F.path.length>0,'a short tap on the plank walks there, it does not turn');await walk();
 // 搖桿照舊
 g.F.x=5;g.F.y=20;g.F.trail=[];g.F.path=[];const sx=scr(5,20);
 ptr('pointerdown',$('#fv'),sx.x,sx.y);ptr('pointermove',null,sx.x+40,sx.y);
 ok(g.F.joy===1&&!!g.F.jv,'dragging on the ground is still the floating joystick');
 const x0=g.F.x,y0=g.F.y;for(let i=0;i<6;i++){g.fieldTick();await sleep(35)}
 ok(Math.hypot(g.F.x-x0,g.F.y-y0)>.1,'and the hero moves with it');ptr('pointerup',null,sx.x+40,sx.y);
 ok(!g.F.joy,'letting go stops the joystick');
 // 減少動態
 g.S.calm=true;g.mechStep(m);ok(m.mv===0,'with reduced motion the turntable snaps at once');g.S.calm=false;
 // 潮港界
 g.enterWorld('tide');await sleep(60);g.closeDlg();g.F.mons=[];
 const t=g.F.mech.t1;
 ok($$('#wg .gnd .mech.mp.slide').length===1&&$('.mkl:not(.lockl)').textContent==='潮汐滑筏 第 1/4 格','raft and its dial are drawn, raft starts at the islet');
 ok(g.solidT(10,14)&&!g.solidT(10,17),'the pier gap is open water until the raft comes');
 const r0=scr(10,17),r1=scr(10,14);
 ptr('pointerdown',$('.mech.mp.slide'),r0.x,r0.y);ptr('pointermove',null,r0.x,r0.y-30);ptr('pointermove',null,r1.x,r1.y);
 ok(t.mv===1&&t.a>1.5,'dragging the raft slides it along its track ('+t.a.toFixed(2)+')');
 ptr('pointerup',null,r1.x,r1.y);await sleep(1000);
 ok(t.v===3&&!g.solidT(10,14)&&parseFloat($('.mech.mp.slide').style.top)===14*g.TS,'it snaps to the pier gap');
 ok($('.mkl:not(.lockl)').textContent==='潮汐滑筏 第 4/4 格','label follows');
 g.F.x=6;g.F.y=14;g.F.trail=[];ok(g.goTo(13,14)&&g.F.path.every(p=>p.y===14),'the pier road goes straight across the raft');await walk();
 g.F.x=10;g.F.y=14;ok(g.promptCands().some(c=>c.key==='mech:t1'),'standing on the raft offers to push it');
 for(let i=0;i<3;i++){g.mechStep(t);await sleep(500)}
 ok(t.v===0&&g.F.x===10&&g.F.y===17,'riding the raft back to the islet (3 pushes, it turns around at the end)');
 g.doAct(g.FOBJ.tide.find(o=>o.act==='relic'));ok(/界痕石亮了/.test($('.dlg').textContent),'the tide 界痕石 can be reached by raft');g.closeDlg();
 // 交界城沒有機關
 g.show('map');g.F.map='town';g.F.x=16;g.F.y=18;g.F.mech=undefined;g.mapView();g.closeDlg();
 // 平貼地面的東西整層在人物下面；名稱標籤碰到人物就退到後面（12-26h：iPhone 上石板蓋住主角的頭）
 {const flat='.gnd,.fp,.spad,.sbrg,.mech,.gdoor,.gbar,.tapm,.pdot',g0=g.S.grade;let n=0,lab=0;const bad=[];
  for(const gr of [3,5,7])for(const id of ['town',...g.WORLDS.map(x=>x.id)]){
   g.S.grade=gr;try{if(id==='town')g.show('map');else g.enterWorld(id)}catch(e){continue}
   if(g.F.map!==id)continue;g.closeDlg();g.F.busy=true;g.F.mons=[];g.drawMons();n++;
   const wg=$('#wg'),wd=$('#wd'),T=id+gr;
   if(!wg||!wd||!(wg.compareDocumentPosition(wd)&4)||wg.parentNode!==wd.parentNode)bad.push(T+' 地面層不在人物層前面');
   if(wg.style.transform!==wd.style.transform)bad.push(T+' 兩層沒有對齊');
   if(wd.querySelector(flat))bad.push(T+' 人物層裡有平貼地面的東西：'+wd.querySelector(flat).className);
   if(wg.querySelector('.ac,.ob,.wblk,.mkl'))bad.push(T+' 地面層裡有直立的東西');
   if(!wg.querySelector('.gnd[data-z="'+id+'"]'))bad.push(T+' 沒有地面層');
   if(g.F.pads){const ds=[[0,0],[1,1],[.8,.8],[1,0],[0,1],[-1,-1],[-1,0],[0,-1],[.5,.5]];
    for(let i=0;i<g.F.pads.ord.length;i++)for(const [a,b] of ds){
     const [x,y]=g.F.pads.d.pads[i],h=$('#hero'),l=$('.padl[data-pad="'+i+'"][data-z="'+id+'"]'),q=g.isoPos(x+a,y+b),TS=g.TS;
     $$('#wd .ac').forEach(e=>{if(e!==h)e.style.left='-9999px'});h.style.left=q.x+'px';h.style.top=q.y+'px';h.style.zIndex=g.zOf?g.zOf(x+a,y+b)+3:500;g.labUnder(1);lab++;
     const t=parseFloat(l.style.top),hit=q.y-TS*1.25<t+16&&q.y+TS*.08>t&&Math.abs(q.x-parseFloat(l.style.left))<TS*.25;
     if(hit&&+l.style.zIndex>=+h.style.zIndex)bad.push(T+' 標籤「'+l.textContent+'」蓋住人物 '+a+','+b);
     if(q.y<t-TS*.2&&+l.style.zIndex<9000)bad.push(T+' 站在石板上方，標籤不該退到後面 '+a+','+b)}}}
  ok(n>=30&&!bad.length,'石板、機關、傳送陣、入口都畫在人物下面（'+n+' 張地圖）'+[...new Set(bad)].slice(0,4).join('、'));
  ok(lab>100&&!bad.length,'名稱標籤不會蓋住人物（走過 '+lab+' 個位置）');g.S.grade=g0;g.show('map');g.closeDlg()}
 ok(!$$('#wg .gnd[data-z="town"] .mech').length&&Object.keys(g.F.mech).length===0,'town has no mechanisms');
 g.F.bots=[];ok(g.goTo(16,22),'tap-to-walk still works in town');
 ok(!errs.length,'no script errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');setTimeout(()=>process.exit(fails?1:0),50);
})();
};

// ===== opq =====（12-23a）招式操作題（穿點劍數線、字刃拼字）、傳送陣、機關秘境發條迴廊第一層
SECTIONS['opq']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
(async()=>{
 await sleep(300);g.closeDlg();
 ok(BOK(g.BUILD,'12-23a'),'build 12-23a or later');
 // 出題器：三個年級各 300 題
 for(const gr of [3,5,7]){let bad=[];for(let i=0;i<300;i++){const q=g.opLine(gr);if(!(Number.isInteger(q.a)&&q.a>=0&&q.a<=q.n&&q.n<=30&&g.uById(q.uid)&&typeof q.lab(q.a)==='string'))bad.push(q.sig)}
  ok(!bad.length,'穿點劍 numline grade '+gr+': answer tick inside the line and unit exists '+bad.slice(0,3));}
 // 數值核對：小三小數、國一正負數，從題目文字重算
 {let bad=0;for(let i=0;i<300;i++){const q=g.opLine(3);if(q.uid!=='m3dec')continue;const m=q.q.match(/(\d\.\d)[^\d]+(\d\.\d)/);if(Math.round((+m[1]+ +m[2])*10)!==q.a)bad++}ok(!bad,'grade 3 decimal: answer tick = sum ×10 from the question text');}
 {let bad=0;for(let i=0;i<300;i++){const q=g.opLine(7);const m=q.ex.replace(/−/g,'-').match(/^(-?\d+) \+ \(?(-?\d+)\)? = (-?\d+)$/);const a=+m[1],b=+m[2];if(a+b+10!==q.a||+m[3]!==a+b||!q.q.includes(g.sg?g.sg(a):'')||q.lab(q.a).replace('−','-')!==String(a+b))bad++}ok(!bad,'grade 7 signed numbers: answer tick matches a + b from the question text');}
 {let bad=0;for(let i=0;i<300;i++){const q=g.opLine(5);const fs2=[...q.q.matchAll(/<b>(\d+)<\/b><i>(\d+)<\/i>/g)].map(m=>+m[1]/+m[2]);const l=Math.round(1/fs2[2]);if(Math.abs((fs2[0]+fs2[1])*l-q.a)>1e-9)bad++}ok(!bad,'grade 5 fractions: answer tick = (a/b + c/d) × LCM');}
 for(const gr of [3,5,7]){let bad=0;for(let i=0;i<200;i++){const q=g.opSpell(gr);const ls=q.w.map(x=>x.x).sort().join(''),need=q.a.split('');const pool=q.w.map(x=>x.x);for(const c of need){const k=pool.indexOf(c);if(k<0){bad++;break}pool.splice(k,1)}if(pool.length!==g.OPQ.spell.extra||pool.some(c=>q.a.includes(c))||!g.uById(q.uid))bad++}ok(!bad,'字刃 grade '+gr+': letter blocks hold the word plus '+g.OPQ.spell.extra+' extra letters not in the word');}
 // 戰鬥：衡星流穿點劍
 g.S.lv=5;g.S.school='gear';g.S.sk['gear:0']={lv:1,xp:0};g.S.sk['tide:0']={lv:1,xp:0};g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 g.enterWorld('gear');await sleep(50);g.closeDlg();
const fight=async()=>{g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.fieldAct();return H.wait(H.on)};
 ok(await fight(),'battle started');const R=H.R,again=id=>{R.picks=[];for(const k in R.ans)delete R.ans[k];R.again();click(H.card(id));return g.B.q},ansOf=id=>R.ans[id]||{};
 let q=again('sk:gear:0');ok(q&&q.t==='l'&&$('#ol')&&$$('#ol .olt').length===q.n+1,'the 穿點劍 card shows a number line with '+(q&&q.n+1)+' ticks, no multiple-choice buttons');ok(!$('.ch'),'and no choices');
 const ol=$('#ol');ol.getBoundingClientRect=()=>({left:0,top:0,width:200,height:60,right:200,bottom:60});
 ol.onpointerdown({clientX:200*q.a/q.n,pointerId:1});ok(q.inp===q.a,'pressing on the line moves the marker to the nearest tick');
 click($('.olb [data-d="1"]'));ok(q.inp===Math.min(q.n,q.a+1),'▶ moves one tick');click($('.olb [data-d="-1"]'));q.inp=q.a;g.renderQ();
 click($('#ok'));ok(q.r===1&&/強化成功/.test($('.fb').textContent),'exact answer: the card is powered up');click($('#go'));ok(ansOf('sk:gear:0').ok===true&&H.card('sk:gear:0').classList.contains('up'),'and the card screen shows it');
 q=again('sk:gear:0');q.inp=q.a>0?q.a-1:q.a+1;g.renderQ();click($('#ok'));ok(Math.abs(q.r-.75)<1e-9&&!!$('#ol .olok')&&/原本的威力/.test($('.fb').textContent),'one tick off: correct tick shown in green, the card keeps its normal power');click($('#go'));ok(ansOf('sk:gear:0').ok===false&&R.picks.includes('sk:gear:0'),'the card still comes along');
 H.flee();g.closeDlg();g.enterWorld('tide');g.closeDlg();g.S.school='tide';g.startTac([g.mkFoe()],{});q=again('sk:tide:0');ok(q.t==='s'&&$$('.ops .slot').length===q.a.length,'字刃 shows '+q.a.length+' empty letter slots');
 {const pickL=ch=>click($$('.ops [data-w]').find(b=>b.textContent===ch));for(const c of q.a)pickL(c);ok(q.pick.map(x=>x.x).join('')===q.a,'tapping letters fills the slots in order');click($('.slot[data-p="0"]'));ok(q.pick.length===q.a.length-1,'tapping a filled slot takes the letter back')}
 {const wrongL=q.w.find(x=>!q.a.includes(x.x));q.pick=[wrongL,...q.pick];g.renderQ();click($('#ok'));ok(Math.abs(q.r-(q.a.length-1)/q.a.length)<1e-9,'one wrong letter: '+Math.round(q.r*100)+'% right');click($('#go'));ok(!ansOf('sk:tide:0').ok,'not enough to power the card up')}
 g.OPQ.on=0;q=again('sk:tide:0');ok(['c','n','o'].includes(q.t),'OPQ.on=0 falls back to the old question');click($('#b-skip'));g.OPQ.on=1;H.flee();g.closeDlg();
 // 傳送陣
 g.B=null;g.show('go');await sleep(30);click($('.isle[data-w="tide"]'));
 const cost=g.teleCost('tide');ok(cost===g.teleD('tide')*g.TELE.k&&cost>0,'teleport cost = hex distance × '+g.TELE.k+' = '+cost);
 ok(!!$('#tele')&&$$('#tele .ch').length===4&&$('#enter').textContent.includes(cost+' 點靈力'),'world screen shows the teleport question with 4 choices and a skip button');
 click($('#thb'));ok(/第一步/.test($('#tfb').textContent),'hint shows the first step');click($('#thb'));ok(/做法/.test($('#tfb').textContent),'second hint shows the full method');
 const tq=g.teleBox.q;const gem0=g.S.gem;click($$('#tele .ch')[tq.a]);ok(/答對了/.test($('#tfb').textContent)&&g.S.gem===gem0+g.TELE.gem&&/免費/.test($('#enter').textContent),'right answer: free teleport and bonus gem');
 click($('#enter'));await sleep(30);ok(g.B&&g.B.mp===g.mpMax(),'free teleport keeps full 靈力');g.closeDlg();
 // 不答直接傳
 g.B=null;g.show('go');await sleep(30);click($('.isle[data-w="gear"]'));click($('#enter'));await sleep(30);ok(g.B.mp===g.mpMax()-g.teleCost('gear'),'skipping pays the normal cost');g.closeDlg();
 // 答錯
 g.B=null;g.show('go');await sleep(30);click($('.isle[data-w="gear"]'));const tq2=g.teleBox.q;click($$('#tele .ch')[(tq2.a+1)%4]);ok(/正確答案/.test($('#tfb').textContent)&&/不扣其他/.test($('#tfb').textContent),'wrong answer shows the answer and no penalty');
 click($('#enter'));await sleep(30);ok(g.B.mp===g.mpMax()-g.teleCost('gear'),'wrong answer pays the normal cost');g.closeDlg();
 // 每天加成上限
 g.S.tele={k:g.dayNow(),n:g.TELE.bonusN};g.B=null;g.show('go');await sleep(30);click($('.isle[data-w="gear"]'));const gem1=g.S.gem,tq3=g.teleBox.q;click($$('#tele .ch')[tq3.a]);ok(g.S.gem===gem1&&/免費/.test($('#enter').textContent),'after '+g.TELE.bonusN+' bonuses a day, a right answer is still free but gives no gem');
 for(const gr of [3,5,7]){g.S.grade=gr;let bad=0;for(let i=0;i<60;i++)for(const id of ['gear','tide']){const t=g.teleQ(id);if(!(t.ch.length===4&&t.a>=0&&t.a<4&&new Set(t.ch).size===4))bad++}ok(!bad,'teleport questions grade '+gr+': 4 different choices');}
 g.S.grade=3;
 // 秘境
 g.B=null;g.show('go');await sleep(30);click($('.isle[data-w="gear"]'));ok(!!$('#dun'),'gear world screen has the 發條迴廊 entrance');click($('.isle[data-w="tide"]')||$('#bk'));
 g.show('go');await sleep(30);click($('.isle[data-w="tide"]'));ok(!$('#dun'),'tide world has no dungeon yet');
 for(const gr of [3,5,7]){let bad=0;for(let i=0;i<300;i++){const q=g.dunQ(gr);if(!(Number.isInteger(q.a)&&q.a>=0&&q.a<q.n&&q.n%12===0))bad++}ok(!bad,'dial questions grade '+gr+' land on a tick');}
 {let bad=0;for(let i=0;i<300;i++){const q=g.dunQ(7);const m=q.q.replace(/−/g,'-').match(/先轉 (-?\d+)°，再轉 (-?\d+)°/);const r=((+m[1]+ +m[2])%360+360)%360;if(r/15!==q.a)bad++}ok(!bad,'grade 7 dial: signed turns add up to the answer angle');}
 g.S.grade=5;g.S.dun=null;g.show('go');await sleep(30);click($('.isle[data-w="gear"]'));click($('#dun'));
 ok(!!$('#dial')&&/轉盤橋 1／2/.test($('.dun h3').textContent),'dungeon floor 1 opens with bridge 1 of 2');
 let dq=g.dunG().q;click($('#dr'));ok(dq.inp===(dq.s+1)%dq.n,'↻ turns one tick');
 // 答錯三次：彈回、換題、自動提示
 for(let k=0;k<3;k++){dq=g.dunG().q;dq.inp=(dq.a+1)%dq.n;click($('#dok'))}
 ok(/彈回/.test($('#dfb').textContent)&&g.dunG().q.hint===3&&g.dunG().i===0,'3 wrong tries: bounces back, new numbers, hints opened, still bridge 1');
 dq=g.dunG().q;dq.inp=dq.a;click($('#dok'));ok(/橋接上了/.test($('#dfb').textContent)&&$('#dok').textContent==='走過橋','right angle connects the bridge');click($('#dok'));
 ok(/轉盤橋 2／2/.test($('.dun h3').textContent),'bridge 2');
 const gem2=g.S.gem;dq=g.dunG().q;dq.inp=dq.a;click($('#dok'));click($('#dok'));ok(/第一層通過/.test($('.dun h3').textContent)&&g.S.gem===gem2+g.DUN.gem,'floor cleared, reward '+g.DUN.gem+' gems');
 g.S.dun={k:g.dayNow(),n:g.DUN.day};g.dunStart();for(let k=0;k<2;k++){dq=g.dunG().q;dq.inp=dq.a;click($('#dok'));click($('#dok'))}const gem3=g.S.gem;ok(/完整獎勵用完了/.test($('#view').textContent)&&g.S.gem===gem3,'after '+g.DUN.day+' clears a day only exp is given');
 click($('#dback'));ok(!!$('#enter'),'back to the gear world screen');
 ok(!errs.length,'no errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAIL':'opq ok');process.exit(fails?1:0);
})();
};


// ===== forge =====（12-23b）裝備強化（鍛造台）、怪物收服（契印、契靈上陣）
SECTIONS['forge']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,H=RBT(w),out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
(async()=>{
 await sleep(300);g.closeDlg();
 ok(BOK(g.BUILD,'12-23b'),'build 12-23b or later');
 ok(g.S.bag.seal===g.CAP.gift,'first play gives '+g.CAP.gift+' 契印石');
 // 鍛造的題目
 for(const gr of [3,5,7])for(const op of ['mix','temp','rune']){let bad=0;for(let i=0;i<200;i++){const q=g.forgeQ(op,gr);if(op==='rune'){if(q.t!=='s'||!q.q.includes(q.zh))bad++}else if(!(q.t==='l'&&Number.isInteger(q.a)&&q.a>=0&&q.a<=q.n&&g.uById(q.uid)))bad++}ok(!bad,'forge '+op+' grade '+gr+': valid operation question');}
 {let bad=0;for(let i=0;i<200;i++){const q=g.forgeQ('mix',7);const m=q.q.match(/(\d+) : (\d+)。你倒了 (\d+) 份銅/);if((+m[3])*(+m[2])/(+m[1])!==q.a)bad++}ok(!bad,'grade 7 ratio: iron = copper × b ÷ a from the question text');}
 {let bad=0;for(let i=0;i<200;i++){const q=g.forgeQ('temp',7);const m=q.q.replace(/−/g,'-').match(/是 (-?\d+)°C，淬火前要再降 (\d+) 度/);if(+m[1]-(+m[2])+15!==q.a)bad++}ok(!bad,'grade 7 temperature: a − b from the question text');}
 // 工坊主
 g.doAct(g.FOBJ.town.find(o=>o.act==='forge'));const fb=$$('.dlg button').find(b=>b.textContent==='使用鍛造台');ok(!!fb,'工坊主 offers the forge');click(fb);
 ok($$('[data-fg]').length===3&&$$('[data-fg]').every(b=>b.disabled),'forge lists 3 items; without materials the buttons are off');
 g.S.gem=200;g.S.mat.gear=20;g.S.mat.tide=20;g.S.mat.rift=3;g.show('forge');ok($$('[data-fg]').every(b=>!b.disabled),'with materials all 3 can be forged');
 const atk0=g.atkMul(),hp0=g.hpMax(),mp0=g.mpMax(),gw=g.gearVal(g.gearOn('w'))/100;
 click($('[data-fg="w"]'));ok(/鍛造/.test($('#pa').textContent),'forge screen with a 鍛造 button');const gem0=g.S.gem,mt0=g.S.mat.gear;
 click($('#pa'));let q=g.B.q;ok(q&&q.t==='l'&&g.S.gem===gem0-2&&g.S.mat.gear===mt0-1,'forging pays 2 gems + 1 gear material, then asks the 熔煉配比 question');
 q.inp=q.a;g.renderQ();click($('#ok'));ok(/完美鍛造/.test($('.fb h3').textContent),'exact answer: 完美鍛造');click($('#go'));
 ok(g.S.gear.w.lv===1&&g.S.gear.w.pf===1&&Math.abs(g.atkMul()-atk0/(1+gw)*(1+gw+g.FORGE.atk+g.FORGE.perfect))<1e-9,'sword +1, attack up '+(g.FORGE.atk*100)+'% + perfect 1%');
 // 差兩格：進度 50%
 click($('#pa'));q=g.B.q;q.inp=q.a>=2?q.a-2:q.a+2;g.renderQ();click($('#ok'));ok(/鍛造品質 50%/.test($('.fb h3').textContent),'two ticks off: quality 50%');click($('#go'));ok(g.S.gear.w.lv===1&&Math.abs(g.S.gear.w.p-.5)<1e-9,'progress 50%, still +1');
 // 全錯：保底 10%
 click($('#pa'));q=g.B.q;q.inp=q.a>=5?q.a-5:q.a+5;g.renderQ();click($('#ok'));click($('#go'));ok(Math.abs(g.S.gear.w.p-.6)<1e-9,'a miss still gives the '+g.FORGE.floor*100+'% floor (now 60%)');
 // 護甲、墜飾
 click($('#pback'));ok(!!$('[data-fg="a"]'),'back to the forge');click($('[data-fg="a"]'));click($('#pa'));q=g.B.q;q.inp=q.a;g.renderQ();click($('#ok'));click($('#go'));ok(g.hpMax()===hp0+g.FORGE.hp,'armor +1: hp +'+g.FORGE.hp);
 click($('#pback'));click($('[data-fg="c"]'));click($('#pa'));q=g.B.q;ok(q.t==='s'&&/墜飾/.test(q.q),'pendant uses the 刻印符文 spelling');g.judge(q.a.split(''));click($('#go'));ok(g.mpMax()===mp0+g.FORGE.mp,'pendant +1: mp +'+g.FORGE.mp);
 // 上限
 g.S.gear.c.lv=g.FORGE.lvMax;g.show('forge');ok($('[data-fg="c"]').disabled&&/最高/.test($('[data-fg="c"]').textContent),'max level stops forging');
 ok(JSON.stringify(g.forgeCost('w',8))===JSON.stringify({gem:30,gear:2,rift:1}),'+9 needs a 裂晶');
 // 收服
 g.S.lv=5;g.S.school='gear';g.S.sk['gear:0']={lv:1,xp:0};g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.S.petOn='';g.S.bag.seal=5;
 const fight=async()=>{g.enterWorld('gear');await sleep(50);g.closeDlg();g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.fieldAct();await H.wait(H.on);await H.begin();while(!R.F.free||R.F.ph==='intro')R.tick(.05);return R.F},R=H.R;
 let F1=await fight();const nm0=R.T.list[0].name;R.tick(.05);ok(!R.capTgt()&&$('#rbcap').hidden,'收服 is off while the foe is healthy');
 F1.fhp=Math.floor(F1.fmax*.08);R.tick(.05);ok(!!R.capTgt()&&!$('#rbcap').hidden&&/收服/.test($('#rbcap').textContent),'the 收服 button shows up when the foe is at 25% or less');ok(!!$('#rbcap img')&&$('#rbcap b').textContent===String(g.S.bag.seal)&&$('#rbcap').textContent.length<=5&&/還有 \d+ 顆/.test($('#rbcap').getAttribute('aria-label')),'收服 is a small icon with the number of 契印石 left');
 const seal0=g.S.bag.seal;click($('#rbcap'));q=g.B.q;ok(q&&(q.t==='l'||q.t==='s')&&g.S.bag.seal===seal0-1&&R.paused,'收服 spends one 契印石, stops the fight and asks an operation question');
 H.judge();ok(/收服了/.test($('.fb').textContent),'full answer at 8% hp: always succeeds');click($('#go'));ok(!R.paused&&await H.over(),'and the fight ends');
 ok(g.S.pets.length===1&&g.S.pets[0].name===nm0&&g.S.petOn===g.S.pets[0].id,'monster becomes a 契靈 and is set to fight');
 ok(/收服/.test($('#rbp').textContent),'the result says so: '+$('#rbp').textContent.slice(0,40));click($('#nx'));
 // 契靈上陣
 F1=await fight();ok(R.T.crew.length===1&&R.T.crew[0].pet===g.S.pets[0]&&F1.crew.length===1,'the 契靈 joins the next battle as an ally');
 const pt=g.S.pets[0];g.S.mast[pt.uid]={streak:0,c:0,t:0};const d0=g.petDmg(pt);g.S.mast[pt.uid]={streak:8,c:8,t:8};const d1=g.petDmg(pt);ok(d1>d0&&d1===Math.round(g.MON.hit*(g.CAP.pow0+g.CAP.pow)*g.lvxTeam()),'契靈 damage grows with mastery ('+d0+' → '+d1+')');
 {F1.crew[0].acc=1;const h0=F1.fhp=F1.fmax;let k=0;while(F1.fhp===h0&&k++<60&&!F1.over){F1.support&&F1.crewTurn?F1.crewTurn():0;R.tick(.1)}ok(F1.fhp<h0||F1.over,'契靈 attacks on its own, no question')}
 // 親密度與覺醒
 pt.aff=g.CAP.aff-1;g.petAff({uid:pt.uid,hint:0});ok(pt.aff===g.CAP.aff&&pt.evo===1,'affinity full + mastery 100% awakens the 契靈');
 // 失敗：逃走
 if(R.F&&!R.F.over){await H.win()}else await H.over();click($('#nx'));g.closeDlg();F1=await fight();F1.fhp=Math.floor(F1.fmax*.2);g.S.bag.seal=1;R.tick(.05);R.capture();H.ans(false);ok(g.S.pets.length===1&&!!R.T.list[0].fled&&await H.over(),'wrong answer: the 契印石 breaks and the monster runs away');click($('#nx'));g.closeDlg();
 // 契靈頁
 g.B=null;g.show('pets');ok($$('[data-po]').length===1&&/上陣中/.test($('#view').textContent),'契靈 page lists the 契靈 as fighting');click($('[data-pk]'));ok(g.S.park.length===1&&!g.S.petOn,'moving to 契靈園 takes it off the team');click($('[data-pb]'));ok(g.S.pets.length===1,'bring it back');
 g.show('bag');ok(!!$('#gofg')&&!!$('#gopt'),'bag links to the forge and 契靈 pages');
 ok(!errs.length,'no errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAIL':'forge ok');process.exit(fails?1:0);
})();
};

// ===== worlds =====
// 用法：node tests.js worlds          測全部開放的世界
//       node tests.js worlds rune     只測一個世界
SECTIONS['worlds']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const only=process.argv[2];
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],g=w.__g,H=RBT(w),S=g.S;g.PTL.on=0;
const click=el=>{if(!el)throw new Error('missing element');const go=()=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(el.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(10)}return false};
let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL '+m)}};
const text=h=>{const e=d.createElement('div');e.innerHTML=h;return e.textContent.trim()};
// 用畫面上的按鈕把目前這一題答對（操作題也真的點）
const solve=()=>{const q=g.B.q,X=g.QT[q.t];
 if(q.t==='c')return click($(`.ch[data-i="${q.a}"]`));
 if(q.t==='n'){for(const ch of String(q.a).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));return click($('.pad button[data-k="確定"]'))}
 if(q.t==='o'){for(const wd of q.a)click($$('[data-w]').find(b=>b.textContent===wd&&!b.disabled));return click($('#ok'))}
 if(q.t==='l')return g.judge(q.a);if(q.t==='s')return g.judge(q.a.split(''));
 if(X.solve)X.solve(q);
 else if(q.t==='glyph'||q.t==='seq')for(const x of q.a)click($$('.qt [data-w]').find(b=>b.textContent===x));
 else if(q.t==='gap')q.a.forEach((x,j)=>{click($(`.qt [data-p="${j}"]`));click($$('.qt [data-w]').find(b=>b.textContent===x))});
 else throw new Error('no solver '+q.t);
 if(X.solve)g.renderQ();click($('#ok'))};
(async()=>{
 await sleep(200);g.closeDlg();g.DRIVE.chest.on=false;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;g.FX.enc=0;g.FX.mon=99999;S.calm=true;
 ok(!errs.length,'boot '+errs.join('|'));
 const ws=g.WORLDS.filter(x=>x.set&&x.foes);
 ok(new Set(ws.map(x=>x.set)).size===ws.length,'科目代號不重複');
 ok(new Set(ws.flatMap(x=>x.foes.map(f=>f[0]))).size===ws.reduce((a,x)=>a+x.foes.length,0),'怪物名稱不重複');
 const npcs=g.FOBJ.town.filter(o=>o.npc).map(o=>o.b[0]+','+o.b[1]);ok(new Set(npcs).size===npcs.length,'師父站的位置不重疊');
 for(const x of ws){if(only&&x.id!==only)continue;const id=x.id,T=m=>id+'：'+m,gs=[3,5,7].filter(k=>k>=x.from),mine=!!g.THEME[id];
  // ---- 題庫 ----
  const codes=new Set();
  for(const gr of gs){const us=g.UNITS[x.set+gr];ok(us&&us.length===5,T(gr+' 年級有 5 個單元'));if(!us)continue;
   ok(us.every(u=>u.id.startsWith(x.set+gr)&&g.UNIT_SEG[u.id]>=1&&g.UNIT_SEG[u.id]<=10),T(gr+' 年級單元代號和單元段'));
   if(mine)ok(us.every(u=>/^[A-Z][a-z]?-[ⅡⅢⅣ]-\d+$|^[\u4e00-\u9fff]{0,2}[1-9A-Za-zⅡⅢⅣ-]+$/.test(u.code||'')),T(gr+' 年級每個單元都有課綱條目：'+us.map(u=>u.code).join()));
   const lit=g.LIT[x.set+gr];ok(lit&&lit.length===2,T(gr+' 年級有 2 題素養題'));
   for(const u of us){const seen=new Set(),dup=new Set();
    for(let i=0;i<60;i++){const q=u.gen();seen.add(q.sig);
     const bad=m=>{if(!dup.has(m+q.sig)){dup.add(m+q.sig);ok(false,T(`${u.id} ${q.sig} ${m}：${text(q.q).slice(0,40)}`))}};
     if(/undefined|NaN|\[object/.test(q.q+q.ex+(q.ch||[]).join()))bad('有壞字');
     if(!(q.h1||u.h1)||!q.ex)bad('缺提示或說明');
     if(q.t==='c'){if(mine&&q.ch.length!==4)bad('選項不是 4 個（'+q.ch.length+'）');if(new Set(q.ch.map(text)).size!==q.ch.length)bad('選項重複');if(!(q.a>=0&&q.a<q.ch.length))bad('答案位置')}
     if(q.t==='n'&&!Number.isFinite(q.a))bad('答案不是數字')}
    if(mine)ok(seen.size>=8,T(`${u.id} 至少 8 種題目（${seen.size}）`))}}
  if(!mine)continue;
  // ---- 操作題 ----
  const kinds=[...new Set([...Object.entries(g.OPQ.sk).filter(([k])=>k.startsWith(id+':')).map(([,v])=>v),g.OPQ.cap[id]])];ok(kinds.length>=2,T('至少兩種操作題：'+kinds.join()));
  for(const gr of gs)for(const k of kinds){const sigs=new Set(),us=g.UNITS[x.set+gr].map(u=>u.id);
   for(let i=0;i<60;i++){const {q}=g.opQ(k,gr);sigs.add(q.sig);
    if(!us.includes(q.uid)){ok(false,T(k+' 的單元不在這個年級 '+q.uid));break}
    if(!q.h1||!q.h2||!q.h3||!q.ex){ok(false,T(k+' 缺提示 '+q.sig));break}
    g.B={mode:'pz',kind:'help',o:{bot:g.BOTS[0],u:{name:''}},wid:id,key:x.set+gr,g:gr,stats:{},seen:new Set(),team:[],total:0,correct:0};q.uname='t';d.querySelector('#app').innerHTML='<div id="panel"></div>';
    g.B.q=q;g.B.ctx={pz:1,unit:{},pzn:'t'};q.hint=0;q.inp='';q.pick=[];q.t0=Date.now();
    try{g.renderQ();solve()}catch(e){ok(false,T(`${k} ${q.sig} ${e.message}`));break}
    if(q.r!==1){ok(false,T(`${k} ${q.sig} 照答案做卻不是全對（${q.r}）`));break}}
   ok(sigs.size>=5,T(`${k} ${gr} 年級至少 5 種（${sigs.size}）`))}
  // ---- 地圖 ----
  const M=g.MAPS[id];ok(M.length===49&&M.every(r=>r.length===36),T('地圖 36×49'));
  const pic=n=>{const e=g.SEA_ISO[n];return e?!!g.SEA_ATLAS[e[0]][n]&&fs.existsSync(DIR+'assets/sea/'+e[0]+'/atlas.webp'):fs.existsSync(DIR+'assets/'+n+'.webp')};ok(g.FOBJ[id].every(o=>!o.n||pic(o.n)),T('擺設圖都在：'+g.FOBJ[id].filter(o=>o.n&&!pic(o.n)).map(o=>o.n)));
  {const bs=g.FOBJ[id].filter(o=>!o.pass&&!/_gate$/.test(o.n||'')).flatMap(o=>{const r=[];for(let j=0;j<o.b[3];j++)for(let i=0;i<o.b[2];i++)r.push((o.b[0]+i)+','+(o.b[1]+j));return r});ok(new Set(bs).size===bs.length,T('擺設不重疊'));ok(bs.every(k=>{const [a,b]=k.split(',').map(Number);return !'#~|'.includes(g.swTile(id,a,b))}),T('擺設不壓牆和水（門柱除外）'))}
  for(const gr of gs){
   S.grade=gr;S.lv=2;S.school='';S.relic={};S.sk={};S.contrib={};g.B=null;g.show('map');g.closeDlg();
   g.show('go');click($(`.isle[data-w="${id}"]`));ok(!!$('#enter')&&!!$('#tele .ch'),T(gr+' 年級進得了世界畫面、有傳送題'));click($('#enter'));
   ok(!!$('.dlg'),T('進場有說明'));g.closeDlg();const F=g.F;ok(F.map===id&&F.mons.length>=g.monN(id)-3&&F.mons.length<=g.monN(id),T('野外有怪'));
   {let bad=0;for(let i=0;i<40;i++){const q=g.teleQ(id);if(q.ch.length!==4||/undefined|NaN/.test(q.q+q.ex))bad++}ok(!bad,T(gr+' 年級傳送陣的題目都有 4 個選項（壞 '+bad+'）'))}
   // 機關：照順序踩石板，走到界痕石
   if(F.pads){$$('#wd .ac').forEach(e=>{e.style.left='-9999px'});g.labUnder(1);const ls=$$('#wd .padl[data-z="'+id+'"]'),top=Math.max(...$$('#wd .ob').map(e=>+e.style.zIndex||0));ok(ls.length===F.pads.ord.length&&ls.every(l=>+l.style.zIndex>top),T(gr+' 年級：石板的字疊在所有擺設上面'));
    ok(F.pads.d.pads.every(([x,y])=>!g.FOBJ[id].some(o=>o.n&&!o.act&&o.b&&[[1,1],[2,2]].some(d=>o.b[0]===x+d[0]&&o.b[1]===y+d[1]))),T(gr+' 年級：石板正前方沒有擺設擋住'))}
   if(F.pads){const P=F.pads,rel=g.FOBJ[id].find(o=>o.act==='relic'),nb=[[1,0],[-1,0],[0,1],[0,-1]];F.mons.length=0;
    const reach=()=>{const q=[[Math.round(F.x),Math.round(F.y)]],seen=new Set([q[0].join()]);while(q.length){const [a,b]=q.shift();for(const [i,j] of nb){const k=(a+i)+','+(b+j);if(seen.has(k)||g.solidT(a+i,b+j))continue;seen.add(k);q.push([a+i,b+j])}}return seen};
    const near=s=>nb.some(([i,j])=>s.has((rel.b[0]+i)+','+(rel.b[1]+j)));const a=reach();
    ok(!near(a),T('石板沒亮之前走不到界痕石'));ok(P.ord.every((_,i)=>a.has(P.d.pads[i].join())),T('每塊石板都走得到'));
    ok(g.mechHelps(rel.b[0],rel.b[1]),T('點界痕石會提示先開機關'));
    const wrong=P.ord.indexOf(P.st.it.length-1);[F.x,F.y]=P.d.pads[wrong];g.padTick();ok(P.at===0&&P.miss===1,T('順序錯了不會亮'));
    for(let k=0;k<P.st.it.length;k++){const i=P.ord.indexOf(k);F.x=17;F.y=45;g.padTick();[F.x,F.y]=P.d.pads[i];g.padTick()}
    ok(P.open===1&&!!$('.dlg')&&near(reach()),T(gr+' 年級照順序踩亮，橋打開'));g.closeDlg();F.busy=false;const gem=S.gem;g.doAct(rel);ok(S.gem>gem,T('拿到界痕石獎勵'));g.closeDlg()}
   // 頭目：從頭打到贏
   F.wins=9;g.fight(g.mkFoe(true));ok(await waitFor(H.on),T('頭目戰開打'));ok(!!$('#b-lit'),T('頭目戰先有一題情報'));click($('#b-lit'));const lit=!!g.B.q&&!!g.B.q.lit;H.ans(true);
   await H.begin(true);ok(H.R.F.intel===2&&H.R.FV.some(v=>v.mv.length>=5),T('讀懂情報，前兩輪加傷害；頭目有五招以上'));await H.win();
   ok(lit&&!!$('#nx')&&/守住/.test($('#nx').textContent),T(gr+' 年級打贏守關頭目，開戰前有素養題'));click($('#nx'));ok(!!$('.res')&&S.cleared[x.set+gr],T('結算畫面、記下通關'));
   // 拜師、五招都用得出來
   g.B=null;g.show('map');g.closeDlg();g.masterTalk(id);const tb=$$('.dlg button').find(b=>b.textContent==='接受試煉');ok(!!tb,T('師父願意收徒'));click(tb);
   await H.win(true);
   ok(S.school===id,T(gr+' 年級通過入門試煉'));click($('#nx'));for(let i=0;i<5;i++)S.sk[id+':'+i]={lv:1,xp:0};
   g.show('school');ok($$('.skrow').length===5,T('流派頁有五招'));
   g.enterWorld(id);g.closeDlg();for(const c of g.CARDDEF.filter(c=>c.w===id))g.cardGive(c.id);S.deck=[...g.CARDDEF.filter(c=>c.w===id).map(c=>c.id),...S.deck].filter((v,i,l)=>l.indexOf(v)===i).slice(0,g.CARD.max||6);
   g.fight(g.mkFoe(false));await waitFor(H.on);const R=H.R;
   for(const sk of g.mySkills()){R.picks=[];for(const k in R.ans)delete R.ans[k];R.again();const cid='sk:'+id+':'+sk.i;click(H.card(cid));const want=g.OPQ.sk[id+':'+sk.i];ok(!want||g.B.q.op===want,T(sk.n+' 出操作題'));ok(!!g.B.q.code,T(sk.n+' 有課綱條目'));H.ans(true);ok(R.ans[cid]&&R.ans[cid].ok,T(sk.n+' 答對就強化'));const c=R.pool().find(z=>z.id===cid);ok(c.mg&&c.v>0&&c.mp>=2&&c.mp<=7,T(sk.n+' 有特效、數值和靈力'))}
   for(const c of g.CARDDEF.filter(c=>c.w===id&&S.deck.includes(c.id))){R.picks=[];for(const k in R.ans)delete R.ans[k];R.again();click(H.card('k:'+c.id));ok(!!g.B.q,T('卡牌 '+c.n+' 有題目'));H.ans(true);ok(R.ans['k:'+c.id].ok,T('卡牌 '+c.n+' 答對就強化'))}
   // 五招真的放出來；短題兩種都出得來；收服
   R.picks=[];await H.begin();{const F2=R.F,sks=g.mySkills().map(R.skCard),go=k=>{for(let i=0;i<k;i++)R.tick(.05)};while(!F2.free||F2.ph==='intro')R.tick(.05);
    for(const c of sks){F2.over='';F2.fhp=F2.fmax=9999;F2.hp=Math.round(F2.max/2);F2.shield=0;F2.cards[0]={...c};F2.mp=10;F2.beats=[];F2.q=null;F2.go('seek',99);const b=[F2.fhp,F2.hp];F2.queue=0;F2.cast("seek");let got=0;for(let i=0;i<44;i++){R.tick(.05);if(c.k==='atk'?F2.fhp<b[0]:c.k==='heal'?F2.hp>b[1]:F2.shield>0||F2.st.block>0)got=1}ok(got,T(c.n+' 放得出來，有效果'))}
    let bad=0;const seen=new Set();for(let i=0;i<24;i++){const q=g.shortPool&&R.shortQ(id,gr);if(!q||!(q.ch.length>=2&&q.ch.length<=4)||!(q.a>=0&&q.a<q.ch.length)||/undefined|NaN/.test(q.q+q.ch.join()))bad++;else seen.add(q.q)}ok(!bad&&seen.size>=6,T(gr+' 年級的短題出得來（'+seen.size+' 種，壞 '+bad+'）'));
    const p0=S.pets.length+S.park.length;F2.q=null;F2.beats=[];F2.go('seek',99);F2.fmax=100;R.T.list[0].boss=false;F2.L[0].max=100;F2.fhp=1;S.bag.seal=1;R.capture();H.ans(true);await H.over();ok(S.pets.length+S.park.length===p0+1,T('契印石收得到怪'));click($('#nx'));g.closeDlg()}
   g.clearTimers();
  }
  // 沒開放的年級：師父不收、招式卡牌不出錯
  if(x.from>3){S.grade=x.from===7?5:3;g.B=null;S.school=id;g.show('map');g.closeDlg();g.masterTalk(id);ok(/才開放/.test($('.dlg').textContent),T('年級不到，師父請你晚點來'));g.closeDlg();ok(g.mySkills().length===0,T('年級不到，招式不能用'));for(const v of ['cards','skills','quests','school','rank','report','shop','dex','guild'])g.show(v);S.school=''}
 }
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(fails?fails+' FAILED / '+n:'all '+n+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};

// ===== spr =====（12-25a）怪物動作圖：待機、攻擊、受擊、倒下的格子都在圖裡。需要 canvas 套件
SECTIONS['spr']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const {loadImage}=require('canvas');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,url:'file://'+FILE});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
let g=null;const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
(async()=>{
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(300);g.closeDlg();g.DRIVE.chest.on=false;
 for(const id of Object.keys(g.SPR).filter(k=>k!=='on')){const R=g.SPR[id],f=DIR+'assets/spr/'+id+'.webp';if(!fs.existsSync(f)||!fs.existsSync(DIR+'assets/'+id+'.webp')){ok(false,id+' 少了圖檔');continue}
  ok(RCIN(R.rc,WSZ(f))&&R.px>0&&R.raw.length===2,id+' 每一格都在圖裡');
  ok(['idle','attack','hurt','down'].every(k=>R.clips[k])&&(R.clips.cast||R.clips.skill)&&Object.values(R.clips).every(c=>c.seq.length===c.n&&c.fps>0&&c.seq.every(i=>R.rc[i])),id+' 五種動作都有，播的格子都存在');
  // 倒下的最後一格貼在地上：最低點離腳底不到身高的一成，也不會比站著高
  if(!['dis'].includes(R.kind)){const L=R.rc[R.clips.down.seq[R.clips.down.n-1]],I=R.rc[R.clips.idle.seq[0]];ok(Math.abs(L[3]-L[5])<I[3]*.12&&L[5]<I[5]*.8,id+' 倒下以後貼著地面')}}
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== magic =====（12-25d 到 12-25f）怪物元素招式：每隻的招式表、施法圖、每一招畫得出來、亂數樣子。需要 canvas 套件
SECTIONS['magic']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const {loadImage}=require('canvas');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,url:'file://'+FILE});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(15)}return false};
let g=null;const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const px=cv=>{const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>200)n++;return n};
(async()=>{
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(300);g.closeDlg();g.DRIVE.chest.on=false;const by=g.MAGIC.by,ids=Object.keys(by);
 ok(ids.filter(k=>!/^(fx|el)_/.test(k)).length===44&&ids.filter(k=>/^el_/.test(k)).length===8&&ids.filter(k=>/^fx_/.test(k)).length===11&&ids.every(k=>g.SPR[k]&&g.SPR[k].clips.cast&&g.MAGIC.POS[k]),'會在戰鬥出現的 44 隻都有招式、施法動作和出招位置');
 const boss=k=>k in {gear_shadow:1,tide_ghost:1,rune_snake:1,forest_tree:1,ridge_eagle:1,law_statue:1,anc_statue:1,tech_loop:1,sun_rush:1,art_wall:1,camp_guide:1};
 for(const w2 of g.WORLDS)for(const f of (w2.foes||[]))if(!by[f[5]])ok(false,f[0]+' 沒有招式');
 for(const id of ids){const L=by[id],R=g.SPR[id],c=R.clips.cast,n=k=>L.filter(m=>m.to===k).length;
  if(/^fx_/.test(id)){ok(L.length===5&&n('one')>=1&&n('many')>=1&&n('all')>=1&&new Set(L.map(m=>m.el)).size>=2&&L.filter(m=>m.el2).length>=1&&new Set(L.map(m=>m.name)).size===5,`${id} 融合怪 5 招：單體 ${n('one')}、多體 ${n('many')}、全體 ${n('all')}，有混合招`)}
  else ok((boss(id)||/^el_/.test(id)?L.length>=5&&L.length<=6:L.length===3)&&n('all')===1&&n('many')>=1&&n('one')>=1&&new Set(L.map(m=>m.el)).size>=3&&new Set(L.map(m=>m.name)).size===L.length,`${id} ${L.length} 招：單體 ${n('one')}、多體 ${n('many')}、全體 ${n('all')}，元素 ${[...new Set(L.map(m=>m.el))].join('')}`);
  ok(c.n===24&&c.seq.every(i=>R.rc[i])&&g.MAGIC.POS[id].src.every(Number.isFinite),id+' 施法動作 24 格都在，出招位置對得到')}
 // 每一招都實際畫一遍：座標都是數字、打中前後看得到東西
 {let bad=[],now;const c={fillStyle:'',fillRect(...q){now++;if(!q.every(Number.isFinite))bad.push('NaN')}},p=g.MAGIC.pen(c,1),a={cx:-20,cy:-90,sx:-60,sy:-80,cx2:40,cy2:-90,sx2:30,sy2:-80,tx:-200,ty:-74,gy:0,mgy:0,mx:0,rw:150,rh:170};
  for(const id of ids)for(const m of by[id]){for(const t of [.2,.5,.66,m.hit+.04,m.hit+.2,1.4]){now=0;if(m.charge)m.charge(p,t,a);m.draw(p,t,a,3,0);if(m.lift||m.both)m.draw(p,t,a,3,1);if(t>.4&&t<1.3&&!now)bad.push(id+m.name+t)}if(!(m.hit>.6&&m.hit<1.1))bad.push(m.name+'時間')}ok(!bad.length,'每一招都畫得出來 '+bad.slice(0,5))}
 // 亂數樣子：同一招換一個亂數就換一種畫法，座標都是數字；連續兩次不會抽到同一個；沒有亂數時樣子固定
 {let h,bad=0;const c={fillStyle:'',fillRect(x,y,a,b){if(!(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(a)&&Number.isFinite(b)))bad++;h=(h*31+x*7+y*13+a)|0}},p=g.MAGIC.pen(c,1),few=[],fix=[];
  for(const id of ids)for(const m of by[id]){const look=(v,sd)=>{h=0;const a={v,cx:-20,cy:-90,sx:-60,sy:-80,cx2:40,cy2:-90,sx2:30,sy2:-80,tx:-200,ty:-74,gy:0,mgy:0,mx:0,rw:150,rh:170};for(const t of [.5,.7,.8,m.hit+.05]){if(m.charge)m.charge(p,t,a);m.draw(p,t,a,sd,0);if(m.lift||m.both)m.draw(p,t,a,sd,1)}return h};
   if(new Set([11,222,3333,44444,5,66,777,8888].map(v=>look(v,3+v))).size<8)few.push(m.name);if(look(0,3)!==look(0,3))fix.push(m.name)}
  ok(!few.length&&!bad,'每一招換亂數都會換樣子 '+few);ok(!fix.length,'同一個亂數畫出來一樣 '+fix);let v=0,same=0;for(let i=0;i<3000;i++){const n=g.MAGIC.dice(v);if(n===v||!(n>0))same++;v=n}ok(!same,'連續兩次不會抽到同一個樣子')}
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== portal ===== 傳送陣：貼進 tests.js 當一個段落（SECTIONS['portal']），也可以單獨跑：GAME_FILE=…/index.html node ptltest.js
const PORTAL=function(FILE){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'}),w=dom.window,d=w.document,g=w.__g,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const errs=[];w.addEventListener('error',e=>errs.push(e.message));w.scrollTo=()=>{};
const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++},sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
(async()=>{
 g.DRIVE.chest.on=false;g.S.grade=7;g.S.lv=5;g.MON.elite.wild=g.MON.elite.party=0;const all=['town',...g.WORLDS.map(x=>x.id)],P=g.PTL,big=2000;
 // 一、擺放：每一界兩座，走得到、不壓東西
 for(const id of all){if(id==='town')g.show('map');else g.enterWorld(id);g.closeDlg();g.F.mons=[];g.F.bots=[];const M=g.MAPS[id],o=g.ptlHost.org(id);let bad=0;const st=id==='town'?[16,24]:[17,M.length-3],seen=new Set([st+'']),q=[st];
  while(q.length){const [x,y]=q.shift();for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){const k=[x+a,y+b];if(y+b<0||y+b>=M.length||seen.has(k+'')||g.solidT(...k))continue;seen.add(k+'');q.push(k)}}
  for(const k of ['g','s'])for(let j=0;j<P.size[k];j++)for(let i=0;i<P.size[k];i++){const x=o[0]+P.at[id][k][0]+i,y=o[1]+P.at[id][k][1]+j;if(g.objAt(x,y)||!seen.has(x+','+y)&&!g.ptlSolid(x,y))bad++}
  ok(!bad,`${g.ptlName(id)}：兩座陣都走得到、沒壓到東西`);ok($$(`#wd .ptl[data-w="${id}"]`).length===2&&$$(`#wg .ptl[data-w="${id}"]`).length===2&&$$(`#wg .ptl.g[data-w="${id}"] .pts`).length===2&&$$(`#wd .ptl.g[data-w="${id}"] .pts`).length===8,`${g.ptlName(id)}：地圖上有大小兩座`);
  const m=g.ptlMid(id,'g');ok(g.goTo(m.x,m.y)&&g.F.path.length>0,`${g.ptlName(id)}：點得到大型陣的中心`);g.F.path=[]}
 g.enterWorld('gear');g.closeDlg();for(let i=0;i<60;i++)g.spawnMon();ok(g.F.mons.every(m=>!g.ptlSafe(m.x,m.y)),'陣的附近不會冒出怪物');
 // 二、點亮
 g.S.ptl={};g.ptlMount();ok(!g.ptlSeen('gear')&&!$('.ptl.on[data-w="gear"]'),'還沒走近：不亮');g.F.mons=[];let m=g.ptlMid('gear','s');g.F.x=m.x+1;g.F.y=m.y+2;g.ptlTick();ok(g.ptlSeen('gear')&&$('.ptl.s.on')&&$('.ptl.g.on.dim'),'走近就亮，一個人時大型陣只有微光');ok($('.toast'),'有提示');
 // 三、狀態和規則
 const st=id=>g.ptlState(id).k;ok(st('gear')==='here'&&st('town')==='far'&&st('tide')==='dark'&&st('novice')==='soon','各種狀態：在這裡、要先站上陣、還沒亮、沒開放');
 g.S.grade=3;ok(st('tech')==='grade'&&/7 年級/.test(g.ptlBox('tech')),'年級還沒到：說明幾年級開放');g.S.grade=7;
 ok(g.ptlRouteTx('gear','ridge')==='往東走 2 界，再往南走 1 界'||/界/.test(g.ptlRouteTx('gear','ridge')),'指路：'+g.ptlRouteTx('gear','ridge'));g.S.grade=3;ok(g.ptlRoute('gear','ridge').every(s=>g.ptlHost.open(s.id)),'指路不經過沒開放的界');g.S.grade=7;
 let b2=0;for(const a of all)for(const b of all)if(a!==b)for(const n of [1,2,3,4]){const c=g.ptlCost(a,b,n);if(!(c>=1&&c===Math.max(1,Math.ceil(g.ptlDist(a,b)/n))&&g.ptlDist(a,b)===g.ptlDist(b,a)))b2++}ok(!b2,'靈力：每格 1 點，全隊平分，除不盡進位');
 let bq=0,nq=0;for(const gr of [3,5,7]){g.S.grade=gr;for(const a of all)for(const b of all)if(a!==b)for(const n of [1,2,3,4])for(let i=0;i<2;i++){const q=g.ptlQ(a,b,n);nq++;if(q.ch.length!==4||new Set(q.ch).size!==4||!(q.a>=0)||/undefined|NaN/.test(q.q+q.ex+q.h1+q.h2+q.ch.join()))bq++}}ok(!bq,`題目 ${nq} 題：都有 4 個不同的選項`);
 // 答案另外算一遍
 {let bad=0;const num=s=>+String(s).replace('−','-').replace(/[^\d.-]/g,'');for(const a of all)for(const b of all)if(a!==b)for(const n of [2,3,4]){g.S.grade=3;let q=g.ptlQ(a,b,n);if(num(q.ch[q.a])!==g.ptlCost(a,b,n))bad++;g.S.grade=7;q=g.ptlQ(a,b,n);if(num(q.ch[q.a])!==g.ptlCost(a,b,n))bad++;q=g.ptlQ(a,b,1);if(a!=='town'&&num(q.ch[q.a])!==g.WMAP.seeds[b==='town'?'city':b][0]-g.WMAP.seeds[a==='town'?'city':a][0])bad++;g.S.grade=5;q=g.ptlQ(a,b,1);if(a!=='town'&&num(q.ch[q.a])!==g.ptlDist(a,b)*1.5)bad++}ok(!bad,'題目的答案和規則算出來的一樣')}
 // 四、大地圖
 g.S.ptl={gear:1,ridge:1,sun:1};g.show('go');ok($$('.ptlm.on').length>=4&&$('.ptlr'),'大地圖上看得到哪些陣亮著');const tap=id=>click($(`.wmap [data-w="${id}"]`));
 tap('novice');ok(/還沒開放/.test($('#ptlp').textContent),'萌芽村：說明沒開放');tap('tide');ok($$('.ptlp').length===1&&/還沒去過/.test($('#ptlp').textContent),'沒去過：請他先走過去');
 tap('ridge');ok(/先站上/.test($('#ptlp').textContent)&&/走到傳送陣/.test($('#ptlp').textContent)&&$('.ptlr').getAttribute('d'),'沒站在陣上：可以一鍵走過去');click($('[data-pg="walk"]'));ok($('#wd')&&g.F.path.length>0,'按了就走過去');
 // 五、一個人傳送
 const stand=(id,k)=>{const c=g.ptlMid(id,k);g.F.x=c.x;g.F.y=c.y;g.F.path=[];g.F.trail=[];g.F.ipNo=null;g.drawActors()};stand('gear','s');g.promptTick();ok($('#ipr')&&/使用傳送陣/.test($('#ipr').textContent),'站上去會問要不要用');click($('#ipyes'));ok($('#wmv'),'按是就打開大地圖');
 tap('ridge');const cost=g.ptlCost('gear','ridge',1);ok($('#ptlp .ch')&&$('[data-pg="go"]').textContent.includes(cost+' 點靈力'),'可以傳：有題目，按鈕寫著 '+cost+' 點');
 g.F.run.php=31;g.F.run.mp=20;P.rate=big?6:1;click($('[data-pg="go"]'));ok(g.PTLR&&g.PTLR.ph==='out'&&$('#ptlb')&&$('.ptl.s.hot'),'開始傳送，擋住其他操作');ok(!g.ptlGo('sun'),'傳送中不會再出發一次');
 ok(await waitFor(()=>g.PTLR&&g.PTLR.ph==='in'),'換到目的地');ok(await waitFor(()=>!g.PTLR),'播完');ok(g.F.map==='ridge'&&g.ptlOn()==='s'&&!$('#ptlb')&&!g.F.busy,'到了萬嶺界的小陣上，可以繼續走');ok(g.F.run.mp===20-cost&&g.F.run.php===31,'只扣靈力，血量延續');
 ok(!$('#hero').classList.contains('ptlmv')&&!$('#hero img').style.scale&&!$('#hero').style.opacity,'人物恢復原樣');g.promptTick();ok(!$('#ipr'),'剛到不會馬上又問');
 // 六、組隊
 g.S.ptl={gear:1,ridge:1,sun:1};g.PARTY=g.BOTS.slice(0,3);g.mapView();g.closeDlg();stand('ridge','s');g.promptTick();ok(/大型傳送陣/.test($('#ipr').textContent),'隊伍站到小陣：請他們去大型陣');ok(st('gear')==='far','隊伍不能用小陣');
 stand('ridge','g');g.promptTick();ok(/使用大型傳送陣/.test($('#ipr').textContent),'隊伍站上大型陣可以用');g.show('go');tap('gear');const c4=g.ptlCost('ridge','gear',4);ok(/4 人的隊伍/.test($('#ptlp').textContent)&&$('[data-pg="go"]').textContent.includes('每人 '+c4),'全隊平分，每人 '+c4+' 點');
 g.F.run.mp=0;tap('gear');ok($('[data-pg="go"]').disabled&&/還差/.test($('[data-pg="go"]').textContent),'靈力不夠：按鈕先鎖住');let q=g.ptlBox.q;click($$('#ptlp .ch')[(q.a+1)%4]);ok($('[data-pn]')&&$('[data-pg="go"]').disabled,'答錯：可以換一題再試');click($('[data-pn]'));q=g.ptlBox.q;const g0=g.S.gem;click($$('#ptlp .ch')[q.a]);ok(!$('[data-pg="go"]').disabled&&/免費/.test($('[data-pg="go"]').textContent)&&g.S.gem===g0+g.TELE.gem,'答對：免費，還有獎勵');
 P.rate=5;click($('[data-pg="go"]'));await waitFor(()=>g.PTLR&&g.PTLR.ph==='in');ok($$('.ac.fol').length===3,'三個隊友也到了');await waitFor(()=>!g.PTLR);ok(g.F.map==='gear'&&g.ptlOn()==='g'&&g.F.run.mp===0,'全隊到了齒輪界的大型陣，沒扣靈力');
 {const c=g.ptlMid('gear','g'),t=[1,3,5].map(i=>g.F.trail[i]);ok(t.every((p,i)=>Math.abs(p.x-c.x-P.seat[P.line[4][i+1]][0])<.01&&Math.abs(p.y-c.y-P.seat[P.line[4][i+1]][1])<.01),'隊友站在各自的位置，沒有疊在一起');ok(Object.values(P.seat).every(s=>!g.ptlSolid(Math.round(c.x+s[0]),Math.round(c.y+s[1]))),'站的位置沒有柱子')}
 g.F.run.mp=9;stand('gear','g');ok(g.ptlState('town').k==='ok'&&g.ptlGo('town'),'也能傳回交界城');await waitFor(()=>!g.PTLR);ok(g.F.map==='town'&&$$('.ac.fol').length===3,'回到交界城');
 g.PARTY=[];g.mapView();g.closeDlg();stand('town','g');g.promptTick();ok(/兩個人以上/.test($('#ipr').textContent),'一個人站到大型陣：請他用小的');stand('town','s');P.rate=6;const mx=g.mpMax();ok(g.ptlGo('sun'),'從城裡出發');await waitFor(()=>!g.PTLR);ok(g.F.map==='sun'&&g.F.run.mp===mx-g.ptlCost('town','sun',1),'從城裡傳送也扣靈力');
 // 七、減少動態
 d.documentElement.classList.add('calm');P.rate=1;stand('sun','s');g.F.run.mp=20;const t0=Date.now();g.ptlGo('gear');ok(!$('.ptlc')||!$('.ptl.hot'),'減少動態：不播特效');await waitFor(()=>!g.PTLR);{const at=g.F.map,dt=Date.now()-t0,e0=Date.now();g.enterWorld('sun');g.closeDlg();g.enterWorld('gear');g.closeDlg();const ld=Date.now()-e0;ok(at==='gear'&&dt<900+ld,'減少動態：'+dt+' 毫秒就到（這台電腦換兩次地圖要 '+ld+'）')}d.documentElement.classList.remove('calm');
 g.enterWorld('gear');g.closeDlg();stand('gear','s');
 // 八、世界介紹頁還在，舊存檔
 g.show('go');tap('ridge');click($('[data-pi]'));ok($('#ptlw .ptlx')&&!$('#enter'),'世界介紹頁也用同一套傳送');
 // 九、特效每一格都畫得出來，數字正常
 {let bad=0,n=0,zero=[];const c={fillStyle:'',globalAlpha:1,fillRect(...a){n++;if(!a.every(Number.isFinite))bad++}},pen=g.MAGIC.pen(c);for(const k of ['s','g'])for(const ph of ['idle','wake','out','in'])for(let t=0;t<(ph==='idle'?3:ph==='wake'?1.1:P.dur[k][ph]);t+=.05){n=0;for(const f of [false,true]){g.ptlFx(pen,{k,ph,t,n:4,P:g.MAGIC.EL.水,Q:g.MAGIC.EL.火},f);if(!(c.globalAlpha>=0&&c.globalAlpha<=1))bad++}if(!n&&t>.2)zero.push(k+ph+t.toFixed(2))}ok(!bad&&!zero.length,'特效每一格都有畫、座標正常 '+zero.join())}
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};
if(typeof SECTIONS==='undefined')PORTAL(process.env.GAME_FILE);else SECTIONS['portal']=()=>PORTAL(FILE);

// ===== seam =====（12-25g）無縫大世界：十二張地圖連在一起、走過交界不換頁、各界進度分開、界霧、結算小卡
SECTIONS['seam']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,H=RBT(w),errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
const P=g.SWP,ids=Object.keys(P),name=id=>id==='town'?g.GAME.city:g.WORLDS.find(x=>x.id===id).name,N4=[[1,0],[-1,0],[0,1],[0,-1]];
const abs=()=>[g.F.x+P[g.F.map].ox,g.F.y+P[g.F.map].oy];
const block=(gx,gy,boss)=>{const z=g.swAt(gx,gy);if(!z||g.swLocked(z))return true;const x=gx-P[z].ox,y=gy-P[z].oy,t=g.swTile(z,x,y);return t==='#'||t==='~'||t==='|'&&!boss||!!g.swObj(z,x,y)||g.ptlSolid&&!!g.ptlPost(z,x,y)};
const RING=g.SW.ring,PAIR=RING.map((a,i)=>[a,RING[(i+1)%11]]);
const flood=(sx,sy,boss)=>{const seen=new Set([sx+','+sy]),q=[[sx,sy]];for(let i=0;i<q.length;i++)for(const [a,b] of N4){const x=q[i][0]+a,y=q[i][1]+b,k=x+','+y;if(!seen.has(k)&&!block(x,y,boss)){seen.add(k);q.push([x,y])}}return seen};
// 不等時鐘，直接一格一格畫面往前走到定點
let T=Date.now();
const tickTo=(gx,gy,max=3000)=>{const p=P[g.F.map];if(!g.goTo(gx-p.ox,gy-p.oy))return {ok:false,seq:[]};let last=abs(),step=0,n=0;const seq=[g.F.map];while(g.F.path.length&&n++<max){T+=33;g.fieldTick();const a=abs();step=Math.max(step,Math.hypot(a[0]-last[0],a[1]-last[1]));last=a;if(g.F.map!==seq[seq.length-1])seq.push(g.F.map)}return {ok:Math.hypot(last[0]-gx,last[1]-gy)<.1,step,seq,n,at:last}};
(async()=>{
 g.DRIVE.chest.on=false;g.MON.elite.wild=g.MON.elite.party=0;g.closeDlg();g.S.grade=7;g.show('map');g.closeDlg();
 // 一、地圖連起來
 ok(ids.length===12&&ids.every(id=>g.MAPS[id]),'十二張地圖都排進大世界');{const s=new Set();const S2=g.SW;for(let y=0;y<S2.dunY-3;y++)for(let x=0;x<S2.W;x++){const a=g.swAt(x,y);if(!a)continue;for(const [u,v] of [[1,0],[0,1]]){const b=g.swAt(x+u,y+v);if(b&&b!==a)s.add([a,b].sort().join('+'))}}
  ok(RING.length===11&&PAIR.every(([a,b])=>s.has([a,b].sort().join('+'))),'十一界圍成一圈，隔壁兩界都相連');ok(RING.every(id=>s.has([id,'town'].sort().join('+'))),'以交界城為中心：十一界都直接接到城外');ok(s.size===22,'沒有多出來的交界（'+s.size+' 條）')}
 {const c=g.SW.c,a=RING.map(id=>{const r=g.swRect(id);return Math.atan2((r[1]+r[3])/2-c[1],(r[0]+r[2])/2-c[0])}),d=a.map((v,i)=>((a[(i+1)%11]-v)+Math.PI*4)%(Math.PI*2));ok(d.every(v=>v>.25&&v<1.1),'每一界占一個方向，順時針排開（相鄰夾角 '+Math.round(Math.min(...d)*57.3)+'–'+Math.round(Math.max(...d)*57.3)+' 度）')}
 const st=[P.town.ox+16,P.town.oy+18];
 for(const gr of [3,5,7]){g.S.grade=gr;const s=flood(...st),bad=[];for(const id of ids){if(g.swLocked(id))continue;let n=0,t=0;for(const [x,y] of g.SW.zc[id]){if(g.swBit(id,x,y)&8||block(x+P[id].ox,y+P[id].oy))continue;t++;if(s.has((x+P[id].ox)+','+(y+P[id].oy)))n++}if(n<t*.9)bad.push(id+n+'/'+t)}
  ok(!bad.length,gr+' 年級：從城裡走得到每一個開放的界 '+bad);ok(![...s].some(k=>g.swLocked(g.swAt(...k.split(',').map(Number)))),gr+' 年級：走不進還沒開放的界（'+(ids.filter(g.swLocked).map(name).join('、')||'全部開放')+'）')}
 g.S.grade=7;
 {const nar=[],S2=g.SW;for(const [a,b] of PAIR){let n=0;for(let y=0;y<S2.dunY-3;y++)for(let x=0;x<S2.W;x++)for(const [u,v] of [[1,0],[0,1]]){const p=g.swAt(x,y),q=g.swAt(x+u,y+v);if((p===a&&q===b||p===b&&q===a)&&!block(x,y)&&!block(x+u,y+v))n++}if(n<20)nar.push(a+b+n)}ok(!nar.length,'每條交界至少 20 格走得過去 '+nar)}
 {const bad=[];for(const id of RING){const dg=g.SW.dg[id],p=P[id],at=(x,y)=>(x+p.ox)+','+(y+p.oy),s=flood(dg.in[0]+p.ox,dg.in[1]+p.oy),b=flood(dg.in[0]+p.ox,dg.in[1]+p.oy,1),k=at(dg.o[0]+18,dg.o[1]+10),o=flood(...st);if(s.has(k)||!b.has(k)||!s.has(at(...dg.exit))||o.has(at(...dg.in))||!o.has(at(...dg.door)))bad.push(id)}ok(!bad.length,'十一座地下城：門口走得到、封印門打開前進不了頭目房、打開後才進得去 '+bad)}
 // 二、走過交界：同一個畫面、位置連續、血量延續
 g.clearTimers();const real=w.Date.now;w.Date.now=()=>T;g.PARTY=g.BOTS.slice(0,2);g.enterWorld('gear');g.closeDlg();g.clearTimers();g.F.calm=1e15;g.F.x=17;g.F.y=44;g.F.trail=[];g.B.php=33;g.B.mp=7;g.B.cd={k:2};
 const fv=$('#fv'),hero=$('#hero'),gm=g.F.mons.map(m=>m.id).join();g.F.wins=2;
 let r=tickTo(P.town.ox+16,P.town.oy+3);ok(r.ok&&r.seq[r.seq.length-1]==='town','從齒輪界一路走進交界城（'+r.seq+'）');ok(r.step<.2,'每一步都連續，沒有跳格（最大 '+(+r.step||0).toFixed(2)+' 格）');
 ok($('#fv')===fv&&$('#hero')===hero&&!$('.res')&&!$('.dlg')&&!$('.ipr'),'沒有換頁、沒有確認、沒有對話框');ok($('.banner').textContent==='交界城'&&/安全區/.test($('#hud').textContent)&&fv.classList.contains('town'),'界名、狀態列跟著換');ok($$('.ac.fol').length===2,'隊友跟著過來');ok(!g.B,'進城就是安全區');
 // 三、各界進度分開，回來還在
 r=tickTo(P.gear.ox+17,P.gear.oy+44);ok(r.ok&&g.F.map==='gear'&&g.F.wins===2,'走回齒輪界，打贏的場數還在（'+g.F.wins+'）');ok(gm.split(',').every(i=>g.F.mons.some(m=>m.id==i)),'怪物也是原來那幾隻');ok(g.B&&g.B.wid==='gear'&&g.B.php===g.hpMax(),'從城裡出來血量是滿的');
 g.B.php=21;g.B.mp=5;g.B.cd={k:3};const b0=g.B;r=tickTo(P.tech.ox+18,P.tech.oy+44);ok(r.ok&&r.seq.join()==='gear,tech','從齒輪界走進隔壁的機巧界（'+r.seq+'）');ok(g.B===b0&&g.B.php===21&&g.B.mp===5&&g.B.cd.k===3,'血量、靈力、冷卻延續');ok(g.B.wid==='tech'&&g.B.key===g.WORLDS.find(x=>x.id==='tech').set+'7'&&g.F.wins===0&&g.F.mons.length>=g.monN('tech')-3,'題庫、怪物、結界換成機巧界的');
 ok(g.F.mons.every(m=>g.WORLDS.find(x=>x.id==='tech').foes.some(f=>f[0]===m.f.name)),'野外是機巧界的怪');
 {const bad=[];for(const id of ids){if(id==='town')continue;const s=id===g.F.map?g.F:g.SWS[id];if(s)for(const m of s.mons)if(!m.fx&&g.swBit(id,m.x,m.y)&7)bad.push(id+m.x+','+m.y)}ok(!bad.length,'交界帶、城郊和地下城門口不放一般怪 '+bad.slice(0,3))}
 // 四、每一條交界都真的走一次
 {const bad=[];g.PARTY=[];g.enterWorld('gear');g.closeDlg();g.clearTimers();const fv2=$('#fv');const s=flood(...st),S2=g.SW,near=(z,c)=>{let b=null,bd=1e9;for(const [x,y] of S2.zc[z]){const X=x+P[z].ox,Y=y+P[z].oy;if(!s.has(X+','+Y))continue;const e=Math.hypot(X-c[0],Y-c[1]);if(e<bd){bd=e;b=[X,Y]}}return b};
  for(const [id,o] of [...PAIR,...RING.map(z=>['town',z])]){const l=[];for(let y=0;y<S2.dunY-3;y++)for(let x=0;x<S2.W;x++){const a=g.swAt(x,y),b=g.swAt(x+1,y);if((a===id&&b===o||a===o&&b===id)&&s.has(x+','+y)&&s.has((x+1)+','+y))l.push([x,y])}
   if(!l.length)for(let y=0;y<S2.dunY-3;y++)for(let x=0;x<S2.W;x++){const a=g.swAt(x,y),b=g.swAt(x,y+1);if((a===id&&b===o||a===o&&b===id)&&s.has(x+','+y)&&s.has(x+','+(y+1)))l.push([x,y])}
   const c=l[l.length>>1],A=near(id,c),Z=near(o,c),p=P[id];g.swTravel(id,A[0]-p.ox,A[1]-p.oy);g.F.calm=1e15;const a=tickTo(...Z),b=a.ok&&tickTo(...A);if(!a.ok||!b.ok||a.seq[a.seq.length-1]!==o||b.seq[b.seq.length-1]!==id)bad.push(id+'>'+o+JSON.stringify([A,Z,a,b]))}
  ok(!bad.length,'22 條交界來回都走得過去 '+bad.slice(0,4));ok($('#fv')===fv2,'全程沒有換過頁')}
 // 五、界霧
 g.S.grade=3;g.PARTY=[];g.enterWorld('gear');g.closeDlg();g.clearTimers();g.F.calm=1e15;const lk=ids.filter(g.swLocked);ok(lk.length>0,'小三有還沒開放的界：'+lk.map(name).join('、'));
 {const pr=PAIR.flatMap(([a,b])=>[[a,b],[b,a]]).find(([a,b])=>!g.swLocked(a)&&g.swLocked(b));ok(!!pr,'找一條通往界霧的交界：'+pr);const [A,o]=pr,p=P[A],s=flood(...st),S2=g.SW;let c=null;for(const [x,y] of S2.zc[A]){const X=x+p.ox,Y=y+p.oy;if(s.has(X+','+Y)&&g.swAt(X+1,Y)===o&&s.has((X-1)+','+Y)){c=[x,y];break}}let dir='r',N=[1,0];if(!c)for(const [x,y] of S2.zc[A]){const X=x+p.ox,Y=y+p.oy;if(s.has(X+','+Y)&&g.swAt(X-1,Y)===o){c=[x,y];N=[-1,0];break}}
  g.swTravel(A,...c);g.F.calm=1e15;ok(!g.goTo(c[0]+N[0]*3,c[1]),'點'+name(o)+'的地面走不過去');
  g.F.keys.clear();let say='';g.F.jv=null;const v0=g.scr2w;for(let i=0;i<60;i++){T+=33;g.F.hold=N[0]>0?'r':'l';g.fieldTick();if(g.F.map!==A)break;say=say||($$('.bub').map(b=>b.textContent).find(t=>/界霧|開放/.test(t))||'')}g.F.hold=null;ok(g.F.map===A,'往那邊推也被界霧擋住');ok(!!say,'撞到界霧會說為什麼過不去：'+say);const nm=[...g.swItems(o).m.values()].join('');ok(nm.includes(name(o))&&/開放/.test(nm),'交界上有開放年級的名牌')}
 // 六、隔壁的戰鬥、換界之後的題目
 w.Date.now=real;g.S.grade=5;g.FX.enc=0;g.enterWorld('law');g.closeDlg();g.swTravel('forest',17,20);await sleep(20);g.closeDlg();const m=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.F.x=m.x;g.F.y=m.y+1;g.engage(m);ok(await waitFor(()=>$('#rb')),'在森羅界遇敵');ok(g.B.wid==='forest','戰鬥屬於森羅界');
 click($$('.b-cd')[0]);ok(g.B.key===g.WORLDS.find(x=>x.id==='forest').set+'5'&&g.UNITS[g.B.key].some(u=>u.id===g.B.q.uid),'題目是森羅界的：'+g.B.q.uname);H.ans(true);
 await H.begin();g.B.total=4;g.B.correct=3;await H.win();ok(g.F.wins===1,'只算森羅界的場數');click($('#nx'));g.closeDlg();ok($('#fv')&&g.F.map==='forest'&&(!g.SWS.law||!g.SWS.law.wins),'回到森羅界，律原界的場數沒變');
 // 七、回城的小卡、看結算
 g.swTravel('town',16,24);const tr=$('.trip');ok(tr&&/打贏 1 場/.test(tr.textContent)&&/3\/4/.test(tr.textContent),'回城小卡：'+(tr||{}).textContent);ok($('#fv')&&!$('.dlg'),'不打斷走路');const at=[g.F.x,g.F.y];click(tr.querySelector('button'));ok(!!$('.res'),'想看才打開結算');click($('#hm'));ok($('#fv')&&g.F.map==='town'&&g.F.x===at[0]&&g.F.y===at[1],'關掉結算還站在原地');
 // 八、打贏頭目那一界從頭開始；換年級清掉各界進度
 g.enterWorld('sun');g.closeDlg();g.F.wins=3;g.result(true);click($('#hm'));g.swTravel('sun',17,44);ok(g.F.wins===0,'守住之後結界重新關上');g.swTravel('town',16,24);g.SWS.sun.wins=2;g.S.grade=7;g.show('map');g.closeDlg();ok(!g.SWS.sun||g.SWS.sun.wins===0,'換年級之後各界重新開始');
 // 九、機關只動自己那一界的
 g.enterWorld('gear');g.closeDlg();g.swTravel('rune',17,30);ok(g.F.pads,'符文界有石板');g.swTravel('gear',17,30);ok(g.F.mech.g1,'齒輪界有轉盤');const v=g.F.mech.g1.v;g.S.calm=1;g.mechStep(g.F.mech.g1);ok(g.F.mech.g1.v===(v+1)%4,'轉盤轉得動');g.swTravel('rune',17,30);g.swTravel('gear',17,30);ok(g.F.mech.g1.v===(v+1)%4,'離開再回來，轉盤停在原來的位置');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== dungeon ===== 頭目地下城：入口在每一界最外圍、走上去就進去、裡面的怪和頭目、封印門、出來、氣氛、減少動態。不需要 canvas
SECTIONS['dungeon']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,H=RBT(w),errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
let T=Date.now();const tick=(n=1)=>{for(let i=0;i<n;i++){T+=33;g.fieldTick()}},walk=(max=2500)=>{let n=0;while(g.F.path.length&&n++<max)tick();return n<max};
(async()=>{
 g.MON.elite.wild=g.MON.elite.party=0;g.FUSE.on=0;g.closeDlg();g.S.grade=7;g.FX.enc=0;const RING=g.SW.ring,SW=g.SW,c=SW.c;
 // 位置：入口在最外圍，門前是空地
 {const bad=[];for(const id of RING){const p=g.SWP[id],q=SW.dg[id],r=g.swRect(id),far=Math.hypot(q.gx-c[0],q.gy-c[1]),mid=Math.hypot((r[0]+r[2])/2-c[0],(r[1]+r[3])/2-c[1]);if(far<mid+15||g.swDeep(id,...q.door)<.9||!g.FOBJ[id].some(o=>o.act==='dun')||g.solidT&&0)bad.push(id);
   for(let y=0;y<3;y++)for(let x=-1;x<2;x++)if(g.swObj(id,q.door[0]+x,q.door[1]+y)||'#~'.includes(g.swTile(id,q.door[0]+x,q.door[1]+y)))bad.push(id+'門前')}ok(!bad.length,'十一座入口都在那一界的最外圍，門前沒有東西擋路 '+bad)}
 {const bad=[];for(const id of RING)for(const [x,y] of SW.zc[id])if(g.swBit(id,x,y)&8&&g.swDeep(id,x,y)<1)bad.push(id);ok(!bad.length,'地下城的格子都算在最深的地方')}
 ok(new Set(RING.map(g.dunName)).size===11&&RING.every(id=>g.DGN.say[id]&&g.DGN.name[id]),'每座地下城都有自己的名字：'+RING.map(id=>g.DGN.name[id]).join('、'));
 {const b=RING.filter(id=>{const o=g.FOBJ[id].filter(o=>o.act==='boss');return o.length!==1||!(g.swBit(id,o[0].b[0],o[0].b[1])&8)});ok(!b.length,'守關頭目都搬進地下城了 '+b)}
 // 走上去就進去
 g.PARTY=g.BOTS.slice(0,2);g.enterWorld('gear');g.closeDlg();g.clearTimers();const real=w.Date.now;w.Date.now=()=>T;g.F.calm=1e15;const q=SW.dg.gear,fv=$('#fv');g.B.php=30;g.swTravel('gear',q.door[0],q.door[1]+6);g.closeDlg();const out0=g.F.mons.map(m=>m.id).join();
 ok(g.goTo(...q.door)&&walk()&&g.swIn(),'走到門口就進到地下城裡面');ok($('#fv')===fv&&!$('.dlg')&&!$('.ipr'),'不用確認、沒有換頁');ok(fv.classList.contains('dun')&&$('.banner').textContent===g.dunName('gear'),'畫面換成地下城，名牌是「'+$('.banner').textContent+'」');ok(g.B.php===30&&g.F.trail.length>0,'血量和隊友都跟著');ok(!!$('.bub')&&$('.bub').textContent===g.DGN.say.gear,'一進去會有一句詭異的話');
 ok(g.F.mons.length===g.DGN.mons&&g.F.mons.every(m=>g.swBit('gear',m.x,m.y)&8)&&g.F.mons.map(m=>m.id).join()!==out0,'裡面有自己的怪（'+g.F.mons.length+' 隻）');{const r=g.lvxRange('gear');ok(g.F.mons.every(m=>m.f.lv>=r.dun[0]&&m.f.lv<=r.dun[1]),'裡面的怪是地下城等級 '+r.dun.join('–'))}
 ok(g.SW.near.size===1&&g.SW.near.has('gear')&&!$$('#wd .bk').some(e=>!e.classList.contains('z-gear')),'看不到別座地下城和外面');
 // 封印門、頭目
 const o=q.o;g.F.mons.length=0;ok(!g.goTo(o[0]+18,o[1]+10),'封印門關著，點頭目房走不過去');g.F.x=o[0]+17;g.F.y=o[1]+14;tick();ok(!!$('.ipr')&&/封印門/.test($('.ipr').textContent),'走近封印門會提示：'+($('.ipr')||{}).textContent);click($('#ipyes'));ok(/再打贏 3 場/.test($('.dlg').textContent),$('.dlg').textContent.slice(0,40));g.closeDlg();
 g.F.wins=3;g.mapView();g.clearTimers();g.F.calm=1e15;ok($('#fv').classList.contains('dun')&&$('.gbar.tbo')&&!$('.gbar.tb'),'打贏 3 場，封印門打開，畫面還是地下城');g.closeDlg();ok(g.goTo(o[0]+18,o[1]+10)&&walk()&&g.F.y<o[1]+12,'走得進頭目房');
 const bo=g.FOBJ.gear.find(x=>x.act==='boss');g.doAct(bo);ok(/守關頭目/.test($('.dlg').textContent)&&$('.dlg').textContent.includes('Lv '+g.lvxRange('gear').boss),'頭目在最裡面等你');g.closeDlg();
 // 出來
 ok(g.goTo(...q.exit)&&walk()&&!g.swIn(),'走到出口就回到外面');ok(!$('#fv').classList.contains('dun')&&$('.banner').textContent==='齒輪界'&&Math.hypot(g.F.x-q.out[0],g.F.y-q.out[1])<1,'站在入口前面，畫面恢復');ok(out0.split(',').every(i=>g.F.mons.some(m=>m.id==i)),'外面的怪還是原來那幾隻');tick(5);ok(!g.swIn(),'不會一出來又被吸進去');
 g.F.x=q.out[0];g.F.y=q.out[1]+3;tick();ok(g.goTo(...q.door)&&walk()&&g.swIn()&&g.F.wins===3,'可以再進去，場數還在');g.swTravel('town',16,24);ok(g.F.map==='town'&&!$('#fv').classList.contains('dun'),'從裡面直接回城也正常');g.swTravel('gear',q.door[0],q.door[1]+6);ok(!g.swIn()&&g.F.mons.every(m=>!(g.swBit('gear',m.x,m.y)&8)),'再回來是外面的怪');
 // 每一座都進得去、打得到、出得來
 {const bad=[];g.PARTY=[];for(const id of RING){g.enterWorld(id);g.closeDlg();g.clearTimers();g.F.calm=1e15;const k=SW.dg[id];g.swTravel(id,k.door[0],k.door[1]+3);g.swDive(1);g.F.mons.length=0;g.F.wins=3;const a=g.swIn()&&g.goTo(k.o[0]+18,k.o[1]+9)&&walk(),b=a&&g.goTo(...k.exit)&&walk()&&!g.swIn();if(!a||!b)bad.push(id)}ok(!bad.length,'十一座都能從門口走到頭目房再走出來 '+bad)}
 // 裡面遇敵、回來還在裡面；倒下回城
 w.Date.now=real;g.S.grade=5;g.enterWorld('tide');g.closeDlg();g.swTravel('tide',...SW.dg.tide.out);g.swDive(1);await sleep(20);const m=g.F.mons[0];g.F.busy=false;g.F.x=m.x;g.F.y=m.y;g.engage(m);ok(await waitFor(()=>$('#rb')),'裡面的怪碰到會開打');await H.win();ok(!/北邊/.test($('#rbp').textContent),'結算文字沒有再寫北邊');click($('#nx'));g.closeDlg();ok(g.swIn()&&$('#fv').classList.contains('dun')&&g.F.wins===1,'打完還在地下城裡');
 // 光影
 {const l=g.swLit('tide');ok(l.l.length>=6&&/^#/.test(l.dark),'裡面有 '+l.l.length+' 處光源，其他地方是暗的')}
 g.S.calm=1;d.documentElement.classList.add('calm');g.swTravel('tide',...SW.dg.tide.out);g.swDive(1);ok(g.swIn()&&!$('.iris'),'減少動態：直接切換，不播轉場');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== fuse =====（fx）交界融合怪：只在交界附近隨機出現、每次弱點不同、出手前挑題目、加卡牌強化、答錯、招式和攻擊卡也走同一套、獎勵。不需要 canvas
SECTIONS['fuse']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,H=RBT(w),errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
(async()=>{
 g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.closeDlg();g.S.grade=7;g.FX.enc=0;g.PARTY=[];const SW=g.SW,RING=SW.ring;
 ok(Object.keys(g.FUSE.mon).length===11&&RING.every((a,i)=>g.fuseKey(a,RING[(i+1)%11])),'十一條交界各有一隻融合怪：'+Object.values(g.FUSE.mon).map(m=>m[0]).join('、'));
 // 出現：交界附近才會、同時一隻、離開就消失
 g.enterWorld('gear');g.closeDlg();g.clearTimers();const go=(id,nb)=>{const l=SW.bc[id].filter(([x,y])=>SW.ids[SW.P[(y+g.SWP[id].oy)*SW.W+x+g.SWP[id].ox]]===nb&&!g.swObj(id,x,y));const c=l[l.length>>1];g.swTravel(id,...c);g.closeDlg();g.F.calm=1e15};
 const real=w.Date.now;let T=real();w.Date.now=()=>T;const spin=n=>{for(let i=0;i<n;i++){T+=700;g.fuseTick()}},fx=()=>[...SW.near].flatMap(z=>((z===g.F.map?g.F:g.SWS[z])||{mons:[]}).mons).filter(m=>m.fx);
 {const c=SW.wild.gear[0].slice().sort((a,b)=>g.swNear('gear',...b).d-g.swNear('gear',...a).d)[0];g.swTravel('gear',...c);SW.fxAt=0;spin(80);ok(!fx().length,'離交界遠的地方不會出現（離 '+g.swNear('gear',...c).d+' 格）')}
 go('gear','tech');SW.fxAt=0;spin(3);ok(!fx().length,'剛走近不會馬上跳出來');spin(80);ok(fx().length===1,'在交界附近待一下，會隨機冒出一隻，而且只有一隻');const m=fx()[0];ok(m&&g.isBand(m.x,m.y)&&m.f.fx.key==='gear+tech'&&Math.hypot(m.x-g.F.x,m.y-g.F.y)>=4,'站在齒輪界和機巧界的交界帶上：'+m.f.name);
 g.drawMons();ok($$('.ac.fus').length===1&&/融合・/.test($('.ac.fus').textContent)&&/Lv \d+/.test($('.ac.fus').textContent),'地圖上看得到：'+$('.ac.fus').textContent);ok(m.f.lv===g.lvxFuse('gear','tech',m.x,m.y),'等級照站的地方（Lv '+m.f.lv+'）');
 {const p0=[m.x,m.y];for(let i=0;i<40;i++){T+=700;g.monTick()}ok(g.isBand(m.x,m.y),'走來走去都不會離開交界帶 '+p0+' → '+[m.x,m.y])}
 g.swTravel('gear',...SW.dg.gear.out);g.F.x-=0;spin(2);ok(!fx().length||Math.hypot(m.x-g.F.x,m.y-g.F.y)<=g.FUSE.life,'走遠了就會消失');
 {const bad=[];for(const [i,a] of RING.entries()){const b=RING[(i+1)%11];go(a,b);g.F.mons=g.F.mons.filter(x=>!x.fx);const s=g.fuseSpawn(b);if(!s||s.f.art==null||s.f.need<3)bad.push(a+b);else g.F.mons=g.F.mons.filter(x=>x!==s)}ok(!bad.length,'十一條交界都放得出來 '+bad)}
 w.Date.now=real;
 // 開打
 g.S.lv=5;g.S.deck=['g_tick','g_grid','g_scale','t_echo'];g.S.cards={};for(const id of g.S.deck)g.S.cards[id]={lv:1};go('gear','tech');const s=g.fuseSpawn('tech'),R=H.R;g.F.calm=0;g.F.x=s.x;g.F.y=s.y;g.engage(s);ok(await waitFor(H.on),'碰到就開打');ok(/弱點每次都不一樣/.test($('#rbp').textContent),'戰前就說明要挑弱點');
 ok($$('.b-fxb').length===3,'先出現三個弱點讓你挑：'+$$('.b-fxb b').map(e=>e.textContent).join('、'));{const l=R.T.fx;ok(l[0].w==='gear'&&l[1].w==='tech'&&new Set(l.map(x=>x.uid)).size===3&&l[2].deep,'兩界各一個、再加一個比較難的裂縫核心')}
 ok($('#b-go').disabled,'還沒挑之前不能開打');click($$('.b-cd')[0]);ok(!g.B.q,'也不能先答卡牌的題目');
 const uid=R.T.fx[0].uid;click($('[data-fx="1"]'));click($('[data-fx="0"]'));ok($('[data-fx="0"]').getAttribute('aria-checked')==='true','還沒答題之前可以改挑');
 click(H.card('k:g_tick'));ok(g.B.q.uid===uid,'卡牌的題目從挑的弱點出（'+g.B.q.uname+'）');H.ans(true);ok($$('.b-fxb').every(b=>b.disabled),'答過題就不能再換弱點');
 click(H.card('k:t_echo'));H.ans(true);click(H.card('k:g_grid'));H.ans(false);ok(await H.begin(),'五張卡帶進場');
 {const by=k=>R.F.cards.find(c=>c.id===k);ok(by('k:g_tick').bx===1.5&&by('k:t_echo').bx===1.3&&!by('k:g_grid').boost,'和弱點同一科的卡 +50%，其他科 +30%，答錯的照原本')}
 {const seen=[];for(let i=0;i<6;i++)seen.push(g.fuseTopics(s.f).map(x=>x.uid).join());ok(new Set(seen).size>=3,'每次遇到的弱點都會換')}
 // 短題也從兩界出
 {const ws=new Set();for(let i=0;i<8;i++){const q=R.F.o.ask('must');ws.add(q.uid?q.uid.slice(0,2):'?');if(!(q.ch.length>=2&&q.a>=0&&q.a<q.ch.length))ok(false,'短題選項不對')}ok(ws.size>=1,'戰鬥中的短題出得來（'+[...ws].join('、')+'）')}
 // 不能收服、打贏的獎勵
 R.F.fhp=1;ok(!R.capTgt(),'融合怪不能收服');const mat=JSON.stringify([g.S.mat.gear||0,g.S.mat.tech||0]),mon=s;await H.win();ok((g.S.mat.gear||0)+(g.S.mat.tech||0)>=JSON.parse(mat).reduce((a,b)=>a+b)+4,'打贏拿到兩界的素材');ok(!!(g.S.mdex||{})[s.f.name],'記進圖鑑');click($('#nx'));g.closeDlg();ok(!g.F.mons.includes(mon),'地圖上那隻不見了');
 g.show('dex');{const t=($('#app')||{}).textContent||'';ok(/交界融合怪/.test(t)&&t.includes(s.f.name),'圖鑑有融合怪那一區 '+t.slice(0,60))}
 // 十一隻都遇得到、挑得到弱點、打得倒
for(const [i,a] of RING.entries()){const b=RING[(i+1)%11],key=g.fuseKey(a,b),art='fx_'+key.replace('+','_');g.show('map');go(a,b);g.F.mons=g.F.mons.filter(x=>!x.fx);const m2=g.fuseSpawn(b);g.F.calm=0;g.F.busy=false;g.F.x=m2.x;g.F.y=m2.y;g.engage(m2);await waitFor(H.on);
  const n=$$('.b-fxb').length,id=R.FV[0].id,L=R.FV[0].mv.length;await H.begin(true);const up=R.F.cards.filter(c=>c.boost).length,done=await H.win();
  ok(R.T.list[0].name===g.FUSE.mon[key][0]&&id===art&&L===5&&n===3&&up===5&&done,g.WORLDS.find(z=>z.id===a).name+'和'+g.WORLDS.find(z=>z.id===b).name+'：遇到'+R.T.list[0].name+'，挑弱點，打倒');if($('#nx'))click($('#nx'));g.closeDlg();g.clearTimers()}
 // 小三：還沒開放的界不會冒出來
 g.S.grade=3;g.show('map');g.closeDlg();g.enterWorld('gear');g.closeDlg();g.clearTimers();const lk=g.SWP.gear.nb.filter(z=>g.swLocked(z));ok(true,'小三齒輪界旁邊還沒開放的：'+(lk.join('、')||'沒有'));for(const z of lk){go('gear',z);SW.fxAt=0;let t=real();w.Date.now=()=>t;for(let i=0;i<60;i++){t+=700;g.fuseTick()}w.Date.now=real;ok(!g.F.mons.some(x=>x.fx),'隔壁還沒開放，不會冒出融合怪')}
  ok(!JSON.stringify(g.S).includes('data:image'),'存檔裡沒有塞進內嵌的圖');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== heroes =====（hx）主角出招：十一派 55 招對得到、畫得出來、單體多體全體打到幾個人、守護回復、動作圖、翻面、重畫、按得快、減少動態。需要 canvas 套件
// 主角造型（hk）：圖檔和格子、左右手、起步和減速、選形象、設定、戰鬥動作。需要 canvas 套件
// 測試環境沒有真的下載，hkOn 直接把 assets/hero 的 json 放進去；canvas 套件讀不了 webp，用同樣大小的假圖，只驗位置
async function hkOn(w,keys){
 const fs=require('fs'),g=w.__g,H=DIR+'assets/hero/',J=n=>JSON.parse(fs.readFileSync(H+n+'.json','utf8'));
 const fake=rs=>{const W=Math.max(...rs.map(r=>r[0]+r[2])),Hh=Math.max(...rs.map(r=>r[1]+r[3])),c=w.document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d');x.fillStyle='#c84';for(const r of rs)x.fillRect(r[0],r[1],r[2],r[3]);Object.assign(c,{complete:true,naturalWidth:W,naturalHeight:Hh});return c};
 const n=J('npc'),done={j:Promise.resolve(1),m:Promise.resolve(1),t:Promise.resolve(1),b:Promise.resolve(1)};
 g.hkNpc={j:n,s:fake(Object.values(n).flatMap(v=>v.i)),q:fake(Object.values(n).flatMap(v=>v.q.flat()))};
 for(const k of keys){const j=g.hkMake(J(k[0]),+k[1]),by={};for(const c of Object.values(j.clips))(by[c.s]=by[c.s]||[]).push(...c.r.flat());by.b=Object.values(j.battle).flat();const im={};for(const s in by)im[s]=fake(by[s]);g.HKD[k]={j,im,p:{...done,j:Promise.resolve(j)}}}
 {const r=g.HG.R;g.HG.im=fake(r.map(t=>[t[0],t[1],t[2],t[3]]));g.HG.p=Promise.resolve()}
 g.HK.keep=1;g.HK.live=1;return k=>g.HKD[k].j;   // 測試時十二套都留著
}
SECTIONS['hero3d']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
let bad=0,n0=0;const ok=(c,m)=>{n0++;console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const g=w.__g;await sleep(200);ok(g.HK.live===0&&!!$('#hero'),'載不到圖的環境照樣進遊戲');
 const SETS=['A','B','C'].flatMap(a=>[1,2,3,4].map(b=>a+b)),H=DIR+'assets/hero/';
 ok(['A','B','C'].every(k=>['.json','_m.webp','_r.webp','_b.webp','_l.webp'].every(e=>fs.existsSync(H+k+e)))&&['npc.json','npc_s.webp','npc_r.webp','npc_town.webp'].every(f=>fs.existsSync(H+f)),'三個形象的圖都在');
 const J=await hkOn(w,SETS);
 // 每一套：張數、方向、位置不超出圖、腳底在圖裡
 const size=f=>{const b=fs.readFileSync(H+f),t=b.toString('latin1',12,16);if(t==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];if(t==='VP8L'){const v=b.readUInt32LE(21);return [(v&0x3fff)+1,((v>>>14)&0x3fff)+1]}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff]};
 {const wrong=[];for(const k of SETS){const j=g.HKD[k].j,sz={m:size(k[0]+'_m.webp'),r:size(k[0]+'_r.webp'),b:size(k[0]+'_b.webp')},C=j.clips;if(C.run.n!==16||C.walk.n!==16||C.idle.n!==8)wrong.push(k+' 動作數');
   for(const c in C){if(C[c].r.length!==16)wrong.push(k+c+' 方向');for(const row of C[c].r)for(const r of row)if(!r||r[0]+r[2]>sz[C[c].s][0]||r[1]+r[3]>sz[C[c].s][1]||r[4]<0||r[4]>r[2]||r[5]<=0)wrong.push(k+c)}
   for(const c in g.HK.bat)for(const s of 'R'){const q=j.battle[c+'_'+s];if(!q||q.some(r=>!r||r[0]+r[2]>sz.b[0]||r[1]+r[3]>sz.b[1]))wrong.push(k+c+s)}}ok(!wrong.length,'十二套的每一格都切得到 '+wrong.slice(0,4))}
 {const T=k=>J(k).tall;ok(['A','B','C'].every(a=>T(a+1)<T(a+2)&&T(a+2)<T(a+3)&&T(a+3)<T(a+4)),'四個年級一個比一個高 '+[1,2,3,4].map(i=>(T('A'+i)/g.HK.grid).toFixed(2)+' 格').join('、'));ok(['A','B','C'].every(a=>J(a+1).runC<J(a+4).runC),'腿長的步幅比較大')}
 // 方向：畫面往右是 90 度、往下 0、往上 180
 {const sc=(x,y)=>{const v=g.scr2w(x,y);return Math.round(g.hkYaw(v.x,v.y))};ok(sc(1,0)===90&&sc(0,1)===0&&Math.abs(sc(0,-1))===180&&sc(-1,0)===-90,'畫面方向對得上人物朝向')}
 // 地圖上：主角、路人都換成新的圖；換手不出錯
 g.S.look='A';g.S.grade=5;g.S.hand='L';g.show('map');await sleep(250);ok(!!$('#hero canvas.hkc')&&g.hkMine()==='A2','地圖上的主角是山徑拓荒者');
 {const at=(C,k)=>C.r[4][k].join();ok(SETS.every(k=>{const c=J(k).clips;return c.run.s==='r'&&c.run_start.n===6&&[0,1,2,3].every(q=>c['run_stop'+q].n===7&&at(c['run_stop'+q],6)===at(c.run_stop0,6))&&new Set([0,1,2,3].map(q=>at(c['run_stop'+q],0))).size===4}),'跑步有自己的圖，四種停步最後都接回同一個站姿');
  ok(Math.abs(J('A2').runC*100/136-2.24)<.02,'跑一圈 2.24 格，和圖裡的步子一樣大');
  const M=g.hkW,F=g.F,seen=[];F.mons=[];F.path=[];F.busy=true;const run=(n,v)=>{for(let i=0;i<n;i++){F.x+=v/60;g.hkHero(1/60);seen.push(M.st+':'+M.q+':'+M.f)}},x0=F.x;F.hkb=0;F.hkm=1;M.st='idle';M.t=0;M.x=F.x;M.y=F.y;
  run(11,2);ok(M.st==='start'&&Math.abs(M.ph-.56)<1e-9,'起步的時候步子先不走');run(4,4.2);ok(M.st==='go'&&M.q==='run','接著跑起來');
  const p=M.ph;run(20,4.2);ok(Math.abs((M.ph-p+1)%1-20*4.2/60/2.24%1)<.02,'跑多遠、腳就走多少');
  run(30,1.2);ok(M.q==='walk','慢下來變成走路');run(30,4.2);ok(M.q==='run','快了又跑');run(5,0);ok(M.st==='stop'&&/^run_stop/.test(M.q),'停下來');
  run(1,4.2);ok(M.st==='start'&&M.t>.1,'還沒停穩又跑，從半路接');run(20,4.2);run(40,0);ok(M.st==='idle','站好');F.x=x0;M.x=x0;F.busy=false;
  const im=g.HKD.A2.im,r=im.r;im.r=null;M.st='idle';run(30,4.2);ok(M.q==='walk'&&!errs.length,'跑步的圖還沒載到，先用走路的');im.r=r;run(40,0);F.x=x0;M.x=x0;
  const n=g.hkNpc.j;ok(SETS.every(k=>n[k].q.length===8&&n[k].q.every(a=>a.length===8))&&n.A2.q[2][1].join()!==n.A2.r[2][1].join(),'隊友和選形象用新的跑步，路人還是走路')}
 g.S.hand='R';g.hkHero(.016);g.hkCrowd(.016);ok(!errs.length,'慣用手改左手、路人都畫得出來 '+errs.slice(0,2));g.S.hand='L';
 for(const [gr,k] of [[1,'A1'],[3,'A2'],[7,'A3'],[10,'A4']]){g.S.grade=gr;ok(g.hkMine()===k,gr+' 年級用 '+k)}g.S.grade=5;
 {const J2=k=>J(k),miss=[];for(const k of ['A2','A3','B2','B3','C2','C3']){const j=J2(k);if(!j.battle||!j.battle.walk_R||j.battle.walk_R.length!==12||!j.battle.melee_R)miss.push(k)}ok(!miss.length,'小學高年級、國中的主角都有戰鬥用的跑步、閃避動作 '+miss)}
 // 設定：三選一
 g.settings();ok($$('#hk3 button').length===3&&$('#hk3 [aria-pressed="true"]').dataset.v==='A','設定頁有主角形象');$('#hk3 [data-v="C"]').click();ok(g.S.look==='C'&&g.hkMine()==='C2','設定頁換造型');
 // 選形象：新玩家、舊玩家
 {let went=0;g.S.look='';g.closeDlg();g.S.lv=1;g.S.exp=0;g.S.cleared={};g.S.own=[];g.show('map');g.hkPick(()=>went++);await sleep(30);ok($('.hkt h2').textContent==='選你的樣子','新玩家先選形象');$$('.hks')[2].click();ok($('.hkb h3').textContent==='遠征領航員','點旁邊的人就換');
  // 12-26d：人物小一半，三個人都有名字、站同一排；大小對齊螢幕像素；放不下會再縮
  ok($$('.hkr .hks').length===3&&$$('.hks').map(b=>b.textContent).sort().join()===g.HK.looks.map(l=>l[1]).sort().join()&&$('.hks[data-d="0"]').textContent===$('.hkb h3').textContent&&$('.hks[data-d="0"]').getAttribute('aria-pressed')==='true','三個人腳下都有名字，中間那位就是選到的');
  {const old=(W,H,r)=>Math.min(W/390,H/700)*Math.min(2,r)*2.15*166/Math.min(2,r),bad=[];for(const [W,H,st,r] of [[360,640,380,2],[375,667,400,2],[390,760,500,3],[430,850,590,3],[768,1024,760,2],[1280,720,460,1],[1440,900,640,2]]){const q=g.hkFit(W,H,st,r),z=q.h/old(W,H,r);if(z<.36||z>.62||!Number.isInteger(q.on)||q.h+50>st+1||q.side>=q.on)bad.push([W,H,r,q.on,q.side,q.h,z.toFixed(2)].join(' '))}ok(!bad.length,'手機、平板、電腦：人物是原本的四到六成，不會糊、放得下 '+bad);
   const q=g.hkFit(740,360,280,2);ok(q.h+50<=280&&q.h>=60,'手機橫放也放得下（'+q.h+' px 高）')}
 $('#hkgo').click();await sleep(50);ok(g.S.look==='C'&&went===1&&!$('.hkp'),'選好就出發');
  g.S.lv=6;g.hkPick(()=>went++);await sleep(30);ok($('.hkt p').textContent.includes('進度都不變'),'已經在玩的人看到的說明');$('#hkgo').click();await sleep(50);ok(went===2,'按下去就繼續')}
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));console.log(bad?bad+' FAILED':'all '+n0+' passed');process.exit(bad?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};
// NPC 新造型（np）：圖檔和格子、城裡待機、流派頁、試煉的普攻／招式／受擊／倒下。不需要 canvas 套件
SECTIONS['npcs']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
let bad=0,n0=0;const ok=(c,m)=>{n0++;console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const g=w.__g,NP=g.NP;await sleep(200);const SID=Object.keys(g.SCHOOLS);
 {const wrong=[];for(const k of SID){const R=g.SPR['npc_'+k];if(!R){wrong.push(k+' 沒有動作');continue}if(!RCIN(R.rc,WSZ(DIR+'assets/spr/npc_'+k+'.webp')))wrong.push(k+' 尺寸');for(const c of ['idle','attack','skill','hurt','down'])if(!R.clips[c]||R.clips[c].seq.some(i=>!R.rc[i]))wrong.push(k+c)}
  ok(SID.length===11&&!wrong.length,'十一位師父都有待機、普攻、招式、受擊、倒下 '+wrong)}
 {const z=WSZ(DIR+'assets/hero/npc_town.webp'),wrong=[];for(const k of [...SID,'guild']){const t=NP.town[k];if(!t||t.length!==8||!RCIN(t,z))wrong.push(k)}ok(!wrong.length,'城裡十二位、每位 8 格都切得到 '+wrong)}
 g.show('map');const ns=$$('.ac.npc');ok(ns.length===12&&ns.every(e=>NP.town[e.dataset.np])&&ns.every(e=>/npc_\w+\.webp$/.test(e.querySelector('img').src)),'城裡十二位都對得到自己的圖');
 ok(ns.every(e=>+e.style.getPropertyValue('--ah')>1),'名牌高過頭頂 '+ns.map(e=>e.style.getPropertyValue('--ah')).join('、'));
 // 公會接待（01-02a）：人和別人一樣高，旁邊空一格，名牌才不會蓋到臉；復盤的頭像只取上半截
 {const H=k=>NP.town[k].map(r=>r[5]),m=Math.max(...SID.map(k=>Math.max(...H(k)))),q=H('guild');ok(q.every(h=>Math.abs(h-m)<=6),'公會接待站著的高度和師父一樣 '+q.join('、'));
  const P=g.FOBJ.town.filter(o=>o.npc),G=P.find(o=>o.npc==='quest'),near=P.filter(o=>o!==G&&Math.max(Math.abs(o.b[0]-G.b[0]),Math.abs(o.b[1]-G.b[1]))<2).map(o=>o.npc);ok(!near.length,'公會接待旁邊一格沒有站別的師父 '+near);
  const wrong=P.filter(o=>g.MAPS.town[o.b[1]][o.b[0]]==='~'||g.MAPS.town[o.b[1]][o.b[0]]==='#').map(o=>o.npc);ok(!wrong.length,'十二位都站在走得到的地上 '+wrong)}
 g.npTown(.016);ok(!$('.ac.npc canvas'),'新圖載不到時就用不會動的小圖');
 // 試煉
 g.S.grade=7;for(const k of SID){g.S.school='';g.startTrial(k);if(g.RB.FV[0].id!=='npc_'+k||!g.RB.T.o.trial)ok(false,k+' 試煉沒有接到動作圖')}ok(true,'十一場試煉都接到動作圖');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));console.log(bad?bad+' FAILED':'all '+n0+' passed');process.exit(bad?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};
SECTIONS['heroes']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const {loadImage}=require('canvas');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,url:'file://'+FILE});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),waitFor=async(fn,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(15)}return false};
let g=null;const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const px=cv=>{if(!cv)return 0;const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>200)n++;return n};
(async()=>{
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(300);g.closeDlg();await hkOn(w,['A','B','C'].flatMap(a=>[1,2,3,4].map(b=>a+b)));g.S.look='A';g.S.hand='L';g.S.grade=5;g.show('map');await sleep(50);g.DRIVE.chest.on=false;const TO=['one','many','guard','heal','all'];
 // 招式表
 const all=[];for(const [sid,sc] of Object.entries(g.SCHOOLS))sc.skills.forEach((s,i)=>all.push({...s,sid,i,lv:1}));
 ok(all.length===55&&all.every(s=>g.hxM(s)&&g.MAGIC.HERO.find(h=>h.sk.includes(g.hxM(s))).name===g.SCHOOLS[s.sid].name),'十一派 55 招都對得到特效 '+all.filter(s=>!g.hxM(s)).map(s=>s.n));
 ok(all.every(s=>{const t=g.hxM(s).to;return s.t==='guard'?t==='guard':s.t==='heal'?t==='heal':s.t==='area'?t==='all':t==='one'||t==='many'}),'種類和遊戲裡的一樣');
 for(const sid in g.SCHOOLS){const L=all.filter(s=>s.sid===sid);ok(TO.every(k=>L.filter(s=>g.hxM(s).to===k).length===1),g.SCHOOLS[sid].name+'：'+L.map(s=>s.n+'（'+g.hxKind(s)+'）').join('、'))}
 {let bad=[],now;const c={fillStyle:'',fillRect(...q){now++;if(!q.every(Number.isFinite))bad.push('NaN')}},p=g.MAGIC.pen(c,0);
  for(const s of g.MAGIC.HERO)for(const m of s.sk)for(const v of [1,77,4321])for(const tx of [160,-160]){const a={v,cx:40,cy:-90,sx:60,sy:-80,cx2:0,cy2:0,sx2:0,sy2:0,tx,ty:-74,gy:0,mgy:0,mx:0,rw:90,rh:150};for(const t of [.2,.5,.75,m.hit+.05,1.2]){now=0;m.charge(p,t,a);m.draw(p,t,a,3,0);if(m.both)m.draw(p,t,a,3,1);if(t>.4&&t<1.3&&!now)bad.push(m.name+t)}}ok(!bad.length,'每招往左往右都畫得出來 '+bad.slice(0,4))}
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

SECTIONS['fit']=function(){
// 戰鬥面板不能超出螢幕（12-26b：挑弱點的「返回」和「出招」都是整行寬，把面板撐到螢幕外）
// jsdom 不排版，所以查規則：同一列（不換行的 flex）裡不能有寬 100% 的東西，除非那一列自己會左右捲；面板本身不能左右捲
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,H=RBT(w),errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
const wide=()=>{const bad=[],cs=e=>w.getComputedStyle(e),p=$('#rb');if(!p)return ['沒有戰鬥畫面'];
 for(const e of p.querySelectorAll('*')){const c=cs(e);if(c.display!=='flex'||/wrap/.test(c.flexWrap)&&c.flexWrap!=='nowrap'||/column/.test(c.flexDirection)||/auto|scroll/.test(c.overflowX)||e.children.length<2)continue;
  for(const k of e.children)if(cs(k).width==='100%'&&cs(k).position!=='absolute')bad.push((e.className||e.id)+' > '+(k.className||k.id))}return bad};
const chk=n=>{const b=wide();ok(!b.length,n+'：沒有東西會撐出螢幕'+(b.length?' '+b.join('、'):''))};
(async()=>{
 await sleep(300);
 // 地圖浮字：動畫後半沒有寫位移，要靠自己的 transform 留在正中間；太長要換行（12-26g）
 {const b=d.createElement('div');b.className='bub';d.body.appendChild(b);const c=w.getComputedStyle(b);ok(/translate\(-50%/.test(c.transform)&&/100%/.test(c.maxWidth)&&c.whiteSpace!=='nowrap','地圖浮字留在正中間，太長會換行');b.remove()}
 g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.PTL.on=0;g.closeDlg();g.S.grade=7;g.S.lv=5;g.FX.enc=0;g.PARTY=[];
 g.S.deck=['g_tick','g_grid','g_scale','t_echo'];g.S.cards={};for(const id of g.S.deck)g.S.cards[id]={lv:1};g.S.school='gear';g.S.sk={};for(let i=0;i<5;i++)g.S.sk['gear:'+i]={lv:1,xp:0};
 g.enterWorld('gear');g.closeDlg();g.clearTimers();const SW=g.SW,l=SW.bc.gear.filter(([x,y])=>SW.ids[SW.P[(y+g.SWP.gear.oy)*SW.W+x+g.SWP.gear.ox]]==='tech'&&!g.swObj('gear',x,y));g.swTravel('gear',...l[l.length>>1]);g.closeDlg();const m=g.fuseSpawn('tech');
 g.F.calm=0;g.F.busy=false;g.F.x=m.x;g.F.y=m.y;g.engage(m);await waitFor(H.on);chk('挑弱點');ok($('#b-go').disabled&&/先挑一個弱點/.test($('#b-go').textContent),'還沒挑弱點不能開打');
 click($('[data-fx="2"]'));chk('選卡牌');click($$('.b-cd')[0]);chk('卡牌的題目');H.judge();chk('答完的說明');click($('#go'));
 let n=0;const bad=[],R=H.R;for(const gr of [3,5,7])for(const wd of g.WORLDS)for(const u of (g.UNITS[wd.set+gr]||[]).slice(0,4)){R.T.fx=[{w:wd.id,u,uid:u.id,name:u.name,k:1.2}];R.sel=0;R.picks=[];for(const k in R.ans)delete R.ans[k];R.again();click($$('.b-cd')[0]);if(!g.B.q)continue;n++;const b=wide();if(b.length)bad.push(u.name+' '+b[0]);click($('#b-skip'))}
 ok(n>80&&!bad.length,'三個年級、十一界的 '+n+' 種題目面板都不會撐出螢幕 '+bad.slice(0,3));
 await H.begin();chk('打鬥中');R.pause();chk('暫停');click($('[data-p="set"]'));chk('戰鬥設定');click($('#rbpause [data-p="go"]'));await H.win();chk('結算');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== walkmon =====（mw）地圖上的怪用走路圖真的走：腳不滑、停在格子中心、轉身順序、照時間的、減少動態、沒登記的不變、清乾淨、走法。不需要 canvas 套件
SECTIONS['walkmon']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
let T=1000,fake=false,base=0;
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const p=w.performance.now.bind(w.performance),n=w.Date.now;w.performance.now=()=>fake?T:p();w.Date.now=()=>fake?base+T:n()}});
const w=dom.window,d=w.document,g=w.__g,H=RBT(w),errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true})),waitFor=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
(async()=>{
 const MW=g.MW,SW=g.SW;w.HTMLCanvasElement.prototype.getContext=()=>null;g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.closeDlg();g.S.grade=7;g.FX.enc=0;g.PARTY=[];
 // 格子表和圖檔
 ok(Object.keys(MW.sheet).filter(k=>/^fx_/.test(k)).length===11&&g.WORLDS.every(x=>(x.foes||[]).every(f=>MW.sheet[f[5]])),'每一界的怪和十一隻融合怪都有四個方向的走路圖');
 for(const [id,s] of Object.entries(MW.sheet)){const f=DIR+'assets/spr/'+s.file+'.webp';if(!fs.existsSync(f)){ok(false,id+' 少了圖檔 '+s.file);continue}const n=s.turn[0]+s.turn[1];
  ok(s.rc.length===n&&RCIN(s.rc,WSZ(f))&&s.turn[0]===s.per*4&&s.rc.every(r=>r[4]<=s.ax+1&&r[2]-r[4]<=s.w-s.ax+1&&r[5]<=s.ay+1&&r[3]-r[5]<=s.h-s.ay+1)&&(s.mode==='time'||Number.isInteger(s.cyc)),`${id}：${n} 格都在圖裡，也畫得進畫布，${s.mode==='time'?'照時間':'照距離'}，每秒 ${s.spd} 格`)}
for(const k of Object.keys(MW.sheet))if(!/^fx_/.test(k))delete MW.sheet[k];   // 下面的走法只看融合怪，一般怪用同一套
 const go=(id,nb)=>{const l=SW.bc[id].filter(([x,y])=>SW.ids[SW.P[(y+g.SWP[id].oy)*SW.W+x+g.SWP[id].ox]]===nb&&!g.swObj(id,x,y));g.swTravel(id,...l[l.length>>1]);g.closeDlg();g.F.calm=1e18};
 const key=Object.keys(MW.sheet).find(k=>/^fx_/.test(k)&&MW.sheet[k].mode==='dist'),[a,b]=key.slice(3).split('_');g.enterWorld(a);g.closeDlg();g.clearTimers();go(a,b);
 MW.auto=0;fake=true;base=w.Date.now();
 const add=()=>{g.F.mons=g.F.mons.filter(x=>!x.fx);const m=g.fuseSpawn(b);m.mw={run:0,due:0,rest:1e18};return m},el=m=>$(`.ac.mon[data-m="${m.id}"]`),st=m=>MW.live.get(el(m)),D={f:[0,1],b:[0,-1],l:[-1,0],r:[1,0]};
 const step=(m,ms,rec)=>{for(let i=0;i<ms*60/1000;i++){T+=1000/60;MW.frame(T);if(rec){const s=st(m);rec.push({t:T,mode:s.mode,f:s.f,x:s.vx,y:s.vy,d:s.d,k:s.k})}}return rec};
 const push=(m,k)=>{m.d=k;m.x+=D[k][0];m.y+=D[k][1]};
 let m=add(),s=MW.sheet[key];ok(el(m).classList.contains('mw')&&!!el(m).querySelector('canvas.mwc')&&!!el(m).querySelector('img')&&!el(m).classList.contains('mwok'),m.f.name+'接上走路圖，圖還沒載好先用原來那一張');
 // 假的畫布：只數畫了幾次、畫哪一格
 const drawn=[];st(m).cv.getContext=()=>({clearRect(){},drawImage(...q){drawn.push(q)}});MW.im.get(s.file).ok=1;step(m,50);ok(el(m).classList.contains('mwok')&&drawn.length>=1,'圖載好就換成畫布');
 // 走一格：四個方向，格子和距離對得上
 const N=s.walk[1]*s.cyc;
 for(const k of 'rflb'){m.d=k;step(m,3000);const x0=m.x,y0=m.y;push(m,k);const R=step(m,2600,[]),wk=R.filter(r=>r.mode==='walk'),dist=r=>Math.abs(r.x-x0)+Math.abs(r.y-y0);
  const bad=wk.filter(r=>{const q=dist(r)*N;return Math.abs(q-Math.round(q))>1e-6||r.f!==s.walk[0]+Math.round(q)%s.walk[1]||r.d!==k}),jump=wk.reduce((v,r,i)=>i?Math.max(v,Math.abs(dist(r)-dist(wk[i-1]))):v,0),used=new Set(wk.map(r=>r.f)),e=R[R.length-1],i=R.findIndex((r,j)=>j&&r.mode==='idle'&&R[j-1].mode==='walk');
  ok(!bad.length&&used.size===s.walk[1]&&jump<=2/N+1e-9,`往 ${k} 走一格：${wk.length} 個畫面用到 ${used.size} 格走路圖，格子＝走過的距離，一次最多移動 ${(jump*s.tile).toFixed(1)} 像素`);
  ok(i>0&&R[i].x===m.x&&R[i].y===m.y&&R[i].f===s.idle[0]&&e.x===m.x&&e.y===m.y&&st(m).p===0,'　停在格子正中間，回到待機第一格')}
 // 連走三格：中間不停；畫面位置不會落後太多
 {const k='rlfb'.split('').find(k=>true);step(m,3000);m.d=k;step(m,1500);const x0=m.x,R=[];push(m,k);let lag=0,q=2;for(let i=0;i<400;i++){T+=1000/60;const z=st(m);if(q&&z.mode==='walk'&&z.q.length===1&&1-z.r<=MW.acc+MW.lead){push(m,k);q--}MW.frame(T);R.push({x:z.vx,mode:z.mode});lag=Math.max(lag,Math.abs(m.x-z.vx))}
  const i0=R.findIndex(r=>Math.abs(r.x-x0)>.3),i1=R.findIndex(r=>Math.abs(r.x-x0)>2.7),v=2.4/((i1-i0)/60);let still=0,mx=0;for(let i=i0+1;i<i1;i++){still=R[i].x===R[i-1].x?still+1:0;mx=Math.max(mx,still)}
  ok(Math.abs(v-s.spd)<.06&&mx<=4&&R.slice(i0,i1).every(r=>r.mode==='walk'),`連走三格中間不停：每秒 ${v.toFixed(2)} 格（設定 ${s.spd}）`);ok(lag<=1.25&&R[R.length-1].x===m.x,'畫面最多落後 '+lag.toFixed(2)+' 格，最後站在同一格')}
 // 轉身
 {const run=(from,to)=>{m.d=from;step(m,3000);m.d=to;const R=step(m,1500,[]),c=[];for(const r of R)if(r.mode==='turn'&&c[c.length-1]!==r.f)c.push(r.f);return {c,R}},t0=s.turn[0],W=[['f','r',0],['r','b',1],['b','l',2],['l','f',3]];let bad=[];
  for(const [p,q,i] of W)for(const [x,y] of [[p,q],[q,p]]){const {c,R}=run(x,y),n=R.filter(r=>r.mode==='turn').length*1000/60;if(c.length!==1||c[0]!==t0+i||n<50||n>90||R[R.length-1].d!==y||R.some(r=>r.x!==m.x||r.y!==m.y))bad.push(x+y+':'+c+':'+n)}
  ok(!bad.length,'轉 90 度：經過正確的中間圖一格、約 70 毫秒，腳下位置不動 '+bad);bad=[];
  for(const [x,y] of ['fb','bf','lr','rl']){const {c,R}=run(x,y),v=c.filter(f=>f>=t0).map(f=>f-t0);if(v.length!==2||c.length!==3||![1,3].includes(Math.abs(v[0]-v[1]))||R[R.length-1].d!==y)bad.push(x+y+':'+c)}ok(!bad.length,'轉 180 度：經過兩格中間圖，一步 45 度 '+bad)}
 // 走法：只在交界帶、直走 1～3 格、停幾秒；追人；看得見的位置才算碰到
 {m=add();m.mw=null;let tick=T,lag=0,out0=0;const runs=[];let cur=0,ld='',lx=m.x,ly=m.y,still=0,rest=[];
  for(let i=0;i<60*120;i++){T+=1000/60;if(T>=tick){tick+=700;g.monTick();if(!g.F.mons.includes(m))break}MW.frame(T);const z=st(m);if(!z)break;lag=Math.max(lag,Math.hypot(m.x-z.vx,m.y-z.vy));if(!g.isBand(m.x,m.y))out0++;
   if(m.x!==lx||m.y!==ly){const k=MW.dir(m.x-lx,m.y-ly);if(k===ld&&still<.4)cur++;else{if(cur)runs.push(cur);cur=1;if(still>.4)rest.push(still)}ld=k;lx=m.x;ly=m.y}still=z.mode==='idle'?still+1/60:0}
  const av=rest.reduce((p,q)=>p+q,0)/rest.length;ok(runs.length>10&&Math.max(...runs)<=6&&!out0&&lag<=1.3,`閒逛兩分鐘：走了 ${runs.length} 段，平均一段 ${(runs.reduce((p,q)=>p+q,0)/runs.length).toFixed(1)} 格，停 ${av.toFixed(1)} 秒，沒離開交界帶，畫面最多落後 ${lag.toFixed(2)} 格`)}
 {let n=0,closer=0,sp=0,face=0;for(let j=0;j<12;j++){go(a,b);m=add();const l=[];for(let y=m.y-3;y<=m.y+3;y++)for(let x=m.x-3;x<=m.x+3;x++){const q=Math.hypot(x-m.x,y-m.y);if(q>=2.5&&q<=3.9&&!g.solidT(x,y))l.push([x,y])}if(!l.length)continue;[g.F.x,g.F.y]=l[(j*7)%l.length];g.F.trail=[];g.F.calm=0;g.drawMons();if(!st(m))continue;const d0=MW.gap(m);let tick=T,p=MW.xy(m),far=0;
   const t0=T;for(let i=0;i<60*6;i++){T+=1000/60;if(T>=tick){tick+=700;g.monTick()}MW.frame(T);const q=MW.xy(m);far+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q}
   n++;if(MW.gap(m)<d0-.04||far<.1)closer++;else out.push(['  沒靠近',d0,MW.gap(m),far,m.x,m.y,g.F.x,g.F.y].join(' '));sp=Math.max(sp,far/6);const z=st(m),dx=g.F.x-m.x,dy=g.F.y-m.y;if(Math.abs(dx)>=Math.abs(dy)*1.4?z.d===(dx>0?'r':'l'):Math.abs(dy)>=Math.abs(dx)*1.4?z.d===(dy>0?'f':'b'):1)face++}
  ok(n>=8&&closer===n&&sp<1/.7,`主角在 4 格內：${closer}/${n} 次靠過來（最快每秒 ${sp.toFixed(2)} 格，以前是 ${(1/.7).toFixed(2)}）`);ok(face>=n-1,`貼近後站住，臉朝著主角（${face}/${n}）`)}
 {go(a,b);m=add();g.F.calm=1e18;g.drawMons();const k='frbl'.split('').find(k=>!g.solidT(m.x+D[k][0],m.y+D[k][1]))||'f';step(m,200);g.F.x=m.x+D[k][0]*5;g.F.y=m.y+D[k][1]*5;const ox=m.x,oy=m.y;push(m,k);step(m,60);g.F.x=ox;g.F.y=oy;const z=MW.gap(m);ok(z<.3&&Math.hypot(m.x-g.F.x,m.y-g.F.y)===1,'剛起步時牠看起來還在原地，碰到那裡就算碰到（'+z.toFixed(2)+' 格）');step(m,3000);ok(MW.gap(m)===1,'走過去之後就是 1 格')}
 // 照時間播的（飛的、漂的），用一般怪試：沒有走路圖也能測格子
 {const T1={file:'zz_test',rc:Array.from({length:140},()=>[0,0,1,1,0,0]),w:10,h:10,ax:5,ay:9,cols:16,tile:112,n:132,per:32,walk:[0,12],idle:[12,12],go:[24,4],stop:[28,4],turn:[128,4],dirs:'frbl',cyc:2,spd:.9,mode:'time',idle_s:1.2,shadow:[.4,.17]};
  for(const [spd,idle_s] of [[.9,1.2],[1.3,.6],[1.1,.9],[.8,1.2]]){Object.assign(T1,{spd,idle_s});const n0=g.F.mons.find(x=>!x.fx&&!x.elite);n0.f=Object.assign({},n0.f,{art:'zz_mon'});MW.sheet.zz_mon=T1;const old=el(n0);if(old)old.remove();n0.d='f';n0.x=m.x;n0.y=m.y+3;g.drawMons();const z=()=>st(n0);const ph=f=>f<12?f:f<24?f-12:f<28?f-24:f-28;
   const R=[];const run=ms=>{for(let i=0;i<ms*.06;i++){T+=1000/60;MW.frame(T);R.push({mode:z().mode,f:z().f,x:z().vx,y:z().vy,q:z().q.length})}};run(2000);push(n0,'f');run(400);push(n0,'f');run(6000);
   const mv=R.filter(r=>r.mode==='walk'),C=R.map(r=>r.mode==='turn'?null:ph(r.f)),pop=C.reduce((v,c,i)=>i&&c!=null&&C[i-1]!=null?Math.max(v,(c-C[i-1]+12)%12):v,0),i=R.findIndex((r,j)=>j&&r.mode==='idle'&&R[j-1].mode==='walk'),seq=R.map(r=>r.f<12?'w':r.f<24?'i':r.f<28?'g':'s').join('').replace(/(.)\1+/g,'$1'),dy=R.reduce((v,r,j)=>j?Math.max(v,Math.abs(r.y-R[j-1].y)):v,0);
   ok(seq==='igwsi'&&pop<=Math.ceil(12/60/idle_s)&&R[i].x===n0.x&&R[i].y===n0.y&&dy*60<spd*1.9,`照時間 spd ${spd}、一圈 ${idle_s} 秒：待機→起步→走→停步→待機，格子一格接一格，停在格子中間，最快每秒 ${(dy*60).toFixed(2)} 格`);
   n0.d='r';const c=[];for(let j=0;j<150;j++){T+=1000/60;MW.frame(T);if(z().mode==='turn')c.push(z().f)}ok(new Set(c).size===1&&c[0]===128&&z().d==='r','　轉身也有中間圖');delete MW.sheet.zz_mon;el(n0).remove();MW.frame(T)}}
 // 減少動態
 {d.documentElement.classList.add('calm');MW.raf=0;MW.auto=1;const k='f';push(m,k);g.drawMons();const e=el(m),z=st(m),p=g.isoPos(m.x,m.y);ok(Math.abs(parseFloat(e.style.left)-p.x)<.6&&Math.abs(parseFloat(e.style.top)-p.y)<.6&&z.d===k&&z.mode==='idle'&&z.f===s.idle[0]&&!MW.raf,'減少動態：直接到新位置、面對前進方向、待機第一格，沒有動畫在跑');ok(MW.gap(m)===Math.hypot(m.x-g.F.x,m.y-g.F.y),'　碰到的判定照邏輯位置');d.documentElement.classList.remove('calm');MW.auto=0;MW.raf=0}
 // 沒登記的照舊
 {g.F.mons=g.F.mons.filter(x=>x===m||!x.fx);g.drawMons();const o=g.F.mons.find(x=>!x.fx&&!MW.of(x)&&el(x)),e=el(o);ok(!!o&&!e.classList.contains('mw')&&!e.querySelector('canvas')&&e.children.length===2,'沒有走路圖的怪照舊一張圖');o.x+=1;g.drawMons();const p=g.isoPos(o.x,o.y);ok(e.classList.contains('step')&&Math.abs(parseFloat(e.style.left)-p.x)<.01&&Math.abs(parseFloat(e.style.top)-p.y)<.01&&!MW.tick(o,1),'　照舊一次平移一格');
  MW.on=0;m.x=m.x;const e2=el(m);e2.remove();g.drawMons();ok(!el(m).classList.contains('mw'),'關掉開關（MW.on=0）就全部照舊');MW.on=1;el(m).remove();g.drawMons();ok(el(m).classList.contains('mw'),'　開回來又接上')}
 // 清乾淨：打倒、換界、進出地下城、進戰鬥再回來
 {const cv=st(m).cv;MW.frame(T);ok(MW.live.size===1,'場上只有一隻在播');g.F.mons=g.F.mons.filter(x=>x!==m);g.drawMons();MW.frame(T);ok(MW.live.size===0&&cv.width===0&&!$('.ac.mw'),'不見了就放掉畫布');
  m=add();push(m,'f');step(m,300);g.swTravel(a,...SW.dg[a].in);g.closeDlg();g.drawMons();MW.frame(T);ok(!g.F.mons.includes(m)&&MW.live.size===0,'進地下城：地面上的收掉');g.swTravel(a,...SW.dg[a].out);g.closeDlg();MW.frame(T);
  go(a,b);g.drawMons();MW.frame(T);ok(g.F.mons.includes(m)&&st(m)&&st(m).vx===m.x&&st(m).vy===m.y&&st(m).mode==='idle','出來再走回去：牠站在格子中間');
  go(b,a);g.drawMons();MW.frame(T);ok(MW.live.size===1&&el(m).dataset.z===a,'走到隔壁界還看得到牠');{const x=m.x,y=m.y;m.mw={run:0,due:0,rest:0};let bad=0,mv=0,px=x,py=y;for(let i=0;i<60*30;i++){T+=1000/60;if(i%42===0)g.swWander();MW.frame(T);if(m.x!==px||m.y!==py){mv++;px=m.x;py=m.y}}ok(mv>3&&g.withZone(a,()=>g.isBand(m.x,m.y)),'　隔壁界的牠也照樣走（'+mv+' 格），還在交界帶上')}
  go(a,b);fake=false;g.F.calm=0;g.F.busy=false;const k0=MW.live.size;g.F.x=m.x;g.F.y=m.y;g.engage(m);ok(await waitFor(()=>$('#rb')),'碰到就開打');MW.frame(w.performance.now());ok(MW.live.size===0,'戰鬥中地圖上的動畫都停了');await H.win();click($('#nx'));g.closeDlg();ok(!!$('#fv')&&!g.F.mons.includes(m)&&!MW.live.size,'打贏回到地圖，那一隻不見了');}
 // 圖載不到
 {go(a,b);m=add();m.d='f';const r=MW.im.get(s.file);r.im.onerror();ok(!el(m).classList.contains('mw')&&!el(m).querySelector('canvas')&&MW.live.size===0&&!!el(m).querySelector('img'),'圖載不到：回到原來那一張圖');delete s.bad}
 {MW.auto=1;d.documentElement.classList.remove('calm');m=add();await sleep(300);ok(MW.raf&&st(m).k<0&&MW.live.size>=1,'自己會跑起來');g.show('settings');await sleep(100);ok(!MW.raf&&!MW.live.size,'離開地圖就停')}
 ok(!/"mw"/.test(JSON.stringify(g.S)),'存檔沒有多東西');ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== mix =====（12-26c）新主角和會走路的融合怪一起跑：真的主迴圈、組隊、走過去開打、挑弱點、打贏回地圖、跨界，全程沒有用到已經拿掉的舊主角圖。需要 canvas 套件
SECTIONS['mix']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const asked=new Set();
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
 const P0=w.HTMLImageElement.prototype,ds=Object.getOwnPropertyDescriptor(P0,'src');Object.defineProperty(P0,'src',{configurable:true,get(){return ds.get.call(this)},set(v){asked.add(String(v));ds.set.call(this,v)}});}});
const w=dom.window,d=w.document,g=w.__g,H=RBT(w),errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');const go=()=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));if(e.matches('.b-fan .b-cd:not(.foc)'))go();go()},waitFor=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
const OLD=/(^|\/)assets\/(spr\/)?h[1-4]m?_\w+\.(?:png|webp)/,seen=new Set(),look=()=>{for(const i of $$('img')){const v=i.getAttribute('src')||'';if(OLD.test(v))seen.add(v)}for(const i of $$('image')){const v=i.getAttribute('href')||'';if(OLD.test(v))seen.add(v)}const m=d.body.innerHTML.match(/assets\/(spr\/)?h[1-4]m?_\w+\.(?:png|webp)/g);if(m)m.forEach(x=>seen.add(x))};
(async()=>{
 const MW=g.MW,SW=g.SW,HK=g.HK;{const gc=w.HTMLCanvasElement.prototype.getContext;w.HTMLCanvasElement.prototype.getContext=function(...a){const c=gc.apply(this,a);if(c&&!c._t){c._t=1;const di=c.drawImage;c.drawImage=function(...q){try{return di.apply(c,q)}catch(e){}}}return c}}   // canvas 套件讀不了 webp，畫不出來的圖略過
 await sleep(200);await hkOn(w,['A','B','C'].flatMap(a=>[1,2,3,4].map(b=>a+b)));asked.clear();
 g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.closeDlg();g.S.look='B';g.S.hand='L';g.S.grade=7;g.S.lv=5;g.FX.enc=0;g.PARTY=[];
 // 遊戲裡沒有寫死舊圖的檔名；備用的 h2_f 留著
 {const html=fs.readFileSync(FILE,'utf8');ok(!/assets\/(spr\/)?h[1-4]m?_\w+\.(?:png|webp)/.test(html)&&fs.existsSync(DIR+'assets/h2_f.webp'),'程式裡沒有寫死舊主角圖，備用的那一張還在')}
 const go=(id,nb)=>{const l=SW.bc[id].filter(([x,y])=>SW.ids[SW.P[(y+g.SWP[id].oy)*SW.W+x+g.SWP[id].ox]]===nb&&!g.swObj(id,x,y));g.swTravel(id,...l[l.length>>1]);g.closeDlg()};
 for(const [a,b,team,hand,lk] of [['rune','gear',0,'L','B'],['sun','camp',2,'R','C']]){
  const nm=team?'組隊、右手':'單人、左手';g.S.hand=hand;g.S.look=lk;g.PARTY=team?g.BOTS.slice(0,team):[];g.enterWorld(a);g.closeDlg();go(a,b);g.F.calm=1e18;g.F.mons=g.F.mons.filter(x=>!x.fx);
  // 找一個離主角 5 格左右、走得到的位置放融合怪
  let m=null;for(let i=0;i<60&&!m;i++){const s=g.fuseSpawn(b);if(!s)continue;const q=Math.hypot(s.x-g.F.x,s.y-g.F.y);if(q>3.5&&q<9)m=s;else g.F.mons=g.F.mons.filter(x=>x!==s)}
  if(!m){ok(false,nm+'：放不出融合怪');continue}m.mw={run:0,due:0,rest:1e18};g.F.mons=g.F.mons.filter(x=>x===m);g.mapView();g.F.calm=1e18;
  MW.im.get(MW.of(m).file).ok=1;MW.kick();await sleep(250);const el=()=>$(`.ac.mon[data-m="${m.id}"]`),st=()=>MW.live.get(el());
  ok(!!$('#hero canvas.hkc')&&el().classList.contains('mw')&&MW.raf&&(!team||$$('.ac.fol canvas.hkc').length===team),nm+'：'+m.f.name+'、主角'+(team?'、兩個隊友':'')+'都在同一張地圖上動');look();
  // 主角點過去、怪物也走過來：每個畫面記位置，不能突然跳開
  g.F.calm=0;const R=[];const x0=g.F.x,y0=g.F.y;let maxH=0,maxM=0,ph=0,run=0;m.mw={run:0,due:0,rest:0};g.goTo?g.goTo(m.x,m.y):g.fieldStep;const t0=Date.now();
  let was=null;while(Date.now()-t0<12000&&!$('#rb')&&g.F){const s=st(),q={x:g.F.x+g.SWP[g.F.map].ox,y:g.F.y+g.SWP[g.F.map].oy,mx:s?s.vx:0,my:s?s.vy:0,t:Date.now(),a:g.hkW.st,on:!!s};if(was&&was.on&&q.on){maxH=Math.max(maxH,Math.hypot(q.x-was.x,q.y-was.y));maxM=Math.max(maxM,Math.hypot(q.mx-was.mx,q.my-was.my));if(q.a==='go')run++}was=q;R.push(q);if(R.length%60===0){g.monTick();if($('#fv')&&!g.F.busy&&!g.F.path.length)g.goTo(m.x,m.y)}await sleep(8)}
  ok(!!$('#rb')&&run>0&&maxH<.6&&maxM<.25,nm+`：跑過去碰到就開打，主角一次最多移 ${maxH.toFixed(2)} 格、怪物 ${maxM.toFixed(2)} 格，沒有瞬移`);
  await sleep(60);ok(!MW.live.size,nm+'：開打後地圖上的動畫停了');look();
  // 戰鬥：主角是新造型，融合怪是牠自己的動作圖，先挑弱點
  ok($$('.b-fxb').length===3&&/^fx_/.test(H.R.FV[0].id),nm+'：戰前有三個弱點可以挑，怪物用自己的動作圖');look();
  ok(await H.begin(true)&&H.R.F.cards.every(c=>c.boost),nm+'：五題答對，五張卡都強化');look();H.tick(40);look();const hp=H.R.F.fhp;H.R.F.hitFoe(30,'skill',H.R.F.cards[0]);ok(H.R.F.fhp===hp-30,nm+'：打得到');await H.win();look();click($('#nx'));g.closeDlg();
  await sleep(200);ok(!!$('#fv')&&!g.F.mons.includes(m)&&!!$('#hero canvas.hkc'),nm+'：打贏回到地圖，主角還是新造型，那一隻不見了');
  // 迴圈只有一條：同一段時間裡主角的動作時間不會變快
  {g.F.path=[];g.F.calm=1e18;await sleep(300);const a0=g.hkW.mv,q0=w.performance.now();await sleep(400);const k=(g.hkW.mv-a0)/((w.performance.now()-q0)/1000);ok(k>.4&&k<1.3,nm+'：回到地圖後主迴圈只有一條（速度 '+k.toFixed(2)+' 倍）')}
  // 跨界：主角的動作和畫布都接著用
  {g.F.mons=[];const cv=$('#hero canvas.hkc');go(b,a);g.F.calm=1e18;await sleep(200);ok(!!$('#hero canvas.hkc')&&g.F.map===b&&g.hkW.key===g.hkMine(),nm+'：走到隔壁界還是同一個人')}}
 // 點了怪物，路線繞過隔壁界：不會停在交界線上，走回來照樣開打（12-26f）
 {g.PARTY=[];g.enterWorld('sun');g.closeDlg();go('sun','camp');g.F.calm=1e18;g.F.mons=g.F.mons.filter(x=>!x.fx);let m=null;for(let i=0;i<40&&!m;i++)m=g.fuseSpawn('camp');m.mw={run:0,due:0,rest:1e18};g.F.mons=[m];
  const p=g.SWP.sun,at=(x,y)=>g.swAt(x+p.ox,y+p.oy),free=(x,y)=>!g.solidT(x,y);let a=null,b=null;
  for(let r=1;r<9&&!b;r++)for(let y=m.y-r;y<=m.y+r&&!b;y++)for(let x=m.x-r;x<=m.x+r&&!b;x++)if(at(x,y)==='camp'&&free(x,y))for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])if(at(x+i,y+j)==='sun'&&free(x+i,y+j)&&Math.hypot(x+i-m.x,y+j-m.y)>1.5){a=[x+i,y+j];b=[x,y];break}
  g.F.x=a[0];g.F.y=a[1];g.F.trail=[];g.mapView();g.F.calm=0;await sleep(60);g.goTo(m.x,m.y,{mon:m});g.F.x=b[0];g.F.y=b[1];g.swStep();const zs=new Set([g.F.map]);
  const t0=Date.now();while(Date.now()-t0<9000&&!$('#rb')){zs.add(g.F.map);await sleep(4)}ok(!!$('#rb'),'點了怪物，路線繞過隔壁界，走回來照樣開打（走過 '+[...zs].join('、')+'）');
  if($('#rb')){await H.win();click($('#nx'));g.closeDlg()}}
 // 其他頁面：設定、選單、圖鑑、夥伴、結算都不用舊圖
 for(const v of ['settings','char','guild','party','squad','rank','shop','report','bag','go','skills','school','cards','ach','dex','forge','pets','quests','qdesk'])try{g.show(v);await sleep(30);look();g.closeDlg()}catch(e){}
 try{g.settings();look()}catch(e){}
 const bad=[...asked].filter(v=>OLD.test(v)&&!/assets\/h2_f\.webp/.test(v)).concat([...seen].filter(v=>!/h2_f\.webp/.test(v)));ok(!bad.length&&asked.size>5,'全程沒有要過已經拿掉的舊主角圖（看了 '+asked.size+' 張圖）'+bad.slice(0,4));
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack,errs.slice(0,3));process.exit(1)});
};

// ===== loot =====（12-29b）怪物排得分散又平均；打倒怪物掉道具和裝備，裝備換穿、脫下、拆掉，加成和存檔
SECTIONS['loot']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const g=w.__g,H=RBT(w),{$,$$,click,sleep}=H,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;g.FX.step=g.FX.enc=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
(async()=>{
 await sleep(200);g.closeDlg();const {SW,GEAR,DROP}=g;g.S.gup=1;   // 第一場一定掉的那件在 gearui 段測
 // 一、分佈：每一界三個年級都看
 for(const gr of [3,7])for(const id of SW.ring){if(!g.openAt(id,gr)&&gr===3)continue;g.S.grade=gr;SW.posts={};g.enterWorld(id);g.closeDlg();if(g.F.map!==id)continue;g.clearTimers&&g.clearTimers();
  const m=g.F.mons.filter(x=>!x.elite&&!x.fx),n=g.monN(id),l=SW.wild[id][0],D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),ps=g.monPosts();
  const nn=ps.map(a=>Math.min(...ps.filter(b=>b!==a).map(b=>D(a,b)))),far=l.map(c=>Math.min(...ps.map(b=>D(c,b)))).sort((a,b)=>a-b),own=ps.map(()=>0);l.forEach(c=>{let b=1e9,j=0;ps.forEach((q,i)=>{const d=D(c,q);if(d<b){b=d;j=i}});own[j]++});
  const k={};ps.forEach(q=>{const i=q[2]<1/3?0:q[2]<2/3?1:2;k[i]=(k[i]||0)+1});const cn=Object.values(k),nm={};m.forEach(x=>nm[x.f.name]=(nm[x.f.name]||0)+1);
  ok(ps.length===n&&m.length>=n-3&&Math.min(...nn)>=3.5&&far[Math.floor(far.length*.95)]<=9&&Math.max(...own)<=l.length/n*2.6&&Math.max(...cn)-Math.min(...cn)<=1&&Object.keys(nm).length===3,
   `${gr} 年級 ${id}：${m.length} 隻，兩隻至少隔 ${Math.min(...nn).toFixed(1)} 格，95% 的草叢 ${far[Math.floor(far.length*.95)].toFixed(1)} 格內有怪，最大一塊 ${Math.max(...own)} 格、平均 ${(l.length/n).toFixed(0)} 格，三種怪 ${Object.values(nm)}`);
  ok(m.every(x=>g.isWild?g.isWild(x.x,x.y):true)&&m.every(x=>Math.hypot(x.x-g.F.x,x.y-g.F.y)>=g.FIELD.near),`${gr} 年級 ${id}：都在草叢裡，沒有貼著主角`)}
 // 走動很久也不會擠在一起
 {g.S.grade=5;g.enterWorld('gear');g.closeDlg();g.F.calm=1e18;for(let i=0;i<400;i++)g.monTick();const m=g.F.mons.filter(x=>x.h);ok(m.length>=30&&m.every(x=>Math.hypot(x.x-x.h[0],x.y-x.h[1])<=g.FIELD.roam)&&m.some(x=>x.x!==x.h[0]||x.y!==x.h[1]),'走動 400 次以後，每一隻都還在自己的位置附近');
  // 主角走到最外圍，怪不會跟著搬過來；打倒的那一格會在主角走遠後重新冒出來
  const ids=m.map(x=>x.id).join();const f=m[m.length-1];g.F.x=f.x;g.F.y=f.y+2;for(let i=0;i<5;i++)g.monTick();ok(ids.split(',').every(i=>g.F.mons.some(x=>x.id==i)),'走遠了，原本的怪還在原地');
  g.F.mons=g.F.mons.filter(x=>x!==f);const c0=g.F.mons.length;let q=g.spawnMon();while(q)q=g.spawnMon();ok(!g.F.mons.some(x=>x.h===f.h),'主角還在旁邊，打倒的那一格先空著');g.F.x=f.h[0]+20;g.F.y=f.h[1];while(g.spawnMon());ok(g.F.mons.some(x=>x.h===f.h)&&g.F.mons.filter(x=>x.h).length<=g.monN('gear'),'走遠以後補回同一格，數量不會超過')}
 // 二、掉落機率：各擲 4000 次
 const S=g.S;S.grade=5;const roll=(f,r)=>{let it=0,ge=0,q=[0,0,0,0],sl={w:0,a:0,c:0};for(let i=0;i<4000;i++){S.eqs=[];const a=S.bag.potion+S.bag.ether+S.bag.seal;g.dropRoll(f,['gear','tide'],r);it+=S.bag.potion+S.bag.ether+S.bag.seal-a;const x=S.eqs[0];if(x){ge++;q[x.q]++;sl[x.s]++;if(x.lv!==f.lv||!['gear','tide'].includes(x.w))errs.push('裝備資料不對')}}return {it:it/4000,ge:ge/4000,q:q.map(v=>v/ge),sl}};
 for(const [n,f,k] of [['一般怪',{lv:7},'mob'],['融合怪',{lv:9,fx:{a:'gear',b:'tide'}},'fuse'],['精英',{lv:12,elite:1},'elite'],['頭目',{lv:32,boss:true},'boss']]){const r=roll(f,1),D=DROP[k];ok(Math.abs(r.it-D.item)<.04&&Math.abs(r.ge-D.gear)<.04&&(D.min?r.q[0]===0:Math.abs(r.q[0]-.4)<.06),`${n}：道具 ${(r.it*100).toFixed(0)}%、裝備 ${(r.ge*100).toFixed(0)}%，品質 ${r.q.map(v=>(v*100).toFixed(0)).join('/')}`)}
 {const a=roll({lv:5},1).q,b=roll({lv:5},.5).q,c=roll({lv:5},.2).q;ok(a[2]+a[3]>b[2]+b[3]&&b[2]+b[3]>c[2]+c[3]&&c[3]===0,'答對越多，好品質越多')}
 ok(SW.ring.every(id=>['w','a','c'].every(k=>GEAR.names[id]&&GEAR.names[id][k]))&&new Set(SW.ring.flatMap(id=>Object.values(GEAR.names[id]))).size===33,'十一界三個部位共 33 件，名字都不一樣');
 // 三、換穿和加成
 S.lv=10;S.eq={};S.eqs=[{id:'a',s:'w',w:'gear',lv:10,q:3},{id:'b',s:'a',w:'tide',lv:10,q:0},{id:'c',s:'c',w:'sun',lv:10,q:1},{id:'d',s:'w',w:'art',lv:1,q:0}];const h0=g.hpMax(),m0=g.mpMax(),a0=g.atkMul();
 ok(g.gearVal(S.eqs[0])===8&&g.gearVal(S.eqs[1])===20&&g.gearVal(S.eqs[3])===3,'加成照等級和品質算（10 級極品武器 +8%、普通護甲 +20）');
 g.gearWear('a');g.gearWear('b');g.gearWear('c');ok(g.hpMax()===h0+20&&g.mpMax()===m0+g.gearVal(S.eq.c)&&g.atkMul()>a0&&S.eqs.length===1,'穿上以後攻擊、血量、靈力都變高');
 S.gear.w.lv=3;g.gearWear('d');ok(S.eq.w.id==='d'&&S.eqs[0].id==='a'&&S.gear.w.lv===3,'換武器：舊的回背包，鍛造 +3 留著');S.gear.w.lv=0;
 {const M=S.mat.gear||0;g.gearBreak('a');ok(S.mat.gear===M+4&&!S.eqs.length,'拆掉極品拿 4 個那一界的素材')}
 g.gearTake('w');ok(!g.gearOn('w')&&S.eqs.length===1,'脫下來會回背包');
 // 四、畫面：背包
 S.eqs=[{id:'e1',s:'w',w:'gear',lv:12,q:2,n:1},{id:'e2',s:'a',w:'tide',lv:2,q:0},{id:'e3',s:'a',w:'law',lv:1,q:0}];g.show('gear');
 ok($$('[data-wear]').length===3&&$$('.gp')[0].textContent.includes('新')&&/比身上的少/.test($('#view').textContent)&&!!$('#brkall'),'裝備頁：列出撿到的裝備、標「新」、寫出比身上的多或少');
 click($('[data-wear="e1"]'));ok(S.eq.w.id==='e1'&&/銅齒長劍/.test($('#eqv').textContent),'按「換上」馬上穿好');
 click($('[data-brk="e2"]'));ok(S.eqs.some(x=>x.id==='e2')&&/再按一次/.test($('[data-brk="e2"]').textContent),'拆掉要按第二次');click($('[data-brk="e2"]'));ok(!S.eqs.some(x=>x.id==='e2'),'第二次才真的拆');
 g.show('forge');ok(/銅齒長劍/.test($('#view').textContent),'鍛造台寫的是身上這把的名字');
 // 五、背包滿了
 S.eqs=Array.from({length:GEAR.max},(_,i)=>({id:'f'+i,s:'c',w:'gear',lv:1,q:0}));{const d=DROP.mob,k=d.gear;d.gear=1;const M=S.mat.gear||0,h=g.dropRoll({lv:3},['gear'],0);d.gear=k;ok(S.eqs.length===GEAR.max&&S.mat.gear>M&&/背包滿了/.test(h)&&!/data-wear/.test(h),'背包滿了：新的直接拆成素材，不會不見也不會超過')}
 // 六、整場打完：結算畫面看得到掉落，直接換上
 const D0=DROP.mob;DROP.mob={item:1,gear:1};S.eqs=[];S.eq={};g.show('map');g.enterWorld('gear');g.closeDlg();g.clearTimers();const m=g.F.mons.find(x=>!x.elite);g.F.x=m.x;g.F.y=m.y+1;g.engage(m);await H.wait(H.on);await H.win(true);
 ok(!!$('.drops')&&$$('.drop').length===2&&S.eqs.length===1&&S.eqs[0].w==='gear'&&S.eqs[0].lv===m.f.lv,'打贏的結算寫出掉落：'+$('.drops').textContent);
 {const b=$('.drops [data-wear]');click(b);ok(b.disabled&&S.eqs.length===0&&!!g.gearOn(['w','a','c'].find(k=>g.gearOn(k))),'結算畫面按「換上」就穿好')}
 const sv=JSON.parse(w.localStorage.getItem('rift-proto-v1'));ok(sv.eq&&Object.keys(sv.eq).length===1,'有存檔');click($('#nx'));g.closeDlg();ok(!!$('#fv')&&!g.F.mons.includes(m),'回到地圖');
 // 收服、打輸不掉
 {const x=g.F.mons.find(x=>!x.elite);g.engage(x);await H.wait(H.on);await H.lose(true);ok(!$('.drops')&&!S.eqs.length,'打輸不掉東西');click($('#nx'));g.closeDlg()}
 DROP.mob=D0;
 // 七、舊存檔沒有這些欄位也能玩
 delete S.eq;delete S.eqs;ok(g.hpMax()>0&&g.atkMul()>0,'舊存檔照樣算得出血量和攻擊');for(const v of ['bag','char','forge'])g.show(v);ok(/空著/.test((g.show('gear'),$('#eqv').textContent)),'舊存檔的裝備頁打得開');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack,errs.slice(0,3));process.exit(1)});
};

// ===== gearui =====（01-01j）裝備看得到：一開始就穿著、舊存檔補上、第一場一定掉更好的、地圖入口、裝備頁、撿到的小卡、33 張不同的圖
SECTIONS['gearui']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs'),HTML=fs.readFileSync(FILE,'utf8'),errs=[],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const open=old=>{const d=new JSDOM(HTML,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){if(old)w.localStorage.setItem('rift-proto-v1',JSON.stringify(old))}});d.window.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));return d.window};
(async()=>{
 const w=open(),g=w.__g,H=RBT(w),{$,$$,click,sleep}=H,S=g.S,{GEAR,DROP}=g;g.DRIVE.chest.on=false;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;await sleep(250);g.closeDlg();
 // 一、一開始就有、舊存檔補上
 ok(['w','a','c'].every(k=>S.eq[k]&&S.eq[k].w==='start')&&g.gearName(S.eq.w)==='越界者之劍','新玩家身上三件都有：'+['w','a','c'].map(k=>g.gearName(S.eq[k])));
 {const o=open({lv:9,grade:5,eq:{w:{id:'z',s:'w',w:'tide',lv:9,q:2}},eqs:[{id:'y',s:'a',w:'sun',lv:4,q:0}]}),q=o.__g.S;await sleep(200);ok(q.eq.w.id==='z'&&q.eq.a.w==='start'&&q.eq.c.w==='start'&&q.eqs.length===1&&q.eqs[0].id==='y','舊存檔：空的兩個部位補上，原本穿的和背包不動');
  o.__g.gearTake('a');delete q.eq.c;o.__g.gearStart();ok(!q.eq.a&&!q.eq.c,'只補一次：自己脫下來的不會又跑回來');o.close()}
 // 二、第一場一定掉比身上好的
 const rnd=w.Math.random;{w.Math.random=()=>.999;const h=g.dropRoll({lv:1},['gear'],0);ok(S.eqs.length===1&&g.gearDiff(S.eqs[0])>=2&&/第一件比較好的裝備/.test(h)&&/data-wear/.test(h),'運氣最差、全部答錯，第一場還是掉一件：'+g.gearName(S.eqs[0])+'，多 '+g.gearDiff(S.eqs[0]));
  const n=S.eqs.length;g.dropRoll({lv:1},['gear'],0);ok(S.eqs.length===n,'第二場開始照機率');
  for(const [lv,q] of [[30,3],[12,0]]){delete S.gup;S.eqs=[];const E=S.eq;S.eq={w:{id:'1',s:'w',w:'sun',lv,q},a:{id:'2',s:'a',w:'sun',lv,q},c:{id:'3',s:'c',w:'sun',lv,q}};g.dropRoll({lv:2},['law'],1);ok(S.eqs.length===1&&g.gearDiff(S.eqs[0])>0,`身上已經有 Lv ${lv} 的舊玩家，第一件也比較好（多 ${g.gearDiff(S.eqs[0])}）`);S.eq=E}
  delete S.gup;S.eqs=Array.from({length:GEAR.max},(_,i)=>({id:'f'+i,s:'c',w:'gear',lv:1,q:0}));g.dropRoll({lv:2},['law'],1);ok(!S.gup&&S.eqs.length===GEAR.max,'背包滿的時候先留著，空出來那一場再掉');S.gup=1;S.eqs=[];w.Math.random=rnd}
 // 三、地圖上的入口
 delete S.gseen;g.show('map');await sleep(20);g.closeDlg();ok($('#gbtn')&&$('#gbtn').closest('.mm')&&$('#gbtn').classList.contains('hot'),'地圖右上有「裝備」，沒打開過會亮');
 S.eqs=[{id:'n1',s:'w',w:'rune',lv:6,q:2,n:1},{id:'n2',s:'a',w:'tide',lv:5,q:1,n:1},{id:'n3',s:'c',w:'law',lv:1,q:0},{id:'n4',s:'c',w:'art',lv:1,q:0}];g.show('map');g.closeDlg();ok($('#gbtn .gdot').textContent==='2','沒看過的兩件寫在按鈕上');
 click($('#menu'));ok(/裝備/.test($('.mgrid [data-t="gear"]').textContent)&&/新 2/.test($('.mgrid [data-t="gear"]').textContent),'選單裡也有，寫著新 2');click($('#mclose'));
 click($('#gbtn'));ok(!!$('#eqv')&&!!$('.gxh')&&$$('.gxr').length===3&&$$('.gxt b').length===3,'按一下就到裝備頁：立繪、三個部位、目前加成');
 ok($$('.gp').length===4&&$$('.gp')[0].querySelector('.gd').classList.contains('up')&&/▲ 比身上的多/.test($$('.gp')[0].textContent)&&/\+3% → \+6%/.test($$('.gp')[0].textContent),'撿到的排在下面，比較好的在最前面，寫出現在多少、換上多少');
 click($('#gtab [data-v="c"]'));ok($$('.gp').length===2&&$('#gtab [data-v="c"]').getAttribute('aria-pressed')==='true','只看墜飾：兩件');click($('#gtab [data-v="all"]'));
 {const a=g.atkMul(),h=g.hpMax();click($('[data-wear="n1"]'));click($('[data-wear="n2"]'));ok(S.eq.w.id==='n1'&&S.eq.a.id==='n2'&&g.atkMul()>a&&g.hpMax()>h&&$('.gxt b').textContent==='+6%','換上兩件，加成跟著變');ok(S.eqs.filter(x=>x.w==='start').length===2,'換下來的基本裝備回到背包')}
 {const M=S.mat.gear||0;click($('[data-brk="sw"]'));click($('[data-brk="sw"]'));ok(S.mat.gear===M+1&&!S.eqs.some(x=>x.id==='sw'),'基本裝備也拆得掉，拿 1 個齒輪界的素材')}
 click($('[data-off="c"]'));ok(!S.eq.c&&/空著/.test($('#eqv').textContent),'脫下來寫「空著」');click($('#gofg'));ok(!!$('[data-fg="w"]')&&/墨玉劍/.test($('#view').textContent),'去鍛造台');click($('#gogear'));ok(!!$('#eqv'),'從鍛造台回裝備頁');
 {const q=S.eq.a;S.eq.a={id:'hp',s:'a',w:'tide',lv:9,q:3};g.enterWorld('gear');g.closeDlg();const top=g.hpMax();g.F.run.php=top;g.show('gear');g.gearTake('a');const a=g.F.run.php,b=g.hpMax();g.show('map');g.closeDlg();const t=$('.hpl').textContent.match(/HP (\d+)\/(\d+)/);ok(b<top&&a===b&&t[1]===t[2],`在裝備頁脫下護甲，地圖上的血量跟著降（${top} → ${a}/${b}，${t[0]}）`);S.eqs=S.eqs.filter(x=>x.id!=='hp');S.eq.a=q;g.enterWorld('gear');g.closeDlg();g.show('gear')}
 click($('#tomap'));g.closeDlg();ok(!$('#gbtn .gdot')&&!$('#gbtn').classList.contains('hot'),'看過以後按鈕就不亮了');
 // 四、33 張圖都不一樣，格子和圖檔對得上
 {const P=new Set();for(const id of g.SW.ring)for(const s of ['w','a','c']){S.eqs=[{id:'q',s,w:id,lv:1,q:0}];g.gearView();P.add($('.gp .gpic').getAttribute('style'))}ok(P.size===33,'33 件各有自己的圖');const a=WSZ(DIR+'assets/gear.webp');ok(a[0]/11===a[1]/3,`圖檔大小對得上（${a}）`);for(const id of g.SW.ring)if(!GEAR.ws.includes(id))errs.push('少一欄 '+id)}
 // 五、地圖上打完的小卡
 S.eqs=[];g.enterWorld('gear');g.closeDlg();{const k=DROP.mob;DROP.mob={item:1,gear:1};g.FB.card('S',{xp:9,pot:3,gem:2,left:1,drops:g.dropRoll({lv:20},['gear'],1)},'按左下角的「招式」答題，下一場打得更痛');DROP.mob=k}
 const c=$('.trip.fbr');ok(c.classList.contains('hasg')&&c.querySelector('.drop').classList.contains('gdrop')&&c.querySelector('.gpic')&&!/按左下角/.test(c.textContent),'小卡第一行就是裝備，每次都一樣的提示收起來');
 click(c.querySelector('[data-wear]'));ok(c.querySelector('[data-wear]').disabled&&/換好了，現在/.test(c.textContent)&&!S.eqs.some(x=>x.w==='gear'),'小卡上直接換上');click(c.querySelector('.x'));ok(!$('.trip.fbr'),'可以關掉');
 g.FB.card('S',{xp:9,pot:3,gem:2,left:0,drops:''},'按左下角的「招式」答題');ok(/按左下角/.test($('.trip.fbr').textContent)&&/潛能/.test($('.trip.fbr').textContent),'沒掉裝備的小卡照舊');
 // 六、背包頁
 g.show('bag');ok(!!$('#gogear')&&!!$('#gofg')&&!$('[data-wear]'),'背包頁留一行，按下去到裝備頁');click($('#gogear'));ok(!!$('#eqv'),'到了');
 for(const k of ['1','all','new']){g.gearPeek(k);if(!$('#eqv'))errs.push('gearPeek '+k)}ok($$('.gp').length===0&&/還沒有/.test($('#view').textContent),'看畫面的網址 &gear=1、all、new 都打得開');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack,errs.slice(0,3));process.exit(1)});
};

// ===== react =====（12-30a）怪物的反應、主角的長處、越難節奏越難
SECTIONS['react']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'}),w=dom.window,g=w.__g,H=RBT(w),R=g.RB,{$,click}=H;
const {CFG,MV,DIF,STY,TEMPER,TEMP,REACT,Fight,dist,PAT}=R,out=[],errs=[];w.addEventListener('error',e=>errs.push(e.message));let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++},DT=1/60;
const CARDS=[{n:'斬',k:'atk',mp:3,v:40,to:'one'},{n:'盾',k:'def',mp:3,v:24},{n:'補',k:'heal',mp:4,v:30}];
const mk=(temper,dif=2,o={})=>{const log=[],f=new Fight({foes:[{name:'怪',hp:o.fhp||5000,atk:5,seq:[1],pool:{2:[[0,2]],3:[[0,2,4]]},temper:[].concat(temper||[]),dif,...o.foe}],me:{hp:900,max:900,atk:20,mp:3,...(o.sty?{sty:o.sty}:{})},tier:o.tier||'mid',cards:CARDS,ask:()=>({q:'?',ch:['a','b'],a:0}),assist:o.assist||'off',pat:o.pat||'steady',rand:o.rand||(()=>.99),on:(k,d)=>log.push([k,{...d}])});f.log=log;return f};
const until=(f,c,max=60)=>{const t=f.t;while(!c(f)&&f.t-t<max&&f.over!=='done')f.update(DT);return c(f)};
// 打一輪：q 給每一下的誤差（'x' 是不點）
const combo=(f,q)=>{until(f,f=>f.ph==='combo');let i=0;while(f.ph==='combo'){const b=f.next(),e=Array.isArray(q)?q[Math.min(i,q.length-1)]:q;if(e==='x'){until(f,()=>b.q);i++;continue}until(f,f=>f.t>=b.T+e-DT/2);if(!b.q)f.tap(b.T+e);i++}};
const seen=(f,k,q)=>f.log.some(([a,d])=>a===k&&(!q||d.k===q));
// 一、名單
{const ids=g.SW.ring.flatMap(id=>g.WORLDS.find(x=>x.id===id).foes.map(f=>f[5])),fx=Object.keys(g.FUSE.mon).map(k=>'fx_'+k.replace('+','_')),el=Object.values(g.ART.elite);ok(ids.length===44&&[...ids,...fx,...el].every(i=>TEMP[i]&&TEMP[i].every(t=>TEMPER[t])),'44 隻怪、11 隻融合怪、4 隻精英都有性子');
 ok(g.SW.ring.every(id=>{const L=g.WORLDS.find(x=>x.id===id).foes.map(f=>TEMP[f[5]][0]);return new Set(L.slice(0,3)).size===3&&TEMP[g.WORLDS.find(x=>x.id===id).foes[3][5]].length===2}),'每一界三種一般怪的性子都不一樣，頭目有兩種')}
// 二、膽小：跑遠、不會一格一格跳、追得到
for(const [tier,assist] of [['mid','off'],['low','off'],['mid','wide'],['high','off']]){const f=mk('shy',2,{tier,assist});combo(f,.09);ok(until(f,f=>f.ph==='react'),`膽小（${tier}・${assist}）：打痛了有反應`);let step=0,p={...f.en};while(f.ph==='react'){f.update(DT);step=Math.max(step,dist(p,f.en));p={...f.en}}const d=dist(f.me,f.en),n=tier==='low'||assist==='wide'?REACT.near:REACT.flee;
 ok(Math.abs(d-n)<60&&step<=REACT.run*DT+4,`膽小（${tier}・${assist}）：跑到 ${d.toFixed(0)} 遠，一次最多移 ${step.toFixed(1)}`);
 // 用搖桿自己追：輪到自己以後，第一個光圈重合前就追得到近攻的距離
 until(f,f=>f.ph==='seek');f.used=1;const mp=f.mp;let t=0;while(f.mode()!=='near'&&t<6){const dx=f.en.x-f.me.x,dy=f.en.y-f.me.y,l=Math.hypot(dx,dy)||1;f.move(dx/l,dy/l);f.update(DT);t+=DT}f.move(0,0);const b=f.next();ok(f.mode()==='near'&&t<1.6&&(!b||b.i===0),`膽小（${tier}・${assist}）：用搖桿追 ${t.toFixed(1)} 秒就追到，第一下還沒重合`);
 combo(f,.09);ok(seen(f,'caught')&&!f.cur.scare,'追上去打到：多回 1 點靈力，牠不再躲')}
{const f=mk('shy',2);f.used=1;f.me.x=0;f.me.y=0;combo(f,.09);until(f,f=>f.ph==='seek');ok(f.ph==='seek'&&f.mode()==='far','不追也行：站著就能改用遠攻');combo(f,.09);ok(!seen(f,'caught')&&f.st.shot>0,'遠攻照樣打得到')}
{const f=mk('shy',2);until(f,f=>f.ph==='combo');f.used=1;Object.assign(f.en,{x:MV.ax,y:MV.ay[0]});Object.assign(f.me,{x:MV.ax-110,y:MV.ay[0]+20});combo(f,.09);until(f,f=>f.ph==='react');const k=f.d.k;until(f,f=>f.ph==='back');ok(Math.abs(f.en.x)<=MV.ax&&f.en.y>=MV.ay[0]&&(k==='corner'||dist(f.me,f.en)>300),'在角落：往旁邊跑或停下來喘，不會跑出場地（'+k+'）')}
{const f=mk('shy',2);f.cur.tired=1;const a=f.fhp;combo(f,0);const b=mk('shy',2),c=b.fhp;combo(b,0);ok(Math.abs((a-f.fhp)/(c-b.fhp)-REACT.tired)<.04,'跑不動的那一輪傷害多 25%')}
// 三、靈活
{const f=mk('quick',2);combo(f,.09);until(f,f=>f.ph==='seek');ok(f.cur.hop===1,'靈活：下一輪想閃開');until(f,f=>f.ph==='combo');const b=f.next();until(f,f=>f.t>=b.T+.12);const d0=dist(f.me,f.en);f.tap(b.T+.12);let far=0,st=0,p={...f.en};for(let i=0;i<30;i++){f.update(DT);far=Math.max(far,dist(f.me,f.en));st=Math.max(st,dist(p,f.en));p={...f.en}}ok(seen(f,'hop')&&far>d0+60&&st<36,`只是抓準：牠跳開（${d0.toFixed(0)} → ${far.toFixed(0)}，一格最多 ${st.toFixed(0)}）`);
 const h=mk('quick',2);combo(h,.09);combo(h,0);ok(seen(h,'read')&&!seen(h,'hop'),'第一下完美：看破，跳不開')}
// 四、兇猛
{const f=mk('fierce',2);combo(f,[.09,'x',.09]);until(f,f=>f.ph==='foeAtk');ok(seen(f,'react','roar')&&f.beats.length===2,'兇猛：連段斷掉就反撲，多打一下');const h=mk('fierce',2);combo(h,.09);until(h,f=>f.ph==='foeAtk');ok(seen(h,'cowed')&&h.beats.length===1,'近攻接滿：壓得住，不會多打');
 const r=mk('fierce',2);until(r,f=>f.ph==='combo');r.used=1;r.en.x=300;r.me.x=-200;r.me.y=r.en.y=0;combo(r,.09);const d0=dist(r.me,r.en);until(r,f=>f.ph==='back');ok(seen(r,'react','rush')&&dist(r.me,r.en)<d0*.45,`站遠打：牠衝過來（${d0.toFixed(0)} → ${dist(r.me,r.en).toFixed(0)}）`)}
// 五、硬殼
{const f=mk('shell',2);const h0=f.fhp;combo(f,.09);const full=h0-f.fhp;until(f,f=>f.ph==='seek');ok(f.cur.shell===1,'硬殼：縮起來');const h1=f.fhp;combo(f,[.09,'x',.09]);const half=h1-f.fhp;ok(half<full*.55&&!seen(f,'shellBreak'),`縮著的時候傷害剩一半（${full} → ${half}）`);until(f,f=>f.ph==='foeTell');ok(!f.cur.shell,'過一輪就探頭出來');
 const b=mk('shell',2);combo(b,.09);combo(b,.09);ok(seen(b,'shellBreak')&&!b.cur.shell,'近攻接滿連段：敲開');until(b,f=>f.ph==='foeEnd'||f.ph==='foeAtk');ok(b.ph==='foeEnd'&&seen(b,'daze'),'敲開以後牠停一輪');
 const c=mk('shell',2);combo(c,.09);until(c,f=>f.ph==='seek');c.mp=10;c.card(0);combo(c,'x');until(c,()=>seen(c,'shellBreak'),4);ok(seen(c,'shellBreak'),'放招也敲得開')}
// 六、飄忽
{const f=mk('sly',2);combo(f,.09);until(f,f=>f.ph==='react');const s=Math.sign(f.en.x-f.me.x);let st=0,p={...f.en};while(f.ph==='react'){f.update(DT);st=Math.max(st,dist(p,f.en));p={...f.en}}ok(Math.sign(f.en.x-f.me.x)===-s&&f.me.face===-s&&st<26,`飄忽：繞到背後，主角跟著轉身，一格最多移 ${st.toFixed(0)}`)}
// 七、主角的長處
{const one=(sty,d)=>{const f=mk([],0,{sty});until(f,f=>f.ph==='combo');f.used=1;f.en.x=200;f.me.x=200-d;f.me.y=f.en.y=0;const b=f.next(),h=f.fhp;until(f,f=>f.t>=b.T-DT/2);f.tap(b.T);until(f,f=>f.fhp<h,1);return h-f.fhp};
 const n={A:one('A',120),B:one('B',120),C:one('C',120)},r={A:one('A',500),B:one('B',500),C:one('C',500)};ok(n.A>n.B&&n.B>n.C&&r.C>r.B&&r.B>r.A,`近攻 拓荒者 ${n.A}、遊俠 ${n.B}、領航員 ${n.C}；遠攻 ${r.A}、${r.B}、${r.C}`);ok(n.A>r.A&&r.C<=n.A,'領航員站遠和拓荒者貼近差不多，不會站遠就比較划算');
 const f=mk([],0,{sty:'A'}),h=mk([],0,{sty:'B'});for(const x of [f,h]){x.used=1;x.en.x=200;x.me.x=200-270;x.me.y=x.en.y=0}ok(f.mode()==='near'&&h.mode()==='far','拓荒者近攻打得比較遠');
 const s=mk([],0,{sty:'B'});combo(s,.09);until(s,f=>f.ph==='combo');s.used=1;s.en.x=300;s.me.x=-200;combo(s,.09);ok(seen(s,'swap'),'遊俠換遠近：那一輪 +20%');
 const c=mk([],0,{sty:'C'});until(c,f=>f.ph==='combo');c.used=1;c.en.x=400;c.me.x=-300;c.farN=1;c.ph='foeTell';c.atk=[0];c.startFoe();ok(c.beats.length===2,'領航員站遠，怪物最多多丟一次')}
// 八、越難節奏越難
{const gap=(d,a='off',t='mid')=>mk([],d,{assist:a,tier:t}).g.gap;ok([1,2,3,4].every(d=>gap(d)>gap(d+1))&&gap(5)>CFG.mid.gap*.8,'五級的拍子一級比一級快：'+[1,2,3,4,5].map(d=>gap(d).toFixed(2)));ok([2,3,4,5].every(d=>gap(d,'wide')>=CFG.mid.gap&&gap(d,'auto')>=CFG.mid.gap)&&gap(5,'off','low')>=CFG.low.gap*.93,'開時機輔助不會變快，低年級只快一點點');
 ok(mk([],3).g.combo===3&&mk([],4).g.combo===4&&mk([],5).g.combo===4,'精英和頭目：連段多一下');
 const pats=(d,t='mid')=>{const f=mk([],d,{pat:'mix',tier:t,rand:Math.random}),s=new Set();for(let i=0;i<60;i++){f.comboN=i;f.pat=f.pick();s.add(f.pat)}return s};const P=[1,2,3,4,5].map(d=>pats(d));ok(P[0].size<=5&&!P[0].has('sync')&&!P[1].has('twin')&&P[2].has('twin')&&!P[2].has('wave')&&P[3].has('wave')&&P[4].has('twin')&&!pats(5,'low').has('twin'),'花樣一級比一級多：'+P.map(s=>s.size)+'；低年級不出最難的兩種');
 for(const k of ['twin','wave'])for(const t of ['mid','high']){const f=mk([],5,{pat:k,tier:t});combo(f,0);ok(f.st.full===1&&f.st.maxChain>=4,`${PAT[k].n}（${t}）：全部抓準接得滿`)}
 let four=0,hard=0;for(let i=0;i<60;i++){const f=mk([],5,{rand:Math.random,foe:{seq:[3]}});f.foeTurn();if(f.atk.length===4)four++;if(f.atk.some(x=>x%1||x===1))hard++}ok(four>5&&hard>15,'頭目有時連打四下、拍子也難');const e=mk([],1,{foe:{seq:[3]}});e.foeTurn();ok(e.atk.length===2,'最簡單的怪一輪最多打兩下')}
// 九、每種性子都打得完：完全不拖曳、時機輔助自動；和自己亂走
for(const t of Object.keys(TEMPER)){let bad=0,T=0;for(let i=0;i<6;i++){const f=mk(t,1+i%5,{fhp:700,assist:i%2?'auto':'wide',rand:Math.random,sty:'ABC'[i%3]});while(f.over!=='done'&&f.t<240){f.update(DT);if(f.q)f.answer(0);if(i%2===0&&(f.ph==='combo'||f.ph==='foeAtk')){const b=f.next();if(b&&f.t>=b.T)f.tap(b.T)}if(!isFinite(f.en.x+f.me.x)||Math.abs(f.en.x)>MV.ax+.1)bad++}T+=f.t;if(f.over!=='done')bad++}ok(!bad,`${TEMPER[t].n}：不拖曳也打得完，平均 ${(T/6).toFixed(0)} 秒`)}
(async()=>{
 // 十、畫面：戰前說明、狀態字、形象
 g.closeDlg();const S=g.S;S.grade=5;S.lv=8;S.look='A';g.enterWorld('gear');g.closeDlg();g.clearTimers();const foe=(i,b)=>{let f;do f=g.mkFoe(b);while(!b&&f.art!==g.WORLDS.find(x=>x.id==='gear').foes[i][5]);return f};
 g.startTac([foe(0)],{});ok($('.b-tp')&&/膽小/.test($('.b-tp').textContent)&&/近戰優勢/.test($('.b-tp').textContent)&&/難度 1/.test($('.b-st').getAttribute('aria-label')),'戰前說明：節奏難度、性子、長處');
 S.look='C';g.B=g.B;g.startTac([foe(0,true)],{boss:true});ok(/飄忽、兇猛/.test($('.b-tp').textContent)&&/遠攻優勢/.test($('.b-tp').textContent)&&/難度 5/.test($('.b-st').getAttribute('aria-label')),'頭目：五顆星、兩種性子；換形象就換長處');
 for(const i of [0,1,2]){S.look='A';g.startTac([foe(i)],{});await H.begin();R.F.L[0].hp=R.F.L[0].max=3000;const k=[];const F=R.F,on=F.o.on;F.o.on=(a,d)=>{k.push(a+(d&&d.k?':'+d.k:''));on(a,d)};for(let n=0;n<900&&!k.some(x=>/^react/.test(x))&&!k.includes('cowed');n++){R.tick(.03);if(F.q)F.answer(F.q.a);if(F.ph==='combo'){const b=F.next();if(b&&F.t>=b.T+.1&&!(i===2&&b.i))F.tap()}}for(let n=0;n<30;n++)R.tick(.03);ok(k.some(x=>/^react/.test(x)),'遊戲裡真的看得到反應：'+foe(i).name+' '+k.filter(x=>/^react/.test(x)))}
 g.S.look='B';g.show('char');ok(/遠近皆宜/.test($('#view').textContent),'角色頁寫出長處');delete S.look;S.rb=null;g.enterWorld('gear');g.closeDlg();g.clearTimers();g.startTac([foe(1)],{});ok(/近戰優勢/.test($('.b-tp').textContent),'舊存檔沒選過形象也能打');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack,errs.slice(0,3));process.exit(1)});
};

// ===== poe =====（01-01a）全部換成 docs/POE 的素材：檔案齊全、沒有舊圖、一個版本放得下
SECTIONS['poe']=function(){const fs=require('fs'),src=fs.readFileSync(FILE,'utf8'),A=DIR+'assets/';let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'ok ':'FAIL ')+m)};
 const all=[],walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true}))f.isDirectory()?walk(d+f.name+'/'):all.push(d+f.name)};walk(A);
 ok(all.length+1<=512,'一個版本放得下（'+(all.length+1)+' 個檔案，上限 512）');
 ok(all.every(f=>/\.(webp|json)$/.test(f)),'沒有留下舊的 png');
 ok(!/data:image\/(png|webp)/.test(src)&&!/assets\/[\w\/]+\.png/.test(src),'程式裡沒有寫死的舊圖');
 ok(all.filter(f=>/\.webp$/.test(f)).every(f=>{const b=fs.readFileSync(f);return b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP'&&b.readUInt32LE(4)+8===b.length}),'每張圖都完整');
 const Z=['gear','tide','rune','forest','ridge','law','ancient','tech','sun','art','camp'];
 for(const z of [...Z,'town']){const s=WSZ(A+'sea/'+z+'/ground.webp');ok(s[1]===512&&s[0]>=512*6&&['side','top','atlas'].every(f=>fs.existsSync(A+'sea/'+z+'/'+f+'.webp')),z+' 的地磚、牆面、擺設都在')}
 ok(Z.every(z=>WSZ(A+'bt/bg_'+z+'.webp').join()==='3040,1856'),'十一界的戰鬥背景都在');
 const at=new Function('return '+src.match(/const SEA_ATLAS=(\{[\s\S]*?\n\});/)[1])(),iso=new Function('return '+src.match(/const SEA_ISO=(\{[\s\S]*?\});\n/)[1])(),out=[];
 for(const f in at)if(WSZ(A+'sea/'+f+'/atlas.webp').join()!==at[f][''].join())out.push(f+' 尺寸');
 for(const n in iso){const e=iso[n],p=(at[e[0]]||{})[n],W=(at[e[0]]||{})[''];if(!p||p[0]+e[4]>W[0]+1||p[1]+e[5]>W[1]+1)out.push(n)}
 ok(Object.keys(iso).length>400&&!out.length,Object.keys(iso).length+' 張擺設都切得到 '+out.slice(0,6));
 console.log(bad?bad+' FAILED':'ALL PASS');if(bad)process.exitCode=1};

// ===== field =====（01-01c）在地圖上直接打：走近開打、牆、離開、招式強化、頭目和融合怪、設定切換、舊存檔
SECTIONS['field']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const g=w.__g,H=RBT(w),{$,$$,click,sleep}=H,FB=g.FB,R=g.RB,out=[];FB.off=0;g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;g.FX.step=g.FX.enc=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
const into=(id,gr=5)=>{g.S.grade=gr;g.enterWorld(id);g.closeDlg();g.clearTimers();g.F.calm=0};
const wild=()=>g.F.mons.filter(m=>!m.fx&&!m.elite);
// 站到一隻怪旁邊 d 格、中間沒有東西的地方；其他怪先搬走才不會一起上
const by=(m,d=2)=>{const [x,y]=g.MW.xy(m);for(let r=d;r>=1;r-=.25)for(let k=0;k<16;k++){const a=k*Math.PI/8,u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;let good=1;for(let i=0;i<9;i++)if(FB.hit(u+(x-u)*i/10,v+(y-v)*i/10,.3))good=0;if(good){g.F.x=u;g.F.y=v;return true}}return false};
const pick=()=>wild().find(m=>by(m)),one=m=>{g.F.mons=g.F.mons.filter(q=>q===m||Math.hypot(q.x-m.x,q.y-m.y)>FB.join+2)};
const fight=async m=>{m=m||pick();by(m);one(m);FB.start(m);await H.wait(()=>R.F);return m};
const KEY={l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown'},key=(k,on)=>w.dispatchEvent(new w.KeyboardEvent(on?'keydown':'keyup',{code:KEY[k],key:KEY[k],bubbles:true}));
// 一般怪打贏：先把三選一用掉，才會走小卡那條
const win=async()=>{R.F.L.forEach(e=>{e.hp=0});R.F.finish('win');for(let i=0;i<200&&R.F&&R.F.over!=='done';i++)R.tick(.05);await H.wait(()=>$('#nx')||!$('#rb'))};
(async()=>{
 await sleep(200);g.closeDlg();into('gear');
 ok(R.opt().where==='map'&&FB.on(),'預設就是在地圖上打');
 {const a=FB.o;FB.o=[20.3,31.7];let e=0;for(const [x,y] of [[20.3,31.7],[25,30],[11.2,40.9]]){const p=FB.rel(x,y),c=FB.cell(p.x,p.y);e=Math.max(e,Math.abs(c[0]-x),Math.abs(c[1]-y))}const p=FB.rel(21.3,31.7);ok(e<1e-6&&Math.abs(Math.hypot(p.x,p.y*2)-FB.U)<2,'格子和戰鬥的距離換算對得起來，一格 '+Math.round(Math.hypot(p.x,p.y*2)));FB.o=a}
 // 走近才開打
 let m=pick(),F=g.F;one(m);{const [x,y]=g.MW.xy(m),d=Math.hypot(x-F.x,y-F.y),v={x:(x-F.x)/d,y:(y-F.y)/d};
  for(let i=0;i<20;i++)FB.near({x:-v.x,y:-v.y},.05);ok(!FB.act,'從旁邊走開，不會開打');
  FB.near(v,.05);FB.near(v,.05);ok(!FB.act&&$('#engr')&&parseFloat($('#engr').style.getPropertyValue('--k'))>0,'朝怪物走，腳下的圈開始填');
  for(let i=0;i<8;i++)FB.near({x:-v.x,y:-v.y},.05);ok(!FB.act&&!$('#engr'),'填到一半走開，圈就消掉');
  const fv=$('#fv');let n=0;while(!FB.act&&n<40){FB.near(v,.05);n++}ok(FB.act&&Math.abs(n*.05-FB.hold)<.11,'圈填滿（'+(n*.05).toFixed(2)+' 秒）就在原地開打');
  await H.wait(()=>R.F);ok(R.scr==='fight'&&fv===$('#fv')&&fv.contains($('#rb'))&&!$('.b-cd'),'不換畫面、不跳出選卡，直接開始');
  ok(R.F.cards.length===5&&R.F.cards.every(c=>!c.boost)&&['atk','def','heal','buff'].every(k=>R.F.cards.some(c=>c.k===k)),'沒強化過就帶五張：攻擊、防禦、治療、輔助都有');
  ok(R.X0.foes.length===1&&Math.hypot(R.F.en.x,R.F.en.y)>1,'怪物從牠原本站的地方開始打')}
 // 打贏
 {const n=F.mons.length,fv=$('#fv'),xp=g.B.exp;await win();if($('#nx')){const p=$('[data-pick]');ok(!!p,'每天第一場勝利：結算畫面可以三選一');for(let i=0;i<6&&$('#rbp [data-pick]');i++)click($('#rbp [data-pick]'));click($('#nx'))}await sleep(30);
  ok(!$('#rb')&&fv===$('#fv')&&!F.busy&&g.B.mode==='run'&&!F.mons.includes(m)&&g.B.exp>xp,'打贏回到同一張地圖，那隻怪不見了，拿到經驗')}
 g.clearTimers();F.calm=0;{F.mons.length<5&&0;const a=await fight();await win();if($('#nx')){for(let i=0;i<6&&$('#rbp [data-pick]');i++)click($('#rbp [data-pick]'));click($('#nx'));g.clearTimers();F.calm=0;await fight();await win()}ok(!$('#rb')&&$('.trip.fbr')&&/打贏了/.test($('.trip.fbr').textContent)&&!F.busy,'之後的一般怪：只出一張小卡，不擋路');ok(F.calm>Date.now()+500,'打完有一小段時間不會馬上碰上下一隻');g.clearTimers();F.calm=0}
 // 兩隻一起上、小二以下不會
 {m=pick();const o=wild().find(q=>q!==m),[x,y]=g.MW.xy(m),q=FB.open(x+1.2,y+.4);g.F.mons=[m,o];o.x=Math.round(q[0]);o.y=Math.round(q[1]);g.MW.st=g.MW.st;const V=g.MW.vis(o);if(V){V.vx=o.x;V.vy=o.y}by(m);FB.start(m);await H.wait(()=>R.F);
  ok(R.X0.foes.length===2&&R.F.L.length===2,'旁邊的另一隻會一起上');await win();if($('#nx'))click($('#nx'));ok(!F.mons.includes(m)&&!F.mons.includes(o),'兩隻都打倒，地圖上兩隻都不見');g.clearTimers();F.calm=0;
  into('gear');g.S.grade=1;m=pick();const o2=wild().find(q=>q!==m);const [x2,y2]=g.MW.xy(m),q2=FB.open(x2+1.2,y2+.4);g.F.mons=[m,o2];o2.x=Math.round(q2[0]);o2.y=Math.round(q2[1]);const V2=g.MW.vis(o2);if(V2){V2.vx=o2.x;V2.vy=o2.y}by(m);FB.start(m);await H.wait(()=>R.F);ok(R.X0.foes.length===1,'一、二年級一次只打一隻');click($('#rbz'));await sleep(20);ok(R.paused&&!$('#rbpause').hidden,'可以暫停');
  const lv=$$('#rbpause button').find(b=>/離開/.test(b.textContent));const n=g.F.mons.length;click(lv);await sleep(60);ok(!$('#rb')&&g.F.map==='gear'&&g.B.mode==='run'&&g.F.mons.includes(m),'暫停選離開：一定走得掉，怪物還在附近');g.clearTimers()}
 // 走遠就離開
 into('gear');F=g.F;{let done=0;for(const q of wild()){if(!by(q))continue;const a=[['l',-1,0],['r',1,0],['u',0,-1],['d',0,1]];FB.o=[F.x,F.y];const D=a.map(([k,x,y])=>{const r=FB.ray(0,0,x*1500,y*750);return [k,Math.hypot(r.x,r.y*2),x*(F.x-q.x)]}).filter(z=>z[1]>1400);if(!D.length)continue;
   await fight(q);key(D[0][0],1);let t=0,warn=0;while(R.F&&R.F.over!=='done'&&t<20){R.tick(.03);t+=.03;if(R.F&&R.F.warn)warn=1;if(R.F&&R.F.q)R.F.answer(R.F.q.a)}key(D[0][0],0);await sleep(80);
   ok(!$('#rb')&&t<15&&warn&&F.mons.includes(q)&&g.B.mode==='run','一直往旁邊走 '+t.toFixed(1)+' 秒就離開，先提醒過，怪物還在');done=1;break}ok(done,'找得到空曠的地方試');g.clearTimers()}
 // 牆
 {into('gear');F=g.F;let bad=0,foe=0,n=0;const W=wild().map(m=>{const [x,y]=g.MW.xy(m).map(Math.round);let c=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)c+=!!g.solidT(x+a,y+b);return [c,m]}).filter(q=>by(q[1])).sort((a,b)=>b[0]-a[0]);
  for(const [c,m] of W.slice(0,4)){await fight(m);R.F.fhp=R.F.en.max=9e5;for(let i=0;i<500&&R.F&&!R.F.over;i++){if(i%16===0){for(const k in KEY)key(k,0);key('lrud'[i/16*7%4|0],1);if(i%32)key('lrud'[i/16*3%4|0],1)}R.F.hp=R.F.max;R.tick(.04);if(!R.F)break;if(R.F.q)R.F.answer(R.F.q.a);n++;bad+=FB.hit(...FB.cell(R.F.me.x,R.F.me.y),.2);foe+=FB.hit(...FB.cell(R.F.en.x,R.F.en.y),.2)}for(const k in KEY)key(k,0);if($('#rb')){R.leave();g.tacFlee()}await sleep(40);g.clearTimers();F.calm=0}
  ok(n>800&&!bad&&!foe,'在牆邊亂走 '+n+' 步，主角和怪物都沒有穿進牆裡 '+bad+' '+foe)}
 // 招式強化：先答題，之後三場有效
 {into('gear');F=g.F;ok($('#kbtn')&&!$('#kbtn').hidden&&/答題強化/.test($('#kbtn').textContent),'地圖左下角有「招式」');click($('#kbtn'));ok(R.scr==='prep'&&$('.b-cd')&&/整備招式/.test($('#rbp').textContent)&&$('#fv').contains($('#rb')),'打開整備，不離開地圖');
  H.cards(true);click($('#b-go'));await sleep(40);const u=R.opt().use;ok(!$('#rb')&&u&&u.left===3&&u.ids.filter(x=>x.up).length===5&&/強化 5 張/.test($('#kbtn').textContent),'五題答對，強化五張，可以打 3 場');g.clearTimers();F.calm=0;
  await fight();ok(R.F.cards.every(c=>c.boost),'開打時五張都是強化的');await win();if($('#nx'))click($('#nx'));ok(R.opt().use.left===2,'打完剩 2 場');g.clearTimers();F.calm=0;
  click($('#kbtn'));click($('#b-flee'));await sleep(20);ok(!$('#rb')&&R.opt().use.left===2,'打開又收起，強化還在');g.clearTimers()}
 // 頭目、融合怪、精英：先選卡，再在地圖上打；試煉照舊
 {into('gear');F=g.F;g.startTac([g.mkFoe(true)],{boss:true});ok(R.fld&&R.scr==='prep'&&$('#fv').contains($('#rb')),'頭目：先在地圖上選卡');await H.begin(true);ok(R.F.fld&&R.F.cards.every(c=>c.boost),'選完在原地開打');R.leave();g.tacFlee();g.clearTimers();
  into('gear');const f=g.mkFuse(...Object.keys(g.FUSE.mon).find(k=>k.split('+').includes('gear')&&k.split('+').every(z=>g.openAt(z))).split('+'),{x:F.x+2,y:F.y});g.startTac([f],{});ok(R.fld&&$('[data-fx]')&&$('#b-go').disabled,'融合怪：還是先挑弱點');await H.begin(true);ok(!!R.F.fld,'融合怪在地圖上打');R.leave();g.tacFlee();g.clearTimers();
  into('gear');g.startTac([Object.assign(g.mkFoe(false),{trial:1})],{trial:'gear'});ok(!R.fld&&!$('#fv'),'入門試煉還是在擂台上');R.leave();g.tacFlee&&g.enterWorld('gear');g.closeDlg();g.clearTimers()}
 {into('gear');g.startTac([g.mkFoe(false,{lv:31})],{});await H.wait(()=>R.F);R.tick(.05);ok(/比你高 \d+ 級/.test($('#rbpt').textContent),'比主角高很多級的怪，開場會提醒');R.leave();g.tacFlee();g.clearTimers()}
 // 打的時候，別的怪、精英、融合怪都插不進來；關掉說明框也一樣
 {const fk=Object.keys(g.FUSE.mon).find(k=>k.split('+').includes('gear')&&k.split('+').every(z=>g.openAt(z))),near=(x,y,m)=>{const c=FB.open(g.F.x+x,g.F.y+y);Object.assign(m,{x:c[0],y:c[1]});g.F.mons.push(m);return m};
  into('gear');const q=pick();one(q);const note=w.document.createElement('div');note.className='dlg note';$('#fv').appendChild(note);FB.start(q);await H.wait(()=>R.F);ok(!$('.dlg')&&R.F&&g.F.busy,'開打時，還開著的說明框會收掉');const F0=R.F,X=R.X0;
  const fx=near(1,.2,{id:9e5,fx:1,f:g.mkFuse(...fk.split('+'),{x:Math.round(g.F.x),y:Math.round(g.F.y)})}),nm=near(-1,.2,{id:9e5+1,f:g.mkFoe(false)}),el=near(.2,-1,{id:9e5+2,elite:1,f:g.mkFoe(false)});g.S.elite=Object.assign(g.makeElite('gear','tide'),{w:'gear'});
  const poke=()=>{g.closeDlg();g.F.calm=0;for(let i=0;i<30;i++)FB.near(null,.05);for(const m of [fx,nm,el]){g.engage(m);FB.start(m)}g.monTick()};
  poke();ok(R.F===F0&&R.X0===X&&R.scr==='fight'&&g.F.busy,'打到一半，融合怪、精英、一般怪走到旁邊都不會換場');
  for(let i=0;i<4000&&R.F===F0&&!F0.q;i++){F0.hp=F0.max;F0.fhp=Math.max(F0.fhp,1);R.tick(.05)}ok(R.F===F0&&!!F0.q,'等到短題出來');poke();ok(R.F===F0&&!!F0.q&&R.scr==='fight','出短題的時候也不會換場');
  await sleep(300);ok(R.F===F0&&g.F.mons.includes(fx),'旁邊的怪留在原地等');R.leave();g.tacFlee();g.clearTimers();ok([q,fx,nm].every(z=>g.F.mons.filter(m=>m===z).length===1),'離開以後每一隻都在，沒有多也沒有少');
  g.S.elite=null;into('gear');const a=pick();await fight(a);const b=near(1,.2,{id:9e5+3,fx:1,f:g.mkFuse(...fk.split('+'),{x:Math.round(g.F.x),y:Math.round(g.F.y)})});g.startTac([b.f],{mon:b,mons:[b]});FB.hide();ok(R.X0.foes[0].name===b.f.name&&!g.F.mons.includes(b)&&g.F.mons.filter(m=>m===a).length===1,'硬要換一場時，準備中的怪不會在地圖上再畫一隻');R.leave();g.tacFlee();g.clearTimers()}
 // 先選卡的怪不擋主角；戰鬥中的通知等打完才出
 {let bad=0,n=0;const fk=Object.keys(g.FUSE.mon).find(k=>k.split('+').includes('gear')&&k.split('+').every(z=>g.openAt(z)));for(const [x,y] of [[.7,.7],[-.7,-.7],[-.7,.7],[.7,-.7],[.2,.3]]){into('gear');const c=FB.open(g.F.x+x,g.F.y+y);const m={id:9e5+n,x:c[0],y:c[1],fx:1,f:g.mkFuse(...fk.split('+'),{x:Math.round(g.F.x),y:Math.round(g.F.y)})};g.F.mons=[m];FB.start(m);const a=R.fld.at[0];n++;if(Math.abs(a.x)<150||FB.hit(...FB.cell(a.x,a.y)))bad++;R.leave();g.tacFlee();g.clearTimers()}ok(n===5&&!bad,'融合怪從哪一邊靠近，準備畫面都不會擋到主角');
  into('gear');await fight();const has=()=>$$('.toast').some(e=>/界燈連續/.test(e.textContent));$$('.toast').forEach(e=>e.remove());g.S.lamp=null;g.lampTouch();await sleep(1000);ok(R.scr==='fight'&&!has(),'戰鬥中不跳出界燈通知');await win();if($('#nx'))click($('#nx'));g.clearTimers();ok(await H.wait(has,9000),'界燈通知打完才跳出來')}
 // 打輸
 {into('gear');await fight();R.F.hp=0;R.F.finish('lose');await H.over();ok($('#nx')&&/交界城/.test($('#rbp').textContent),'打輸：說明送回交界城');click($('#nx'));await sleep(40);ok(!$('#rb')&&g.F&&g.F.map==='town','回到交界城');g.clearTimers();ok(!FB.on(),'交界城裡不會開打')}
 // 設定
 {into('gear');g.settings();const b=$('[data-seg="where"][data-v="scene"]');ok(!!b,'設定頁可以切換打怪方式');click(b);ok(R.opt().where==='scene','選了「切到戰場」');into('gear');m=pick();g.engage(m);await H.wait(()=>$('.b-cd'));ok(!R.fld&&R.scr==='prep'&&!$('#fv'),'換回原來的戰場');R.leave();R.opt().where='map';
  g.S.rb={assist:'wide',n:9};ok(R.opt().where==='map'&&R.opt().assist==='wide','舊存檔沒有這個設定：用新的打法，其他設定留著');g.S.rb=null}
 // 十一界都打一場
 for(const id of g.SW.ring)for(const gr of [3,5,7]){if(!g.openAt(id,gr))continue;into(id,gr);if(g.F.map!==id)continue;const q=pick();if(!q){ok(0,id+' 找不到怪');continue}await fight(q);if(!R.F||!R.F.fld){ok(0,id+' '+gr+' 沒有開打');continue}let t=0,tap=0;while(R.F&&R.F.over!=='done'&&t<160){R.tick(.03);t+=.03;const f=R.F;if(!f||f.over)continue;f.hp=Math.max(f.hp,f.max*.5);if(f.q){if(f.pt>.6)f.answer(f.q.a);continue}const b=f.next();if(!b||f.ph!=='combo'&&f.ph!=='foeAtk')continue;if(b.k==='hold'){if(!b.h){if(f.t>=b.T){f.down=1;f.tap(f.t)}}else if(f.t>=b.E){f.down=0;f.release(f.t)}}else if(b.k==='roll'){if(f.t>=b.T&&(!b.lt||f.t-b.lt>.12)){b.lt=f.t;f.tap(f.t)}}else if(f.t>=b.T)f.tap(f.t)}
  await H.wait(()=>$('#nx')||!$('#rb'));ok(t<150&&!g.F.mons.includes(q),id+' '+gr+' 年級在地圖上打完一場（'+t.toFixed(0)+' 秒）');if($('#nx'))click($('#nx'));g.clearTimers()}
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack,errs.slice(0,3));process.exit(1)});
};

// ===== daily =====
// 題目風格（01-01 起）：題目從生活裡的事開始、選項不會一眼看出答案、沒有遊戲世界的用語、節奏戰鬥的短題夠用、應用題的數字合理
SECTIONS['daily']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message));let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log((c?'ok ':'FAIL ')+m)};
const box=d.createElement('div'),text=h=>{box.innerHTML=String(h).replace(/<br>/g,' ');return box.textContent.trim()},len=s=>[...s].reduce((a,c)=>a+(c.charCodeAt(0)<256?.55:1),0);
const bareDef=/^(下面|「[^」]{1,8}」(是|的意思|指的是|最接近))/,game=/齒輪|晶石|嗶嗶|機油|萬嶺|聯軍|飛船|交界城|補給站|走音蝙蝠|嘀咕石|標點鏢|咒語|工坊/;
const seen=new Map(),def=[],give=[],word=[],long=[],say=(a,m=4)=>a.length?' — '+a.slice(0,m).join(' | '):'';
for(const k in g.UNITS)for(const u of g.UNITS[k])for(let i=0;i<60;i++){const q=u.gen();if(seen.has(q.sig))continue;const t=text(q.q);seen.set(q.sig,t);
 if(game.test(t))word.push(q.sig+' '+t);if(bareDef.test(t))def.push(q.sig+' '+t);
 if(q.t==='c'){const l=q.ch.map(c=>len(text(c))),o=Math.max(...l.filter((_,j)=>j!==q.a));if(l[q.a]>=8&&l[q.a]>=1.7*o)give.push(q.sig+' '+text(q.ch[q.a]))}
 if(!/<svg/.test(q.q)&&len(t.replace(/\s+/g,''))>130)long.push(q.sig)}
ok(seen.size>1300,'十一界的題庫都抽得到（'+seen.size+' 題）');
ok(!def.length,'題目從生活裡的事開始，不是「下面哪一個」或問名詞的意思'+say(def));
ok(give.length<=10,'正確答案不會明顯比其他選項長（'+give.length+' 題，最多 10 題）'+(give.length>10?say(give):''));
ok(!long.length,'題目不會太長'+say(long));
for(const k in g.LIT)for(const q of g.LIT[k]){const t=text(q.q);if(game.test(t))word.push(k+' '+t)}
for(const k in g.OPK)for(const y of [3,5,7])for(let i=0;i<40;i++){let q;try{q=g.OPK[k](y)}catch(e){break}if(!q)break;const t=text(q.q);if(game.test(t))word.push(k+' '+t)}
ok(!word.length,'題庫、閱讀題、操作題都沒有遊戲世界的用語'+say([...new Set(word)]));
const few=[];for(const x of g.WORLDS.filter(x=>x.set&&g.THEME&&g.THEME[x.id]))for(const y of [3,5,7].filter(y=>y>=x.from)){const p=g.RB.shortPool(x.id,y).length;if(p<24)few.push(x.id+y+' '+p)}
ok(!few.length,'節奏戰鬥的短題每一界每個年級至少 24 題'+say(few,9));
const M=g.UNITS.m7.find(u=>u.id==='m7int'),odd=[];for(let i=0;i<400;i++){const q=M.gen(),t=text(q.q).replace(/−/g,'-'),v=(t.match(/-?\d+/g)||[]).map(Number);if(t.includes('攝影機')?v.some(x=>x<-40):t.includes('合歡山')?q.a<-15||q.a>25:q.a<-40||q.a>35)odd.push(t+' => '+q.a)}
ok(!odd.length,'氣溫、冷凍庫、潛水的數字合理'+say(odd));
const robo=[],axis=[];for(const y of [3,5,7])for(let i=0;i<120;i++){const a=text(g.OPK.trobo(y).q),b=text(g.OPK.haxis(y).q);if(len(a)>40)robo.push(a);if(/^[^「]*是(西元|西元前) ?\d+ 年的事/.test(b)||!/「/.test(b))axis.push(b)}
ok(!robo.length,'送餐機器人的題目在手機上兩三行內看得完'+say(robo,2));ok(/:has\(\.qt-robo\) \.qs:not\(:has\(\.hint\)\)\{flex-shrink:0\}/.test(require('fs').readFileSync(FILE,'utf8')),'送餐機器人的題目那一塊不會被作答區壓縮');
ok(!axis.length,'時間軸的題目都從解說牌、剪報這類場合開始'+say([...new Set(axis)]));
ok(!errs.length,'沒有錯誤訊息'+say(errs));
console.log(bad?bad+' FAILED':'all '+n+' passed');process.exit(bad?1:0)};

// ===== cardfx =====
// 每張裂紋卡自己的魔法特效（CFX）：50 張都有、畫得出來、不影響傷害和節奏。需要 canvas
SECTIONS['cardfx']=async function(){
const {JSDOM}=require('jsdom'),html=require('fs').readFileSync(FILE,'utf8'),out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++},say=L=>L.length?'：'+L.slice(0,6).join('、'):'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// 用網址打開「一直重放」的畫面，動畫改成自己一格一格走
const open=async q=>{const errs=[],dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/?world=gear&grade=5&'+q}),w=dom.window;w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const R=w.__g.RB;R.load=()=>Promise.resolve();R.begin(R.pool().slice(0,3));for(let i=0;i<500&&!R.F;i++)await sleep(10);w.requestAnimationFrame=()=>0;return {w,g:w.__g,R,errs}};
const A=await open('card=all&map=1'),{g,R}=A,X=g.CFX,IDS=g.CARDDEF.map(c=>c.id);
ok(IDS.length===50&&IDS.every(i=>X.D[i]&&typeof X.D[i].d==='function'&&X.D[i].p.length>=4),'50 張卡都有自己的特效'+say(IDS.filter(i=>!X.D[i])));
ok(new Set(IDS.map(i=>X.D[i].d.toString())).size===50,'50 種畫法都不一樣');
const blk=html.slice(html.indexOf('const CFX='),html.indexOf('CFX 結束'));ok(blk.length>20000&&!/shadowBlur|\.filter=/.test(blk),'特效不會替人物加光暈或濾鏡');
// 每張卡放一次：每一格都畫，記下有沒有畫東西、幾個目標
const cast=(O,c)=>{const F=O.R.F;F.hp=30;F.L.forEach(e=>e.hp=e.max);F.mp=10;F.shield=0;F.buff=1;F.shots=[];F.cards[0]={...c};F.queue=0;O.R.cfx=null;F.cast('seek');return F};
const run=(O,c,now)=>{const sv=O.w.Math.random,F=O.R.F,r=F.rand;if(now)F.rand=()=>(['atk','heal','def','mp'].indexOf(now)+.1)/4;cast(O,c);F.rand=r;O.w.Math.random=sv;const x=O.R.cfx,at=F.d.at;let n=0;const T=x?x.us.length:0;for(;n<300&&O.R.cfx===x&&x;n++)O.R.tick(1/60);return {x,at,T,n,F}};
for(const [nm,O] of [['地圖上',A],['切到戰場',await open('card=all&map=0')]]){const no=[],time=[],tgt=[],stay=[];
 for(const id of IDS){const c=O.R.kCard(id),{x,at,T,n}=run(O,c);if(!x||x.id!==id){no.push(id);continue}
  if(Math.abs(x.H-at*1.12)>.001)time.push(id);if(T!==(c.to==='many'||c.to==='all'?Math.min(2,O.R.F.L.length):1))tgt.push(id+' '+T);if(n>=300)stay.push(id)}
 ok(!no.length,nm+'：每張卡出手時用自己的特效'+say(no));ok(!time.length,nm+'：特效打中的那一刻就是扣血的那一刻'+say(time));ok(!tgt.length,nm+'：單體一個目標，兩隻和全體的有兩個目標'+say(tgt));ok(!stay.length,nm+'：特效會自己收掉'+say(stay));ok(!O.errs.length,nm+'：五十張放完沒有錯誤訊息'+say(O.errs))}
// 謎匣四種結果
{const L=['atk','heal','def','mp'].map(k=>run(A,R.kCard('x_box'),k).x.now);ok(L.join()==='atk,heal,def,mp','謎匣的特效跟著翻到的結果'+say(L))}
// 打到一半怪物倒下、強化過的卡
{const c={...R.kCard('g_gear'),boost:1};cast(A,c);ok(R.cfx.up===true,'答對強化過的卡，特效有強化的樣子');for(let i=0;i<20;i++)R.tick(1/60);R.F.L.forEach(e=>e.hp=1);for(let i=0;i<200;i++)R.tick(1/60);ok(!A.errs.length&&!R.cfx,'特效放到一半怪物倒下也不會出錯'+say(A.errs))}
// 減少動態；傷害、護盾、補血、打中的時間都和沒有特效一樣
{const B=await open('card=all&map=1'),keep={...B.g.CFX.D},res=off=>{const o={};for(const k in keep)delete B.g.CFX.D[k];if(!off)Object.assign(B.g.CFX.D,keep);const r=B.R.F.rand;B.R.F.rand=()=>.9;for(const id of IDS){const F=cast(B,B.R.kCard(id));o[id]=[F.d.at,F.pd];for(let i=0;i<90&&F.ph==='cast';i++)F.update(1/60);o[id].push(F.fhp,F.L.map(e=>e.hp).join(),F.hp,F.shield,F.mp,F.buff)}B.R.F.rand=r;return o},a=res(1),b=res(0),df=IDS.filter(i=>JSON.stringify(a[i])!==JSON.stringify(b[i]));
 ok(!df.length,'五十張的傷害、護盾、補血和打中時間，有沒有特效都一樣'+say(df));
 B.w.document.documentElement.classList.add('calm');B.R.cfx=null;cast(B,B.R.kCard('g_tick'));ok(!B.R.cfx&&!B.errs.length,'開了減少動態就不放特效'+say(B.errs))}
console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0)};

// ===== review =====
// 帶五張卡：舊存檔補到五張、沒選滿自動補、多答只加分。戰後復盤：題目、答案、解說都記得住，答錯的再試一次，單元整理，謝禮只能領一次，存檔有上限。不需要 canvas
SECTIONS['review']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs'),html=fs.readFileSync(FILE,'utf8'),out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const open=async(save,q)=>{const errs=[],dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'+(q||''),beforeParse(w){if(save)for(const k in save)w.localStorage.setItem(k,save[k])}}),w=dom.window;w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const g=w.__g,H=RBT(w);await sleep(200);g.closeDlg();g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;return {w,g,H,S:g.S,R:g.RB,V:g.RV,$:H.$,$$:H.$$,errs}};
const KEYOF=w=>{for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);if(/"deck"|"grade"/.test(w.localStorage.getItem(k)))return k}};
(async()=>{
 const A=await open(),{g,H,S,R,V,$,$$,w}=A,click=H.click,C=g.REVIEW;
 const goTo=async(f,o)=>{if(!g.F||g.F.map!=='gear')g.enterWorld('gear');g.closeDlg();g.clearTimers();g.startTac([f||g.mkFoe(false)],o||{});return H.wait(H.on)};
 const back=()=>{for(let i=0;i<6&&$('#kpick [data-pick]');i++)click($('#kpick [data-pick]'));if($('#nx'))click($('#nx'));g.closeDlg();g.clearTimers()};
 // ---------- 五張卡 ----------
 ok(g.CARD.take===5&&g.CARD.deckMin===5&&g.CARD.start.length===5,'帶 5 張、牌組最少 5 張、起始就有 5 張');
 for(const gr of [3,5,7]){S.grade=gr;g.B=null;g.enterWorld('gear');g.closeDlg();g.clearTimers();ok(R.loadout().length===5&&new Set(R.loadout().map(c=>c.id)).size===5,'新玩家 '+gr+' 年級一開始就帶滿五張不一樣的卡')}
 S.grade=5;g.B=null;g.enterWorld('gear');g.closeDlg();
 await goTo();ok(!$('#b-go').disabled&&/直接開打/.test($('#b-go').textContent)&&/5 張卡自動帶/.test($('#b-go').textContent),'不用答題也能直接開打');
 click($('#b-go'));await H.wait(H.fight);ok($$('.b-hc').length===5&&R.F.cards.every(c=>!c.boost),'直接開打：五顆放招按鈕，都是原本的威力');
 {const k=n=>w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Digit'+n,key:String(n),bubbles:true}));R.F.mp=10;k(5);ok(R.F.queue===4,'電腦的數字鍵 5 可以放第五張');k(5)}
 ok(V.st().b.length===0&&!V.ready(),'一題都沒出過，還沒有東西可以復盤');
 // ---------- 記題目：準備題、短題，跳過的也記 ----------
 R.leave();g.tacFlee();g.closeDlg();g.clearTimers();await goTo();
 click(H.card('k:g_tick'));const q1=g.B.q;H.ans(true);click(H.card('k:g_grid'));const q2=g.B.q;g.judge(q2.t==='c'?(q2.a+1)%q2.ch.length:q2.t==='n'?String(Number(q2.a)+1).replace('-','−'):null);const wrong2=q2.v;click($('#go'));click(H.card('k:t_tea'));click($('#b-skip'));
 const v=()=>V.st();ok(v().q.length===3&&v().q[0].ok&&!v().q[1].ok&&v().q[2].sk,'準備題記了三題：答對、答錯、跳過');
 ok(v().q[1].s.q===q2.q&&(q2.t!=='n'||v().q[1].m.startsWith(String(wrong2)))&&v().q[1].un===q2.uname&&v().q[1].c==='方格盾陣','記得題目、那時候的答案、單元和哪張卡：'+v().q[1].un+'／'+v().q[1].m);
 click($('#b-go'));await H.wait(H.fight);ok(R.F.cards.length===5&&R.F.cards.filter(c=>c.boost).length===1,'選三張，另外兩張自動補');
 R.F.ask('mustQ',8);{const q=R.F.q;R.F.answer((q.a+1)%q.ch.length);const e=v().q[3];ok(e&&e.k==='short'&&!e.ok&&e.m===g.RV.ans({...e.s,a:(q.a+1)%q.ch.length})&&e.s.ex.length>3,'戰鬥中的短題也記，有解說：'+e.s.ex)}
 ok(!V.ready(),'還沒打完，不能復盤');await H.win();ok(v().p===1&&v().w.gear===1&&V.ready()&&!V.full(),'打贏算一場');ok(/再打 2 場/.test($('#rbp').textContent),'結算提醒還差幾場');back();
 // 打輸算半場、中途離開不算場，但題目留著
 await goTo();click(H.card('k:g_tick'));H.ans(true);H.flee();g.closeDlg();g.clearTimers();ok(v().p===1&&v().q.length===5,'逃跑：不算場次，答過的題目還在');
 // ---------- 找人復盤 ----------
 g.leaveField();click($('#hm'));ok($('.dlg')&&/公會接待就在廣場南邊/.test($('.dlg').textContent),'回城時說去哪裡復盤');g.closeDlg();V.mark();ok($('.hud').textContent.includes('復盤'),'城裡左上角提醒有幾題可以復盤');
 {const o=g.FOBJ.town.find(o=>o.act==='quest');g.doAct(o);ok($$('.dlg button').map(b=>b.textContent).join()==='開始復盤,看委託,離開','公會接待：可以復盤，也還能看委託');g.closeDlg();
  S.school='gear';g.masterTalk('gear');ok($$('.dlg button').some(b=>/復盤/.test(b.textContent)),'自己的師父也能復盤');g.closeDlg();S.school=''}
 const mast=JSON.stringify(S.mast),lvx=[S.exp,S.lv,S.gem,S.dust];V.start();ok(/差一點/.test($('.rvs').textContent)&&$$('.plist .p').length>=2&&/謝禮/.test($('#view').textContent),'第一頁：打過哪幾場、從答錯的開始、先看得到謝禮');
 ok(/三選一/.test($('#view').textContent)&&/打滿 3 場/.test($('#view').textContent),'沒滿三場會說清楚差什麼');
 click($('#rvgo'));ok(g.B.q&&$('#panel .q').innerHTML.includes(q2.q.slice(0,12).replace(/<.*/,''))&&/你的答案是|來不及/.test($('.rvs').textContent)&&!$('.timer'),'先出答錯的那一題，旁邊寫著那時候的答案，不限時');
 H.judge(true);ok(/想通了/.test($('.fb').textContent)&&!/暴擊|精熟度/.test($('.fb').textContent),'答對：'+$('.fb').textContent.slice(0,30));
 // 中途離開，再回來接著看
 click($('#go'));ok(v().q[1].r===1,'補回來的題目記著');click($('#quit'));g.closeDlg();ok($('#fv')&&V.ready(),'中途可以離開');V.start();ok(g.B.q&&/第 1 題，一共 1 題/.test($('.rvs').textContent),'再回來直接接下一題');
 click($('#rvk'));ok(/一起看解說/.test($('.fb').textContent)&&/正確答案/.test($('.fb').textContent),'想不起來可以直接看解說');click($('#go'));
 ok(JSON.stringify(S.mast)===mast,'復盤不影響精熟度，答錯不會歸零');ok([S.exp,S.lv,S.gem,S.dust].join()===lvx.join(),'還沒收下謝禮，什麼都還沒給，也沒有扣');
 {const t=$$('.rvc').map(e=>e.textContent);ok(t.includes('很穩')&&t.includes('再練一下')&&/復盤補回 1 題/.test($('#view').textContent),'單元整理：'+t.join('、'));ok($$('.rvi').length===5&&$$('.rvi').every(e=>/正確答案/.test(e.textContent)),'這趟每一題都看得到答案')}
 const r=V.calc();ok(r.pick===0&&r.gear===0&&r.xp===Math.round(20+C.give.fix),'一場的謝禮：'+V.list(r).join('、'));const m0=S.mat.gear||0;click($('#rvget'));
 ok(S.gem>=lvx[2]+r.gem&&S.dust>=lvx[3]+r.dust&&S.mat.gear===m0+1&&(S.lv>lvx[1]||S.exp===lvx[0]+r.xp),'謝禮真的拿到');
 {const s=[S.gem,S.dust,S.exp,S.rvN].join();V.claim();V.start();ok([S.gem,S.dust,S.exp,S.rvN].join()===s&&!V.ready()&&!v().q.length,'同一批只能領一次')}
 click($('#rvend'));g.closeDlg();ok(!!$('#fv'),'回到地圖');{g.doAct(g.FOBJ.town.find(o=>o.act==='quest'));ok(!/開始復盤/.test($('.dlg').textContent)&&/也可以找我復盤/.test($('.dlg').textContent),'沒有題目時，公會接待會說打完再來');g.closeDlg()}
 // ---------- 三場、六場的謝禮；打輸算半場 ----------
 const feed=(n,win=true,bad=0)=>{for(let i=0;i<n;i++){V.open('螺絲蟲','gear');const L=['一瓶水 0.5 公升，4 瓶是幾公升？','2 公升','4 公升'];const q={q:L[0],ch:L.slice(1),a:0,ex:'x',ru:'m5dec',rn:'小數乘法'};V.short(q,!bad,bad?1:0);V.end(win)}};
 feed(1,false);ok(v().p===.5,'打輸算半場');feed(2);ok(!V.full(),'兩場半還沒滿');feed(1);ok(V.full()&&V.calc().pick===1&&V.calc().gear===1,'滿三場：三選一、裝備一件');
 {const n=(S.eqs||[]).length,p=S.cpick||0;V.start();click($('#rvgo'));click($('#rvget'));const L=(S.eqs||[]).slice(n);ok(L.length===1&&L[0].q>=1&&$('#kpick')&&S.cpick>=p+1,'真的拿到三選一和一件良好以上的裝備（品質 '+L.map(x=>x.q)+'）');ok($$('.rvg .drop').length>=5,'謝禮一樣一樣列出來')}
 feed(9);ok(v().p===6&&V.calc().gear===2,'最多算六場，裝備兩件');
 // ---------- 存檔上限 ----------
 {V.open('x','gear');for(let i=0;i<80;i++)V.add({t:'c',q:'題目'+i,ch:['a','b'],a:0,v:i%4?0:1,uname:'u'},{k:'card',ok:i%4!==0});ok(v().q.length<=C.keep&&v().q.filter(e=>!e.ok).length>=10,'最多存 '+C.keep+' 題，先丟舊的、答對的（剩 '+v().q.length+' 題，答錯 '+v().q.filter(e=>!e.ok).length+'）');
  for(let i=0;i<30;i++)V.add({t:'c',q:'很'.repeat(4000),ch:['a','b'],a:0,v:0,uname:'u'},{k:'card',ok:1});ok(JSON.stringify(S.rv).length<C.size+6000,'字很多的題目也有上限（'+Math.round(JSON.stringify(S.rv).length/1000)+' 千字）');ok(v().b.length<=C.bats,'場次紀錄也有上限');
  V.start();ok(V.all<=C.again,'一次最多再試 '+C.again+' 題');V.quit();g.closeDlg()}
 // ---------- 每一種題型都存得起來、還原得回來 ----------
 {const L=[];for(const k in g.UNITS)for(const u of g.UNITS[k])for(let i=0;i<4;i++){const q=u.gen();q.uid=u.id;q.uname=u.name;L.push(q)}for(const k in g.OPQ.sk)for(const gr of [3,5,7])for(let i=0;i<3;i++){try{const o=g.opQ(g.OPQ.sk[k],gr);o.q.uid=o.U.id;o.q.uname=o.U.name;L.push(o.q)}catch(e){}}
  const bad=new Set(),kinds=new Set();w.document.querySelector('#app').innerHTML='';for(const q of L){kinds.add(q.t);S.rv=null;V.open('x','gear');q.pick=[];if(g.QT[q.t]){if(g.QT[q.t].solve)g.QT[q.t].solve(q);else if(q.t==='gap')q.pick=q.a.slice();else q.pick=q.a.map(x=>({x}));q.v=q.pick}else q.v=q.t==='c'||q.t==='l'?q.a:q.t==='n'?String(q.a):q.t==='o'?q.a:q.a.split('');
   const want=V.ans(q);V.add(q,{k:'card',ok:0});const e=JSON.parse(JSON.stringify(v().q[0])),s=V.unpack(e.s);if(V.ans(s)!==want)bad.add(q.t+' 答案');const same=q.t==='glyph'?want.startsWith(e.m):q.t==='n'||q.t==='gauge'||q.t==='axis'||q.t==='grid'?!!e.m&&!/不一樣/.test(e.m):e.m===want;if(!same)bad.add(q.t+' '+e.m+' ≠ '+want);
   g.B={mode:'rv',kind:'rv',stats:{},seen:new Set(),total:0,correct:0,hints:0,wid:'gear',g:5};w.document.querySelector('#app').innerHTML='<div id="panel"></div>';s.uid=q.uid;s.uname=q.uname;V.e=e;try{g.B.q=s;g.B.ctx={rv:1,cname:'復盤'};s.hint=0;s.inp='';s.pick=[];g.renderQ();H.judge(true);if(!$('.fb.ok'))bad.add(q.t+' 還原後答對卻不算對')}catch(x){bad.add(q.t+' '+x.message)}}
  ok(kinds.size>=18&&!bad.size,kinds.size+' 種題型都存得起來、再出一次也判得對 '+[...bad].slice(0,4).join('；'));S.rv=null;g.B=null}
 // 短題的解說：每一題都有，算式算出來就是答案
 {const bad=[];let n=0;for(const k of ['m3','m5','m7','e3','e5','e7']){const L=R.SHORT[k];if(L.length!==g.SHORTX[k].length)bad.push(k+' 題數');for(let i=0;i<L.length;i++)for(let j=0;j<12;j++){const t=typeof L[i]==='function'?L[i]():L[i],x=V.sx(k,i,t[0],t[1],t);n++;if(!x.ex||/undefined|NaN/.test(x.ex)||x.ru&&!g.uById(x.ru))bad.push(k+i+x.ex);if(k[0]==='m'){const f=x.ex.replace(/^.*[，、](?=[^，、]*=)/,'').split(' = ');const val=s=>{try{return Math.round(eval(s.replace(/（/g,'(').replace(/）/g,')').replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/[^-0-9.+*/() ]/g,''))*100)/100}catch(e){return NaN}};const a=val(String(t[1]).replace(/[°C元顆枝天公分個點升盒斤鐘里度杯平方 ]/g,'')),b=val(f[0].replace('也就是 ',''));if(!(k==='m5'&&i===4?Math.floor(b)===a&&+x.ex.match(/= (\d+)/)[1]===a:b===a))bad.push(k+i+' '+x.ex)}}}ok(n>500&&!bad.length,'短題的解說 '+n+' 次都算得對 '+bad.slice(0,3).join('；'))}
 // ---------- 答對比例：多答只加分 ----------
 {const t=(c,o,k)=>{R.T.qs=[...c.map(x=>({k:'card',ok:!!x})),...o.map(x=>({k:'short',ok:!!x}))];R.T.kitq=k==null?undefined:k;return R.qr()};await goTo();
  ok(t([1,1,1],[1])===1&&t([1,1,1,0,0],[1])===1&&t([1,1,1,1,1],[1])===1,'答五題錯兩題，不會比只答三題全對差');ok(t([1,0],[])===.5&&t([],[1])===1&&Math.abs(t([],[1,1],3)-1)<1e-9&&t([],[1],0)===.25,'少答照舊，地圖上用強化的張數算');R.leave();g.tacFlee();g.closeDlg();g.clearTimers()}
 // ---------- 舊存檔 ----------
 {const k=KEYOF(w),old=JSON.parse(w.localStorage.getItem(k));delete old.c5;delete old.rv;old.cards={g_tick:{lv:3},g_grid:{lv:1},t_echo:{lv:1},t_tea:{lv:1}};old.deck=['g_tick','g_grid','t_echo','t_tea'];old.rb={where:'map',load:['g_tick'].map(x=>'k:'+x),use:{wid:'gear',left:2,ids:[{id:'k:g_tick',up:true},{id:'k:g_grid',up:false},{id:'k:t_tea',up:false}]}};
  const O=await open({[k]:JSON.stringify(old)});O.g.cardS();ok(O.S.deck.length===5&&O.S.cards.g_orbit&&O.g.cardLv('g_tick')===3,'舊存檔四張卡：自動補上第五張，等級不變');O.S.grade=5;O.g.enterWorld('gear');const L=O.R.loadout();ok(L.length===5&&L.filter(c=>c.boost).length===1&&L[0].id==='k:g_tick','舊存檔還沒用完的三張強化照用，再補兩張');ok(!O.V.ready()&&!O.errs.length,'沒有復盤紀錄的舊存檔打得開 '+O.errs.slice(0,2));O.w.close()}
 // ---------- 驗證用的網址 ----------
 for(const k of [1,2,3,4]){const O=await open(null,'?world=gear&grade=5&rv='+k);ok(!O.errs.length&&(k===1?O.V.ready()&&!!O.$('#fv'):!!O.$('.rvs')),'網址加 &rv='+k+' 看得到 '+O.errs.slice(0,2));O.w.close()}
 ok(!A.errs.length,'沒有執行錯誤 '+A.errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== fan =====
// 扇形手牌：選到的抽出一截、說明浮在畫面上、再點一下才真的抽出來；牌多可以滑；戰鬥中按下的那張抬起來
SECTIONS['fan']=async function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const errs=[];let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL '+m)}else if(process.env.SHOW)console.log('ok '+m)};
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'}),w=dom.window;w.addEventListener('error',e=>errs.push(e.message));w.scrollTo=()=>{};
const g=w.__g,H=RBT(w),{$,$$}=H,R=g.RB,S=g.S;g.PTL.on=0;g.DRIVE.chest.on=false;S.grade=5;S.lv=8;g.enterWorld('gear');g.closeDlg();
const raw=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true})),foc=()=>$('.b-cd.foc'),say=()=>$('.b-hand .b-say').textContent,ang=b=>parseFloat(b.style.getPropertyValue('--a')),mob=()=>{let f;do f=g.mkFoe();while(f.lv>S.lv);return f};
g.startTac([mob()],{});await H.wait(H.on);
ok($('.b-info')&&$('.b-hand .b-fan')&&$('.b-hand #b-go')&&$('.b-info #b-flee'),'怪物資料在上面，手牌和開打在下面');
ok($$('.b-cd.foc').length===1&&foc()===$$('.b-cd')[2],'打開時中間那張先抽出一截');
{const a=$$('.b-cd').map(ang);ok(a.every((x,i)=>!i||x>a[i-1])&&a[0]<0&&a[a.length-1]>0,'由左到右一張比一張斜 '+a.join())}
{const b=foc(),nm=b.querySelector('b').textContent;ok(say().includes(nm)&&say().includes(b.querySelector('em').textContent)&&/答對：/.test(say())&&/靈力 \d/.test(say())&&/再點一下抽出來/.test(say()),'浮出來的說明有名字、效果、答對會變多少：'+say())}
const c0=$$('.b-cd')[0],id0=c0.dataset.c;raw(c0);ok(!g.B.q&&!R.picks.length&&foc()===c0&&say().includes(c0.querySelector('b').textContent),'點別張只是選到它，說明跟著換，還不會出題');
raw(c0);ok(!!g.B.q&&!!$('#rbsheet #panel'),'再點一下才抽出來答題');H.judge(true);raw($('#go'));ok(R.picks[0]===id0&&H.card(id0).classList.contains('up')&&foc()&&foc().dataset.c!==id0&&foc().getAttribute('aria-pressed')==='false','答完自動換到下一張還沒選的');
raw(H.card(id0));ok(/已經帶著，再點一下放回去/.test(say())&&/已經強化/.test(say())&&R.picks.length===1,'看帶著的那張');raw(H.card(id0));ok(R.picks.length===0&&foc().dataset.c===id0,'再點一下放回去，還停在那張');raw(H.card(id0));ok(R.picks.length===1&&!g.B.q,'答過的再抽不用重答');
{const k=x=>$('.b-fan').dispatchEvent(new w.KeyboardEvent('keydown',{key:x,bubbles:true}));for(let i=0;i<6;i++)k('ArrowLeft');ok($$('.b-cd').indexOf(foc())===0,'方向鍵可以往左換');k('ArrowRight');ok($$('.b-cd').indexOf(foc())===1,'方向鍵可以往右換')}
ok(await H.begin(),'帶進場');ok($$('.b-hc').length===5&&$$('.b-hc').map(b=>+b.style.getPropertyValue('--f')).join()==='-2,-1,0,1,2','五顆放招排成淺淺的扇形');
{const F=R.F;while(!F.free)H.tick(1);F.beats=[];F.queue=null;F.mp=10;$$('.b-hc')[1].dispatchEvent(new w.Event('pointerdown',{bubbles:true,cancelable:true}));const e=$('#rbsay');ok(e&&e.textContent.includes(F.cards[1].n)&&e.querySelector('em').textContent.length>2,'按下去，招式名稱和效果浮在畫面上：'+(e&&e.textContent));ok(F.st.cards>0||$$('.b-hc')[1].classList.contains('q'),'按下的那張抬起來或已經放出去')}
await H.win();ok(!!$('#nx')&&!$('.b-fan'),'打完的結算不受影響');raw($('#nx'));g.closeDlg();
// 牌多
for(const c of g.CARDDEF){if(S.deck.length>=8)break;S.cards[c.id]=S.cards[c.id]||{lv:1};if(!S.deck.includes(c.id))S.deck.push(c.id)}
g.startTac([mob()],{});await H.wait(H.on);{const L=$$('.b-cd');ok(L.length===8&&$('.b-fan').classList.contains('more')&&$('.b-fan').classList.contains('mr'),'八張放不下，右邊有箭頭 '+L.length);raw(L[3]);const a=ang(L[7]);raw(L[4]);raw(L[5]);ok(ang(L[7])<a&&$('.b-fan').classList.contains('ml'),'往右選，整副牌跟著移過來')}H.flee();g.closeDlg();
// 點空白處：打怪前只把抽出的那張放回去；整備招式就收起，強化好的留著；滑動和答題中不算
{const tap=async(e,dx=0)=>{await H.sleep(330);e.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true,cancelable:true,clientX:100,clientY:100}));e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,clientX:100+dx,clientY:100}))},kit=async()=>{await H.sleep(20);g.clearTimers();R.kit();return !!$('.b-fan')};
 g.startTac([mob()],{});await H.wait(H.on);ok(!!foc(),'打怪前：有一張抽出來');await tap($('.b-hand .b-h'));ok(H.on()&&R.scr==='prep'&&!foc()&&!R.picks.length&&/點一張卡/.test(say()),'打怪前點空白：只把抽出的那張放回去，沒有逃跑也沒有開打');await tap($('#rbs'));ok(H.on()&&R.scr==='prep','再點畫面上方也不會離開');raw($$('.b-cd')[1]);ok(foc()===$$('.b-cd')[1],'放回去之後還能再選');H.flee();g.closeDlg();
 const FB=g.FB;FB.off=0;R.opt().where='map';R.opt().use=null;g.enterWorld('gear');g.closeDlg();const P=()=>[g.F.x,g.F.y].join(),at=P();
 ok(await kit(),'打開整備招式');await tap($('.b-hand .b-h'),60);ok(!!$('#rb'),'滑動不算點空白');raw(foc());await tap($('#rbsheet'));await tap($('#rbsheet #panel'));ok(!!$('#rb')&&!!g.B.q,'答題中點空白不會關掉');H.judge(true);raw($('#go'));ok(R.picks.length===1&&!!$('#rb'),'答完回到手牌');const a=R.picks[0];
 await tap($('#rb'));let u=R.opt().use;ok(!$('#rb')&&!g.F.busy&&u&&u.left===3&&u.ids.length===5&&u.ids.filter(x=>x.up).map(x=>x.id).join()===a,'點空白一次就收起，強化好的留著');ok(P()===at,'收起的那一下主角沒有走動');
 // 用過一場再強化別張：新的 3 場，舊的照剩下的場數
 u.left=2;ok(await kit(),'再打開');const c=$$('.b-cd').find(b=>b.dataset.c!==a),b=c.dataset.c;if(foc()!==c)raw(c);raw(c);H.judge(true);raw($('#go'));raw($('#b-flee'));u=R.opt().use;ok(!$('#rb')&&u.left===3&&u.ids.filter(x=>x.up).length===2&&u.ids.find(x=>x.id===a).n===2&&!u.ids.find(x=>x.id===b).n,'收起按鈕也一樣：舊的還剩 2 場，新的 3 場');
 ok(await kit(),'第三次打開');const s0=JSON.stringify(R.opt().use);await tap($('.b-info'));ok(!$('#rb')&&JSON.stringify(R.opt().use)===s0,'沒有答題就收起：原本帶的不變');
 for(let i=0;i<2;i++){g.clearTimers();g.F.calm=0;g.startTac([mob()],{});await H.wait(()=>R.F);if(!i)ok(R.F.cards.filter(c=>c.boost).length===2,'兩張都強化著上場');R.F.L.forEach(e=>{e.hp=0});R.F.finish('win');for(let k=0;k<200&&R.F&&R.F.over!=='done';k++)R.tick(.05);await H.wait(()=>$('#nx')||!$('#rb'));if($('#nx')){raw($('#nx'));g.closeDlg()}}
 u=R.opt().use;ok(u&&u.left===1&&u.ids.filter(x=>x.up).map(x=>x.id).join()===b,'打完兩場：舊的用完了，新的還剩 1 場');g.clearTimers();FB.off=1;R.opt().where='scene';R.opt().use=null;g.enterWorld('gear');g.closeDlg()}
// 融合怪：先挑弱點才有手牌
{const nb=g.SWP.gear.nb.find(z=>g.FUSE.mon[g.fuseKey('gear',z)]&&!g.swLocked(z));g.startTac([g.mkFuse('gear',nb,{x:17,y:20})],{});await H.wait(H.on);ok($('.b-hand').classList.contains('pre')&&$('#b-go').disabled,'先挑弱點，手牌先收著');raw($('[data-fx="0"]'));ok(!$('.b-hand').classList.contains('pre')&&/靈力 \d/.test(say()),'挑好弱點，手牌拿出來')}
ok(!errs.length,'沒有錯誤 '+errs.slice(0,2));console.log(fails?fails+' FAILED / '+n:'all '+n+' passed');process.exit(fails?1:0)};

// ===== herogear =====（hg）主角身上看得到穿的裝備：圖和位置表對得上、換上脫下馬上變、武器不會超出畫布、跑步拿劍不會跳、立繪和隊友。需要 canvas 套件
SECTIONS['herogear']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/?world=gear&grade=5'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const d=w.document,$=s=>d.querySelector(s);
let bad=0,n0=0;const ok=(c,m)=>{n0++;console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const use=[];{const P=w.HTMLCanvasElement.prototype,G=P.getContext;P.getContext=function(...q){const c=G.apply(this,q);if(c&&!c._sp){c._sp=1;const o=c.drawImage;c.drawImage=function(im,...a){if(w.__g&&im===w.__g.HG.im)use.push(w.__g.HG.R.findIndex(r=>r[0]===a[0]&&r[1]===a[1]&&r[2]===a[2]));return o.call(c,im,...a)}}return c}}
 await sleep(300);const g=w.__g,S=g.S,HG=g.HG,H=DIR+'assets/hero/';g.closeDlg();const L=['A','B','C'],J=await hkOn(w,L.flatMap(a=>[1,2,3,4].map(b=>a+b)));
 // 一、圖和位置表
 ok(HG.R.length===414&&RCIN(HG.R,WSZ(H+'gear.webp')),'裝備貼圖 414 塊都切得到（12 套護甲 16 個方向兩層、15 把武器、15 個墜飾）');
 ok(g.GEAR.ws.every(x=>HG.S.includes(x))&&HG.S.length===12,'十一界加基本裝備都有');
 ok(!fs.existsSync(H+'portrait.webp')&&!/portrait\.webp/.test(fs.readFileSync(FILE,'utf8')),'舊的立繪拿掉了，改成現畫');
 {const wrong=[];for(const k of L){const j=JSON.parse(fs.readFileSync(H+k+'.json','utf8')),h=j.hg;if(h.m.length!==384||h.r.length!==640||h.b.length!==424)wrong.push(k+' 張數');for(const t of 'mrb')h[t].forEach((p,i)=>{if(p.length!==17||!(p[0]>=0&&p[0]<16)||p.slice(1,11).some(v=>!Number.isFinite(v)))wrong.push(k+t+i)})}ok(!wrong.length,'三位的每一格都有裝備的位置 '+wrong.slice(0,4))}
 // 二、畫的是身上那一件；換上、脫下下一格就變
 const look=()=>{use.length=0;g.hkHero(1/60);return [...new Set(use)]},has=(l,s,k,lo)=>{const i=HG.S.indexOf(s);return k==='w'?l.includes(384+(s?i:12+lo)):k==='c'?l.includes(399+(s?i:12+lo)):l.some(v=>v>=0&&v<384&&Math.floor(v/32)===i)};
 S.hand='L';g.show('map');g.closeDlg();g.F.mons=[];g.F.calm=1e18;
 for(const [n,k] of L.entries()){S.look=k;const miss=[];for(const s of HG.S){S.eq={w:{id:'1',s:'w',w:s,lv:1,q:0},a:{id:'2',s:'a',w:s,lv:1,q:0},c:{id:'3',s:'c',w:s,lv:1,q:0}};const l=look();for(const p of 'wac')if(!has(l,s,p))miss.push(s+p)}
  S.eqs=[];for(const p of 'wac')g.gearTake(p);const l=look();ok(!miss.length&&has(l,'','w',n)&&!l.some(v=>v>=0&&v<384),k+'：十二套換上馬上看得到，全部脫下就是原本的武器和衣服 '+miss)}
 S.look='A';S.eqs=[{id:'q1',s:'w',w:'tide',lv:3,q:1}];S.eq={};g.gearWear('q1');ok(has(look(),'tide','w'),'按「換上」之後下一格就拿著新的');
 // 三、劍尖不會被切到：貼圖在格子裡是完整的；三位 × 十二套和原本的武器 × 每一格，地圖的畫布、殘影的暫存圖、立繪的框都裝得下
 {const src=JSON.parse(JSON.stringify(HG.R.slice(384,399)));ok(src.every(r=>r[2]>8&&r[3]>100),'十五把武器的貼圖都有整把');
  const cut=[],R=136;let n=0,near=[1e9,1e9,1e9,1e9];const fits=(b,l,tag)=>{n++;const m=[b[0]-l[0],b[1]-l[1],l[2]-b[2],l[3]-b[3]];if(m.some(v=>v<1))cut.push(tag);return m};
  for(const k of L){for(const gr of [1,2,3,4]){const j=J(k+gr);for(const c in j.clips)j.clips[c].r.forEach((row,y)=>row.forEach((r,f)=>{for(let i=0;i<15;i++){const m=fits(g.hgWb(r,{w:i}).map(v=>v*j.k),[-R*1.45,-R*2.3*.82,R*1.45,R*2.3*.18],k+gr+c+y+'-'+f+'-'+i);near=near.map((v,q)=>Math.min(v,m[q]))}}))}
   const j=J(k+'2');for(const r of [...new Set([...Object.values(j.clips).flatMap(c=>c.r.flat()),...j.rc])])for(let i=0;i<15;i++){const a=g.hgPad(r,{w:i});fits(g.hgWb(r,{w:i}),[-a[0],-a[1],a[2],a[3]],k+'殘影'+i);if(a[0]<r[4]||a[1]<r[5]||a[2]<r[2]-r[4]||a[3]<r[3]-r[5])cut.push(k+'人'+i)}
   for(const [W,H2] of [[110,270],[150,270],[230,270],[230,390]])for(let i=0;i<15;i++){const t=g.hgDollAt(W,H2,j.battle.doll_R[0],{w:i}),b=g.hgWb(t.r,{w:i});fits([b[0]*t.s+t.x,b[1]*t.s+t.y,b[2]*t.s+t.x,b[3]*t.s+t.y],[0,0,W,H2],k+'立繪'+W+'-'+i)}}
  ok(!cut.length,'武器離邊框都有空（看了 '+n+' 個，地圖最近的離邊 '+near.map(Math.round)+'）'+cut.slice(0,4));
  const h=L.map(k=>{return Math.min(...[...Array(15).keys()].map(w=>g.hgDollAt(150,270,J(k+'2').battle.doll_R[0],{w}).s))});ok(h.every(v=>v>.72&&v<=.81),'裝備頁三位差不多大，十二套裡最小的佔框高 '+h.map(v=>Math.round(v*100)+'%'))}
 // 四、武器一直在右手（01-02c）：往左時手在遠的那邊、武器畫在身體後面，其他方向照右手的前後；跑一圈每格接得上；起步、停步接得到站姿
 {const ang=(a,b)=>Math.abs((b-a+540)%360-180),bad1=[];let big=0,join=0;const near=new Set([15,0,1,2,3,4,5,6]);for(const k of L){const j=J(k+'2'),C=j.clips;for(let y=0;y<16;y++){const R=C.run.r[y];R.forEach((r,i)=>{const q=R[(i+1)%16];big=Math.max(big,ang(r.p[2],q.p[2]));if(r.p[1]!==+near.has(y))bad1.push(k+y+'跑步前後')});
    const gx=R.reduce((a,r)=>a+r.p[9],0)/16,cx=R.reduce((a,r)=>a+(r.p[5]+r.p[7])/2,0)/16,wx=C.walk.r[y].reduce((a,r)=>a+r.p[9],0)/16,wc=C.walk.r[y].reduce((a,r)=>a+(r.p[5]+r.p[7])/2,0)/16;
    if([15,0,1].includes(y)&&!(gx<cx-8&&wx<wc-8)||[7,8,9].includes(y)&&!(gx>cx+8&&wx>wc+8))bad1.push(k+y+'不在右手');
    if([2,3,4,5,6].includes(y)&&R.some(r=>Math.cos(r.p[2]*Math.PI/180)<0)||[10,11,12,13,14].includes(y)&&R.some(r=>Math.cos(r.p[2]*Math.PI/180)>0))bad1.push(k+y+'尖端朝後');
    for(let q=0;q<4;q++){const e=C['run_stop'+q].r[y].at(-1).p,z=C.idle.r[y][0].p;join=Math.max(join,ang(e[2],z[2]),Math.hypot(e[9]-z[9],e[10]-z[10]))}}}
  ok(big<16&&!bad1.length,'武器一直在右手：正面在畫面左邊、背面在右邊，往左往右都朝前；跑步每格最多轉 '+Math.round(big)+' 度 '+bad1.slice(0,6));ok(join<40,'停下來最後一格接得到站姿（差 '+Math.round(join)+'）')}
 // 五、戰鬥：殘影先疊好再淡、招式的光從武器尖端出去、隊友拿自己的
 {const c=d.createElement('canvas').getContext('2d'),j=J('A2'),im=g.HKD.A2.im.b;use.length=0;c.globalAlpha=.3;for(const r of j.battle.melee_R)g.hgPut(c,im,r,g.hgMine());ok(HG.C.length<=4&&use.length>0,'殘影只留 4 張暫存');
  const t=j.battle.melee_R.map(r=>g.hgTip(r,j.bk));ok(t.every(p=>p.every(Number.isFinite))&&Math.max(...t.map(p=>p[0]))>40,'出手時尖端在前面');const o=g.hgOn('B');ok(o.w===13&&o.a===-1&&o.c===13,'隊友沒有裝備，用自己原本的武器和墜飾')}
 // 六、裝備頁的立繪、選單的小圖
 S.eq={w:{id:'1',s:'w',w:'sun',lv:1,q:0},a:{id:'2',s:'a',w:'rune',lv:1,q:0}};use.length=0;g.show('gear');ok(!!$('.gxh canvas.gxc')&&has(use,'sun','w')&&has(use,'rune','a')&&use.includes(399+12),'裝備頁的立繪穿著同一套');
 use.length=0;S.eqs=[{id:'z',s:'a',w:'law',lv:9,q:3}];g.gearView();$('[data-wear="z"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));ok(has(use,'law','a'),'在裝備頁按「換上」，立繪馬上變');
 {const a=g.hgStill('f');delete S.eq.w;const b=g.hgStill('f');ok(/^data:image/.test(a)&&/^data:image/.test(b)&&a!==b,'選單的小圖也跟著換')}
 {const h=fs.readFileSync(FILE,'utf8');ok(/\.gxh canvas\{[^}]*top:30px/.test(h)&&/\.gxh b\{[^}]*height:30px/.test(h),'稱號在立繪上面自己一行，武器碰不到字')}
 S.hand='R';g.show('map');g.closeDlg();ok(look().length>1,'慣用手改左手（左右翻）也畫得出來');
 ok(!errs.length,'沒有錯誤 '+errs.slice(0,2));console.log(bad?bad+' FAILED / '+n0:'all '+n0+' passed');process.exit(bad?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};

/* 主角戰鬥動作（MO）：三個方向的圖、揮到定位就停住、連點接招、跑步停下接戰鬥、隊友 */
SECTIONS['battlemo']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/?world=gear&grade=5'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const H=RBT(w),g=w.__g,R=g.RB,M=R.MO,D=DIR+'assets/hero/';let bad=0,n0=0;const ok=(c,m)=>{n0++;console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};
(async()=>{
 await H.sleep(300);g.closeDlg();const L=['A','B','C'],J=await hkOn(w,L.flatMap(a=>[1,2,3,4].map(b=>a+b)));g.DRIVE.chest.on=false;g.FX.step=g.FX.enc=0;g.MON.elite.wild=g.MON.elite.party=0;g.FB.off=0;
 // 一、圖：三位的分段一樣，三個方向每一格都切得到、腳底都在原點附近，武器不會超出暫存圖
 {const j=L.map(k=>JSON.parse(fs.readFileSync(D+k+'.json','utf8'))),c0=JSON.stringify(j[0].bt.c),w0=[];ok(j.every(q=>JSON.stringify(q.bt.c)===c0&&q.bt.ms.length===141&&q.bt.n===141)&&Object.values(j[0].bt.c).reduce((a,[s,n])=>s===a?a+n:-1e9,0)===141,'三位的分段一樣：'+Object.keys(j[0].bt.c).length+' 段、141 格，接得起來沒有漏');
  ok(j.every((q,i)=>q.rc.length===424&&RCIN(q.rc,WSZ(D+L[i]+'_b.webp'))),'側前、怪物在下、怪物在上三個方向的每一格都切得到');ok(j.every((q,i)=>q.rl.length===423&&q.hg.l.length===423&&q.bt.sl.length===423&&RCIN(q.rl,WSZ(D+L[i]+'_l.webp'))),'面向左那一組也是三個方向 423 格，每一格都切得到');const c=j[0].bt.c;
  for(const [i,q] of j.entries())for(let v=0;v<3;v++)for(const k in c){if(k==='down')continue;for(let f=0;f<c[k][1];f++){for(const S of ['rc','rl']){const r=q[S][v*141+c[k][0]+f],low=r[3]-r[5];if(low<(k==='a_swing'?-18:-14)||low>62)w0.push(L[i]+S+v+k+f+':'+Math.round(low))}}}ok(!w0.length,'站著的每一格，腳都踩在同一條線上 '+w0.slice(0,5));
  const ms=(k)=>{const [s,n]=c[k];return j[0].bt.ms.slice(s,s+n).reduce((a,b)=>a+b,0)};ok([ms('swing'),ms('s_swing'),ms('a_swing')].every(v=>v<=55),'按下去到打中不超過 55 毫秒（近 '+ms('swing')+'、遠 '+ms('s_swing')+'、全體 '+ms('a_swing')+'）')}
 // 二、揮到定位以後，手腕和武器都不動（使用者：揮到定位武器不會再慣性移動了）；換裝一樣
 {const far=[];for(const k of L){const j=J(k+'2'),b=j.bt;for(let v=0;v<3;v++)for(const [h,f] of [['contact','follow'],['s_hit','s_follow'],['a_hit','a_follow']]){for(const S of ['rc','rl']){const a=j[S][v*141+b.c[h][0]];for(let i=0;i<b.c[f][1];i++){const q=j[S][v*141+b.c[f][0]+i],p=g.hgTip(a,1),o=g.hgTip(q,1),z=Math.hypot(p[0]-o[0],p[1]-o[1]);if(z>1.5)far.push(k+S+v+f+i+' '+z.toFixed(1))}}}}ok(!far.length,'打中到收勢前，武器尖端停在原地 '+far.slice(0,4))}
 // 三、真的打一場，一步 1/60 秒
 const by=(m,d=2)=>{const [x,y]=g.MW.xy(m);for(let r=d;r>=1;r-=.25)for(let k=0;k<16;k++){const a=k*Math.PI/8,u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;let good=1;for(let i=0;i<9;i++)if(g.FB.hit(u+(x-u)*i/10,v+(y-v)*i/10,.3))good=0;if(good){g.F.x=u;g.F.y=v;return true}}return false};
 const wild=()=>g.F.mons.filter(m=>!m.fx&&!m.elite),start=async()=>{const m=wild().find(m=>by(m));g.F.mons=[m];g.FB.start(m);await H.wait(()=>R.F);const f=R.F;f.o.assist='auto';f.o.pat='steady';f.fhp=f.fmax=99999;f.hp=f.max=9999;return f};
 w.requestAnimationFrame=()=>0;g.S.look='B';g.S.grade=5;g.enterWorld('gear');g.closeDlg();g.clearTimers();g.F.calm=0;
 let f=await start();const h=R.hero,log=[],tk=(n=1)=>{for(let i=0;i<n;i++){R.tick(1/60);log.push([M.cur(h),M.g(h).v,R.F&&R.F.ph])}},till=(q,n=3000)=>{while(!q()&&n-->0)tk();return n>0};
 till(()=>f.ph==='combo');ok(log[0][0]==='draw'&&log.some(l=>l[0]==='idle'),'開打先拔武器，再接站姿');
 {const t=[];let on=f.o.on;log.length=0;const A=[];f.o.on=(k,d)=>{on(k,d);if(k==='strike')t.push(log.length)};till(()=>t.length>=3);tk(30);f.o.on=on;const gap=t.map(i=>{let n=0;while(i+n<log.length&&!/contact|_hit/.test(log[i+n][0]))n++;return n/60});ok(gap.every(v=>v<=.07),'三下都在按下去 '+Math.max(...gap).toFixed(3)+' 秒內打到定位，扣血時間沒有改');
  const s=log.map(l=>l[0]).filter((k,i,a)=>k!==a[i-1]).join('>');ok(/contact>follow>x_ms>s_swing>s_hit>s_follow>x_sa>a_swing/.test(s),'連著打：停在打中的姿勢，直接接下一招 '+s.slice(0,150));till(()=>f.ph!=='combo'&&M.cur(h)==='idle');ok(M.cur(h)==='idle','打完收回站姿')}
 // 三之二、打中的那一刻畫面不停（使用者 2027-01-02：節奏的打擊點，遊戲會頓一下）
 {const on=f.o.on,S0=new Set(),low=[],kn=[];let n=0,hit=0,ft0=R.fx.ft,wd0=w.document.querySelector('#wd');f.o.on=(k,d)=>{on(k,d);if(k==='hitFoe'&&/^(ok|perf|fin|miss)$/.test(d.k)||k==='hurt'||k==='dodge'){hit++;S0.add(k+(d.k||''));kn.push(R.foe.ka||h.ka||0)}};
  f.o.assist='off';let i=0,nb=0;const seen=new Map();while((hit<14||S0.size<4)&&i++<6000){const b=(f.ph==='combo'||f.ph==='foeAtk')&&f.next();if(b){if(!seen.has(b))seen.set(b,nb++%4);const q=seen.get(b),t=b.T+[0,.12,0,9][q]*(q===1?f.okOf(b)/.15:1);if(f.t>=t-.008)f.tap(f.t)}if(f.q&&f.pt>.2)f.answer(f.q.a);const beat=f.ph==='combo'||f.ph==='foeAtk';R.tick(1/60);const t=R.fx.ft;if(beat&&(f.ph==='combo'||f.ph==='foeAtk')){n++;if(Math.abs(t-ft0-1/60)>1e-6)low.push(f.ph+(t-ft0).toFixed(4))}ft0=t}
  ok(!low.length&&hit>=14,'連段和格擋的 '+n+' 格裡，打中 '+hit+' 次（'+[...S0]+'），動作每一格都照走，沒有停格 '+low.slice(0,3));ok(kn.filter(v=>v>0).length>=kn.length*.6,'打中會把人彈開 '+kn.slice(0,6));
  const HX=R.HITFX,u={};ok(Object.keys(HX.slow).join()==='crit,block,down,win'&&Object.values(HX.slow).every(([a,b])=>a>=.35&&b<=.6),'只有爆擊、擋下必中招、打倒會慢一下，最慢 0.35 倍、0.6 秒內回到原速');
  const e=[0,.05,.1,.2,.33].map(t=>Math.abs(R.kOff({ka:HX.k.perf,kd:1,kt:t})[0]));ok(e[0]>10&&e[4]<.3&&R.kOff({ka:0}).join()==='0,1,1','彈開的位移馬上出來、0.3 秒內收乾淨 '+e.map(v=>v.toFixed(1)));
  ok(!/\bstop\s*=\s*Math\.max|tune\.stop/.test(fs.readFileSync(FILE,'utf8')),'程式裡沒有停格了');f.o.on=on;f.o.assist='auto';till(()=>f.ph!=='combo'&&M.cur(h)==='idle')}
 // 地面：鏡頭動一點點只把畫好的那張移過去，快露出邊才重貼，而且一直蓋滿整個畫面
 {const SW=g.SW,FB=g.FB,L=f.fld,p0=SW.paint,gc=w.document.querySelector('#gc');SW.paint=1;SW.dc=null;FB.c='';let n=0,last=null,un=0;const W=L.w,H=L.h,N=120;for(let i=0;i<N;i++){const s=1.42,u=i%5,v=-(i%3);FB.cam({x:0,y:0},i*.9,i*.35,H*.5,s,u,v,L);if(SW.dc!==last){n++;last=SW.dc}let a=[1,0,0];for(const m of [...gc.style.transform.matchAll(/(translate|scale)\(([^)]*)\)/g)]){const q=m[2].split(',').map(parseFloat);a=m[1]==='scale'?[a[0]*q[0],a[1],a[2]]:[a[0],a[1]+a[0]*q[0],a[2]+a[0]*q[1]]}if(a[1]>.6||a[2]>.6||a[1]+a[0]*W<W-.6||a[2]+a[0]*H<H-.6)un++}
  SW.paint=p0;SW.dc=null;FB.c='';ok(n<=N/12,'鏡頭動 '+N+' 格，地面只重貼 '+n+' 次');ok(!un,'地面一直蓋滿畫面 '+un)}
 // 四、方向：怪物在旁邊、上面、下面；在分界附近不會一直換
 {const at=(x,y)=>{R.foe.x=h.x+x;R.foe.y=h.y+y;return M.look(h)},m=M.g(h);m.v='Q';const a=[at(90,0),at(-90,10),at(10,-80),at(-10,80),at(90,-70)];ok(a.join()==='Q,Q,U,D,Q','旁邊用側前、正上方和正下方用另外兩個方向 '+a);m.v='U';const u=at(90,-60);m.v='Q';ok(u==='U'&&at(90,-60)==='Q','分界附近會留在原本的方向，不會來回跳')}
 // 五、每一種動作都分得出來，而且都回到站姿
 {const run=(c,a,b,fps,then,n=150)=>{M.reset(h);tk(30);log.length=0;const s=M.g(h);M.on(h,c,a,b,fps,then);const o=[];for(let i=0;i<n;i++){M.step(h,1/60,1/60,0,0);o.push(M.cur(h))}return o};
  const T={近攻:run('melee',0,23,18),遠攻:run('shoot',0,23,18),全體:run('area',0,23,18),治療:run('heal',0,23,18),護盾:run('guard',0,23,18),受傷:run('hurt',0,11,18),擋住:run('guard',10,20,18)},k=Object.entries(T).map(([n,o])=>[n,new Set(o)]);
  ok(k.every(([n,s],i)=>s.has({近攻:'contact',遠攻:'s_hit',全體:'a_hit',治療:'h_hold',護盾:'g_in',受傷:'hurt',擋住:'g_hit'}[n])),'近攻、遠攻、全體、治療、護盾、受傷、擋住各有自己的動作');const no=Object.entries(T).filter(([,o])=>o[o.length-1]!=='idle').map(e=>e[0]);ok(!no.length,'每一種播完都回到同一個站姿 '+no);
  const dn=run('down',0,11,14,'hold');ok(dn[149]==='down'&&M.g(h).L[M.g(h).i][1]===11,'倒下停在最後一格');const gd=run('guard',8,12,30,'hold');ok(gd[149]==='g_in','擋著的時候停在格擋的姿勢 '+[...new Set(gd)])}
 // 六、跑步停下接戰鬥；跑的時候不打斷出手
 {M.reset(h);for(let i=0;i<40;i++)M.step(h,1/60,1/60,0,0);const o=[];for(let i=0;i<30;i++){M.step(h,1/60,1/60,300,0);o.push(M.cur(h))}for(let i=0;i<30;i++){M.step(h,1/60,1/60,0,0);o.push(M.cur(h))}const s=o.filter((k,i,a)=>k!==a[i-1]).join('>');ok(s==='idle>run>stop>idle','走動：站、跑、停、站 '+s);
  for(let i=0;i<20;i++)M.step(h,1/60,1/60,300,0);M.A.raise(h,'melee',.9,'t',0);ok(M.cur(h)==='prep','跑到一半也能直接舉武器');M.A.strike(h,'melee');const q=[];for(let i=0;i<8;i++){M.step(h,1/60,1/60,300,0);q.push(M.cur(h))}ok(!q.includes('run')&&q.includes('contact'),'揮到一半推搖桿，這一下會打完')}
 {const HG=g.HG,im0=HG.im,ce=w.document.createElement;HG.im=HG.im||{};let cnt=0;const fk=new Proxy({globalAlpha:1,getTransform:()=>({a:1,b:0}),drawImage:(i,x,y)=>{if(i===HG.im){const t=HG.R[384+g.hgMine().w];if(x===t[0]&&y===t[1])cnt++}}},{get:(o,q)=>q in o?o[q]:()=>{},set:(o,q,v)=>{o[q]=v;return true}});
  w.document.createElement=function(t,...a){return t==='canvas'?{getContext:()=>fk}:ce.call(this,t,...a)};const bad1=[];let nf=0,sh=0;const look=(tag,q)=>{cnt=0;HG.C.length=0;M.draw(fk,0,0,h,1,q);nf++;if(cnt!==(q?0:1))bad1.push(tag+nf+'='+cnt);return 0},st=(tag,n,vx=0,vy=0)=>{for(let i=0;i<n;i++){const a=M.g(h).fr&&M.wnow(h);M.step(h,1/60,1/60,vx,vy);look(tag);const b=M.g(h).fr&&M.wnow(h);if(a&&b)sh=Math.max(sh,Math.hypot(a.x-b.x,a.y-b.y))}};
  for(const [vx,vy] of [[300,0],[-300,0],[0,-170],[0,170],[60,0]]){M.reset(h);h.face=1;st('拔',40);st('跑',30,vx,vy);look('殘影',M.shot(h));st('停',30)}st('跑',20,300,0);M.A.raise(h,'melee',.9,'z',0);st('舉',6);M.A.strike(h,'melee');st('揮',40);R.foe.y=h.y-90;R.foe.x=h.x;st('換方向',20);M.on(h,'guard',0,23,18);st('擋',60);M.on(h,'hurt',0,11,18);st('傷',40);
  w.document.createElement=ce;HG.im=im0;HG.C.length=0;ok(!bad1.length,'拔武器、起跑、停下、換方向、換動作，'+nf+' 格裡每一格都只有一把武器，殘影不畫武器 '+bad1.slice(0,5));ok(sh<45,'換動作時武器是移過去的，不會跳過去（一格最多 '+sh.toFixed(0)+' 像素）')}
 // 影子在兩隻腳下面；怪物在上面時兩腳左右前後分開，看得到兩隻靴子
 {const low=[],off=[];for(const k of L){const j=J(k+'2'),b=j.bt;if(b.sh.length!==423||b.sl.length!==423)low.push(k+' 影子資料 '+b.sh.length);for(const c of ['idle','prep','contact','follow','s_prep','s_hit','a_hold','g_in','g_hit','h_hold','hurt'])for(let i=0;i<b.c[c][1];i++){const q=b.sh[282+b.c[c][0]+i];if(Math.hypot(q[0]-q[3],q[1]-q[4])<36)low.push(k+c+i+':'+Math.round(Math.hypot(q[0]-q[3],q[1]-q[4])))}for(let v=0;v<3;v++){const q=b.sh[v*141];if(Math.abs(q[0]+q[3])>70||Math.abs(q[1])>50||Math.abs(q[4])>50)off.push(k+v+q)}}
  ok(!low.length,'怪物在上面時，站著和打中的每一格兩腳都分開 '+low.slice(0,5));ok(!off.length,'影子畫在兩腳下面 '+off.slice(0,3))}
 // 七、招式的光從武器尖端出去：往右、往左都在身體前面
 {M.reset(h);M.g(h).v='Q';h.face=1;M.g(h).f=1;const a=M.tip(h,'s_hit');M.g(h).f=-1;const b=M.tip(h,'s_hit');ok(a[0]>50&&b[0]<-50&&Math.abs(a[0]+b[0])<1e-6&&a[1]<-50,'尖端在身體前面，左右對稱 '+a.map(Math.round))}
 // 七之二、武器固定同一隻手（01-02c）：面向左改用另外畫的那一組，不再把右手翻成左手；跑步一律照真的方向畫；還沒載到先照舊翻面
 {const d=g.HKD[g.hkMine()],l0=d.im.l,f=(x,y=0)=>{M.reset(h);R.foe.x=h.x+x;R.foe.y=h.y+y;h.face=x<0?-1:1;M.step(h,1/60,1/60,0,0);M.on(h,'melee',0,23,18);const q=M.frame(h);return q.s+q.f},all=()=>[f(90),f(-90),f(9,90),f(-9,90),f(9,-90),f(-9,-90)].join();d.im.l=0;const n0=all();d.im.l={};const r=all();g.S.hand='R';const lf=all();g.S.hand='L';
  ok(n0==='b1,b-1,b1,b-1,b1,b-1','面向左的圖還沒載到，先用原本的翻面 '+n0);ok(r==='b1,l-1,b1,l-1,b1,l-1','怪物在左、左下、左上都換成面向左的那一組 '+r);ok(lf==='l1,b-1,l1,b-1,l1,b-1','設定左手的人剛好反過來 '+lf);
  const run=(vx,hd)=>{g.S.hand=hd;M.reset(h);h.face=vx<0?-1:1;for(let i=0;i<40;i++)M.step(h,1/60,1/60,vx,0);const q=M.frame(h),C=d.j.clips.run.r;return M.cur(h)+q.f+(C[vx<0?(hd==='L'?12:4):hd==='L'?4:12].includes(q.r)?'對':'錯')};const u=[run(300,'L'),run(-300,'L'),run(300,'R'),run(-300,'R')];g.S.hand='L';ok(u.join()==='run1對,run1對,run-1對,run-1對','戰鬥裡往左往右跑，武器也在同一隻手 '+u);
  const w0=[];for(const k of L){const j=J(k+'2'),b=j.bt,I=(S,i)=>j[S][b.c.prep[0]+i].p;for(const i of [1,2,3,4]){if(!I('rc',i)[1])w0.push(k+' 往右 '+i);if(I('rl',i)[1])w0.push(k+' 往左 '+i)}}ok(!w0.length,'往後舉武器時：往右在離我們近的那隻手（蓋在身體前面），往左在遠的那隻手（被身體擋住） '+w0);
  const o={key:'A2',x:0,y:0,face:-1,clip:'idle',f:0,ghost:[]};M.step(o,1/60,1/60,0,0);d.im.l=l0;M.reset(h);h.face=1}
 // 八、隊友用同一套圖，寵物照舊
 {const u={key:'A2',x:0,y:0,face:1,clip:'idle',f:0,ghost:[]};for(let i=0;i<5;i++)M.step(u,1/60,1/60,0,0);M.on(u,'shoot',0,23,26);const o=new Set();for(let i=0;i<80;i++){M.step(u,1/60,1/60,0,0);o.add(M.cur(u))}ok(o.has('s_hit')&&o.has('idle'),'隊友出手也是同一套動作');ok(!M.bt({pet:1})&&!M.bt({s:{}}),'寵物和怪物不走這一套')}
 ok(!errs.length,'沒有錯誤 '+errs.slice(0,2));console.log(bad?bad+' FAILED / '+n0:'all '+n0+' passed');process.exit(bad?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};

// ===== minimap ===== 小地圖的怪物亮點：一般怪、精英、融合怪，隔壁界的也有，走動、打倒、重新冒出來都跟著變。不需要 canvas
SECTIONS['minimap']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,M=g.MMAP,SW=g.SW,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s);let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log((c?'ok ':'FAIL ')+m)},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const at=(z,m)=>[m.x+g.SWP[z].ox,m.y+g.SWP[z].oy]+'',has=(z,m,k)=>g.mmMons().some(q=>q[0]+','+q[1]===at(z,m)&&(!k||q[2]===k)),near=(z,m)=>{const x=m.x+g.SWP[z].ox-g.F.x-g.SWP[g.F.map].ox,y=m.y+g.SWP[z].oy-g.F.y-g.SWP[g.F.map].oy;return Math.abs(x+y)<=M.r*2&&Math.abs(x-y)<=M.r*M.w/M.h};
(async()=>{
 g.MON.elite.wild=g.MON.elite.party=0;g.FUSE.on=0;g.closeDlg();g.S.grade=7;g.PARTY=[];g.enterWorld('gear');g.closeDlg();g.F.calm=1e15;g.swTravel('gear',17,30);await sleep(30);
 const F=()=>g.F,l=F().mons.filter(m=>near('gear',m));
 ok(l.length>8&&l.every(m=>has('gear',m,'n')),'小地圖範圍裡的每一隻怪都有亮點（'+l.length+' 隻）');
 ok(g.mmMons().every(q=>q.length===3&&M.dot[q[2]]),'每個亮點都有顏色和大小');
 const c=Object.values(M.dot);ok(new Set(c.map(q=>q[0])).size===3&&M.dot.n[1]<M.dot.fx[1]&&M.dot.n[1]<M.dot.elite[1]&&M.dot.n[1]>=3,'三種亮點顏色都不同，一般的比較小（手機上直徑 '+M.dot.n[1]+' px）');
 const a=$('.mmap').getAttribute('aria-label');ok(['白點','紅點','橘點','紫點','黃色','紫色方塊'].every(t=>a.includes(t)),'說明文字有每一種記號');
 // 有變才重畫
 g.mmDot(1);let k=M.n;for(let i=0;i<20;i++)g.mmMove();ok(M.n===k,'怪沒動就不重畫');
 const m=l[0],o=at('gear',m);m.x+=1;g.mmMove();ok(M.n===k+1&&has('gear',m)&&!g.mmMons().some(q=>q[0]+','+q[1]===o&&!l.some(z=>z!==m&&at('gear',z)===o)),'怪走一格，亮點跟著走，只重畫一次');
 // 打倒、重新冒出來：走遊戲自己的流程
 k=M.n;F().mons=F().mons.filter(q=>q!==m);F().respawnAt=Date.now()+1e6;const rnd=w.Math.random;w.Math.random=()=>.99;g.monTick();w.Math.random=rnd;ok(M.n>k&&!has('gear',m),'打倒的怪亮點就不見');
 k=M.n;const c0=F().mons.length;F().respawnAt=0;g.monTick();ok(F().mons.length===c0+1&&M.n>k,'重新冒出來，亮點也跟著更新');
 // 精英和融合怪
 g.S.elite=Object.assign(g.makeElite('gear','tech'),{w:'gear'});F().mons.push({id:9001,x:18,y:27,elite:1},{id:9002,x:14,y:31,fx:1,f:F().mons[0].f});const q=g.mmMons();ok(q.slice(-2).map(x=>x[2]).sort().join()==='elite,fx','精英和融合怪各有自己的亮點，畫在最上面');F().mons=F().mons.filter(x=>x.id<9001);
 // 走過交界：亮點不會換一批
 const nb=g.SWP.gear.nb.find(z=>z!=='town');g.swWake(nb);const bc=SW.bc.gear.find(([x,y])=>SW.ids[SW.P[(y+g.SWP.gear.oy)*SW.W+x+g.SWP.gear.ox]]===nb&&!g.solid(x,y));F().x=bc[0];F().y=bc[1];
 const s0=g.mmMons().map(String).sort().join('|'),n1=g.withZone(nb,()=>g.F.mons.slice()).filter(z=>near(nb,z));ok(n1.length>0&&n1.every(z=>has(nb,z)),'站在交界，隔壁界的怪也看得到（'+n1.length+' 隻）');
 const P0=g.SWP.gear,P1=g.SWP[nb],X=F().x+P0.ox,Y=F().y+P0.oy;g.swCross(nb);ok(F().map===nb&&F().x+g.SWP[nb].ox===X&&F().y+P1.oy===Y&&g.mmMons().map(String).sort().join('|')===s0,'走過交界，亮點一個都沒變');
 // 城裡看得到城外的怪；地下城裡只有裡面的怪
 g.swTravel('town',16,10);for(const z of SW.ring)g.swWake(z);ok(g.mmMons().length>0&&g.mmMons().every(([x,y])=>x<g.SWP.town.ox||y<g.SWP.town.oy||x>g.SWP.town.ox+32||y>g.SWP.town.oy+38),'在城裡看得到城外的怪，城裡面沒有怪');
 g.swTravel('gear',...SW.dg.gear.in);ok(g.mmMons().every(([x,y])=>y>=SW.dunY-2),'地下城的小地圖只有裡面的怪');
 ok(!errs.length,'沒有錯誤 '+errs.slice(0,2));console.log(bad?bad+' FAILED / '+n:'all '+n+' passed');process.exit(bad?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};

const DEFAULT=['minimap','battlemo','herogear','daily','poe','smoke','levels','rbrule','rbflow','school','iso25','pretty','return','drives','newart','worldmap','life','resp','walk','cards','mech','opq','forge','worlds','spr','magic','portal','seam','dungeon','fuse','hero3d','npcs','heroes','fit','walkmon','mix','loot','gearui','react','field','cardfx','review','fan'];
const sec=process.argv[2]||'all';
// 全部跑：同時跑幾段（電腦核心數減一，最多 6），約 5 到 8 分鐘
if(sec==='all'){const {spawn}=require('child_process'),L=DEFAULT.slice(),N=Math.max(1,Math.min(6,require('os').cpus().length-1));let bad=0,on=0;
 const next=()=>{if(!L.length)return on||process.exit(bad?1:0);const n=L.shift(),p=spawn(process.execPath,[__filename,n],{env:process.env});let o='';on++;p.stdout.on('data',x=>{o+=x});p.stderr.on('data',x=>{o+=x});const t=setTimeout(()=>p.kill(),900000);
  p.on('close',c=>{clearTimeout(t);on--;console.log(`[${n}] ${c===0?'通過':'失敗'}：${o.trim().split('\n').slice(-1)[0]}`);if(c!==0)bad++;next()})};
 for(let i=0;i<N;i++)next()}
else if(!SECTIONS[sec]){console.log('沒有這一段：'+sec+'，可用：'+Object.keys(SECTIONS).join(', '));process.exit(2)}
else{process.argv.splice(2,1);SECTIONS[sec]()}

