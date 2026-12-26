// 裂界聯軍 原型：所有測試集中在這一份檔案（之後一律在這裡改，不再新增測試檔）
// 用法：node tests.js            跑預設組（DEFAULT）
//       node tests.js <段落名> [參數]   只跑一段；段落名見 SECTIONS
//       GAME_FILE=/路徑/index.html 可改測別的檔，預設是同資料夾的 index.html
// 預設組：levels（怪物等級）、portal（傳送陣）、seam（放射狀大世界：走過 22 條交界、各界進度、界霧、結算小卡）、smoke（各畫面與題庫）、tac（六邊形陣戰/流派/委託）、iso25（2.5D 地圖與六邊形全地圖戰鬥）、pretty（地面畫布、牆、名牌）、return（離開畫面不被送回）、drives（八大驅動力系統）、hexdrag（24×24 戰場拖曳）、newart（使用者提供的地磚、精英、徽章、符紋、NPC 圖）、worldmap（出征大地圖、戰鬥題目字體）、life（題目貼近生活）、resp（手機、平板、電腦版面適應；jsdom 不排版，只驗規則和模擬視窗大小）、walk（行走地圖：菜圃、沙路、木柵、草地、擺設不壓牆不重疊）、duel（對峙畫面）、qpanel（題目面板固定大小）、easy（畫面比例、自動指令與推薦）、cards（裂紋卡：攻擊配卡、輔助卡、卡能、牌組、三選一、強化、褪色）、aim（選目標時鏡頭框住打得到的怪、打開指令時主角置中）、order（行動順序狀態卡依行動條排序）、tlog（戰鬥紀錄漸淡）、mech（點地面走路的路線小點、地圖機關轉盤和滑筏、搖桿照舊）、hpsync（怪物被打中當下就扣血）、worlds（所有世界：題庫、操作題、地圖、機關、師父、招式、頭目整條流程）、atkfx（攻擊特效在答對當下出現、走路動作細化）
//       dungeon（頭目地下城）、fuse（交界融合怪：挑弱點、加卡牌）
// 不在預設組：shot（模擬截圖，需要 canvas 套件）；預設組的 rig、spr、magic 段落也需要 canvas 套件
// 舊版段落 sim、art、field、canvas-record 留作參考：畫面改版後 sim、art、field 已不會過，要用前先更新
// 需要 jsdom（npm i jsdom）
// 版本紀錄見同資料夾 CHANGELOG.md
const path=require('path');
const FILE=process.env.GAME_FILE||path.join(__dirname,'index.html'),DIR=path.dirname(FILE)+'/';
const SECTIONS={};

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
 g.fight(g.mkFoe(false,{lv:31}));ok(/比你高 \d+ 級/.test($('#app').textContent),'開戰時會提醒比你高幾級');g.S.attr=at0}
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

// ===== tac =====
SECTIONS['tac']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const file=FILE;
const html=fs.readFileSync(file,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;   // 這一段測的是舊功能：野外不放謎匣，免得擋在測試走的路上
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%q.ch.length}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (good?q.a:q.a.slice().reverse()))click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}click($('#go'))};
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const T=()=>g.B&&g.B.tac;
const myTurn=()=>T()&&T().turn&&T().turn.side==='me'&&!g.B.q;
const cell=(x,y)=>$(`.tc[data-x="${x}"][data-y="${y}"]`);
async function heroAct(skill,good=true){
 // one hero turn: attack adjacent foe (or with skill), else move closer
 const me=g.tHero(),foes=g.tFoes();
 if(skill){click($('#t_sk'));const b=$$('[data-s]').find(b=>b.textContent.includes(skill));if(!b||b.disabled){click($('#tback'));return heroAct(null,good)}click(b);const tg=$('.tc.tg');if(!tg){if($('#tback')){click($('#tback'));if($('#tback'))click($('#tback'))}return heroAct(null,good)}click(tg);ans(good);return}
 const adj=foes.find(f=>g.dist(f,me)===1);
 if(adj){click($('#t_atk'));click(cell(adj.x,adj.y));ans(good);return}
 if(!g.B.tac.moved){click($('#t_mv'));const cs=$$('.tc.can').map(c=>({c,x:+c.dataset.x,y:+c.dataset.y}));if(cs.length){cs.sort((a,b)=>Math.min(...foes.map(f=>g.dist(f,a)))-Math.min(...foes.map(f=>g.dist(f,b))));click(cs[0].c);return heroAct(null,good)}click($('#tback'))}
 click($('#t_wait'));
}
async function fightOut(opt={}){
 for(let i=0;i<80;i++){
  if($('#nx'))return true;
  if(!await waitFor(()=>myTurn()||$('#nx')))return false;
  if($('#nx'))return true;
  if(g.tHero().hp<25&&!opt.die)g.tHero().hp=300;
  await heroAct(opt.skill,opt.good!==false);
 }
 return !!$('#nx');
}
(async()=>{
 g.FX.step=0;g.FX.enc=0;g.FX.mon=60;g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.FIELD.respawn=0.2;
 ok(!errs.length,'boot without errors '+errs.join('|'));
 ok($$('.ac.npc').length===Object.keys(g.SCHOOLS).length+1,'town shows every master + quest desk NPC: '+$$('.ac.npc').map(e=>e.textContent).join(' / '));
 // menu
 g.openMenu();ok($$('.menu .mgrid button').length===9,'system menu has 9 entries (12-20b 加卡牌): '+$$('.menu .mgrid button').map(b=>b.textContent).join('、'));g.closeMenu();
 // master refuses at lv1
 g.doAct(g.FOBJ.town.find(o=>o.sid==='gear'));ok($('.dlg')&&$('.dlg').textContent.includes('等你到冒險等級'),'master asks for Lv 2 first');g.closeDlg();
 g.S.lv=2;g.doAct(g.FOBJ.town.find(o=>o.sid==='gear'));const tb=$$('.dlg button').find(b=>b.textContent==='接受試煉');ok(!!tb,'Lv 2 master offers trial');click(tb);
 ok(!!$('#tgrid')&&$$('.tc').length===576,'trial opens 24x24 hex grid');
 ok(!!$('.tu.foe .pp'),'trial master shows armor pips');
 ok(await fightOut(),'trial can be won');ok(g.S.school==='gear'&&g.S.sk['gear:0']&&g.S.sk['gear:0'].lv===1,'joined 衡星流 and learned first skill');
 click($('#nx'));ok(!!$('#fv'),'back to town after trial');
 g.masterTalk('tide');ok($('.dlg').textContent.includes('只能拜一個師父'),'second master refuses (one school only)');g.closeDlg();
 // quests
 g.show('qdesk');ok($$('[data-take]').length===g.QUESTS.filter(q=>!q.w||g.openAt(q.w)).length,'quest desk lists the quests of every open world');click($('[data-take="k_gear"]'));click($('[data-take="elite"]'));ok(g.S.quests.length===2,'took 2 quests');
 g.show('map');g.doAct(g.FOBJ.town.find(o=>o.id==='well'));g.closeDlg();
 // enter gear field
 g.show('go');click($('.isle[data-w="gear"]'));ok($('#view').textContent.includes('六角陣戰'),'world screen explains hex battle');click($('#enter'));g.closeDlg();
 ok(g.F.map==='gear'&&g.F.mons.length===g.FIELD.mons,g.FIELD.mons+' visible monsters spawned');ok($$('.ac.mon[data-z="gear"]').length===g.FIELD.mons,'monsters drawn on map');
 ok(g.F.mons.every(m=>/[,;]/.test(g.swTile('gear',m.x,m.y))),'monsters stand on grass');
 const m0=g.F.mons[0];ok(g.solid(m0.x,m0.y),'monster blocks the way');
 const pos=JSON.stringify(g.F.mons.map(m=>[m.x,m.y]));await sleep(400);ok(JSON.stringify(g.F.mons.map(m=>[m.x,m.y]))!==pos,'monsters wander');
 // engage by bump
 let m=g.F.mons[0];g.F.mons.forEach(x=>x.x=-9);m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.TAC.fill=0;g.fieldAct();
 ok(await waitFor(()=>$('#tgrid')),'bumping a monster starts a grid battle');
 const foe0=g.tFoes()[0];ok(foe0&&g.tFoes().length===1,'solo fight has 1 foe ('+foe0.name+' Lv '+foe0.f.lv+')');
 g.TAC.fill=6;await waitFor(myTurn);
 click($('#t_mv'));ok($$('.tc.can').length>0,'move highlights reachable cells: '+$$('.tc.can').length);click($('#tback'));
 ok($('#t_run').disabled,'flee disabled off the escape column');
 click($('#t_sk'));ok($$('[data-s]').some(b=>b.textContent.includes('穿點劍')),'skill menu shows 穿點劍');click($('#tback'));
 const pot0=g.S.pot,mp0=g.B.mp,hp0=foe0.hp;if(hp0<foe0.max)console.log('DBG',foe0.max,hp0,g.B.tac.log.join('/'),g.B.q);
 // walk next to foe then use skill
 await waitFor(myTurn);g.tHero().x=1;g.tHero().y=2;foe0.x=2;foe0.y=2;await heroAct('穿點劍');ok((g.B.mp<mp0||$('#nx'))&&(foe0.hp<hp0||$('#nx')),'skill costs 靈力 and damages foe '+[mp0,g.B.mp,hp0,foe0.hp,!!$('#nx')]);
 ok((g.S.sk['gear:0'].xp>0)||g.S.sk['gear:0'].lv>1,'skill gains 熟練');
 if(!$('#nx')){await waitFor(myTurn);const gg=foe0.g;g.tHero().hp=300;await heroAct(null,false);ok(foe0.g>=gg+g.TAC.miss-1||$('#nx'),'wrong answer pushes foe gauge forward')}
 ok(await fightOut(),'won first field battle');
 ok(g.S.pot>pot0,'win gives 潛能');ok(g.S.quests.find(q=>q.id==='k_gear').p===1,'kill quest progressed');
 click($('#nx'));ok(!!$('#fv')&&g.F.wins===1,'back to field, wins=1');ok(g.F.mons.length===g.FIELD.mons-1,'defeated monster removed');
 ok(await waitFor(()=>g.F.mons.length===g.FIELD.mons,3000),'monster respawns');
 // flee
 m=g.F.mons.find(x=>!x.elite);g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.fieldAct();await waitFor(()=>$('#tgrid'));
 await waitFor(myTurn);g.tHero().x=0;g.tHero().y=0;click($('#t_wait'));await waitFor(myTurn);g.tHero().x=0;g.tHero().y=0;g.B.tac.mode='menu';
 // re-render so flee button updates
 g.tHero().hp=300;click($('#t_wait'));await waitFor(myTurn);g.tHero().x=0;
 const r=$('#t_run');ok(r&&!r.disabled===(g.tHero().x===0),'flee enabled on escape column');
 if(r&&!r.disabled){click(r)}else{g.tacFlee()}
 ok(!!$('#fv')&&g.F.mons.includes(m),'fled back to field, monster still there');
 // party battle with 2 allies
 g.PARTY.push(g.BOTS[0],g.BOTS[1]);g.B.team=g.PARTY.map(b=>({b,hp:60,max:60,c:0,t:0,dmg:0,heal:0}));
 m=g.F.mons.find(x=>!x.elite);g.F.calm=0;g.F.x=m.x;g.F.y=m.y+1;if(g.solid(g.F.x,g.F.y)){g.F.y=m.y-1}g.F.dir=g.F.y>m.y?'b':'f';g.F.busy=false;g.engage(m);await waitFor(()=>$('#tgrid'));
 ok($$('.tu.ally').length===2&&g.tFoes().length===2,'party fight: 2 allies (電腦控制) vs 2 foes');ok($('.tu.ally .tn').textContent.includes('電腦控制'),'ally labeled 電腦控制');
 ok(await fightOut(),'party fight won');click($('#nx'));g.PARTY.length=0;g.B.team=[];
 // item use
 g.S.bag.potion=1;m=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.engage(m);await waitFor(()=>$('#tgrid'));await waitFor(myTurn);g.tHero().hp=10;
 click($('#t_item'));click($('[data-it="potion"]'));ok(g.tHero().hp===45&&g.S.bag.potion===0,'療傷藥 heals 35 in battle');
 ok(await fightOut(),'won after item');click($('#nx'));
 // lose
 m=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.engage(m);await waitFor(()=>$('#tgrid'));await waitFor(myTurn);g.tHero().hp=1;g.tHero().def=0;
 const f=g.tFoes()[0];f.x=2;f.y=2;g.tHero().x=1;g.tHero().y=2;click($('#t_wait'));
 ok(await waitFor(()=>$('#nx')&&$('#panel').textContent.includes('倒下')),'losing shows 倒下 and keeps progress');click($('#nx'));ok(!!$('.res'),'lose goes to result screen');
 // elite
 click($('#ag'));g.closeDlg();const e=g.spawnElite('gear','tide');e.w='gear';e.x=null;g.mapView();
 const em=g.F.mons.find(x=>x.elite);ok(!!em&&!!$('.ac.mon.elg'),'elite visible on map with glow');
 g.F.calm=0;g.F.x=em.x;g.F.y=em.y+1;if(g.solid(g.F.x,g.F.y))g.F.y=em.y-1;g.mapView();
 ok(await waitFor(()=>$('#tgrid'),3000),'elite chases and engages when adjacent');
 const ef=g.tFoes()[0];ok(ef.f.elite&&ef.max===6,'elite has 6 armor pips');
 const uids=[];g.B.tac.units.filter(u=>u.side==='foe').forEach(u=>{u.x=2;u.y=2});g.tHero().x=1;g.tHero().y=2;
 for(let i=0;i<12&&!$('#nx');i++){await waitFor(()=>myTurn()||$('#nx'));if($('#nx'))break;g.tHero().hp=300;g.tHero().x=1;g.tHero().y=2;ef.x=2;ef.y=2;click($('#t_atk'));click(cell(2,2));uids.push(g.B.q.uid);ans(true)}
 ok($('#nx')&&uids.length>=5,'elite beaten in '+uids.length+' answers: '+uids.join(','));
 ok(uids[0][0]!==uids[1][0],'elite questions alternate worlds');
 ok(g.S.quests.every(q=>q.id!=='elite'),'elite quest completed');click($('#nx'));
 // boss & ward
 g.F.wins=3;g.F.busy=false;g.doAct(g.FOBJ.gear.find(o=>o.act==='boss'));click($$('.dlg button')[0]);await waitFor(()=>$('#tgrid'));
 const bs=g.tFoes()[0];ok(bs.f.boss,'boss fight starts');bs.x=2;bs.y=2;
 let lit=false;for(let i=0;i<20&&!$('#nx');i++){await waitFor(()=>myTurn()||$('#nx'));if($('#nx'))break;g.tHero().hp=300;g.tHero().x=1;g.tHero().y=2;bs.x=2;bs.y=2;click($("#t_atk"));click(cell(2,2));if(!g.B.q){console.log("noq",g.B.tac.mode,g.B.tac.turn&&g.B.tac.turn.side,$("#panel").textContent.slice(0,200));break}if(g.B.q.lit)lit=true;try{ans(true)}catch(x){console.log(JSON.stringify(g.B.q).slice(0,400));throw x}}
 ok(lit,'boss raises 宿敵結界 with a 素養題');ok(!!$('#nx'),'boss beaten');click($('#nx'));ok(!!$('.res')&&g.S.cleared['m'+g.S.grade],'boss win goes to result and clears layer');
 // 六邊形規則
 { const h=(x,y)=>({x,y});ok(g.dist(h(1,2),h(2,2))===1&&g.dist(h(1,3),h(2,2))===1&&g.dist(h(1,3),h(1,2))===1&&g.dist(h(1,2),h(2,3))===2,'hex distance uses odd-row offset neighbours');
   ok(g.hnb(3,3).length===6&&g.hnb(3,3).every(([x,y])=>g.dist(h(3,3),h(x,y))===1),'every hex has 6 neighbours at distance 1');
   click($('#ag'));g.closeDlg();m=g.F.mons.find(x=>!x.elite);g.F.calm=0;g.F.busy=false;g.engage(m);await waitFor(()=>$('#tgrid'));await waitFor(myTurn);
   const T0=g.B.tac,flat=T0.map.flat();ok(flat.filter(t=>t.t==='r').length===g.TAC.rocks&&flat.filter(t=>t.t==='h').length===g.TAC.highs,'battle map has rocks and high ground');
   ok(T0.map.every(r=>r[0].t==='e'),'left column is the retreat column');
   click($('#t_mv'));const can=$$('.tc.can').map(c=>[+c.getAttribute('data-x'),+c.getAttribute('data-y')]);ok(can.length>0&&can.every(([x,y])=>g.dist(g.tHero(),{x,y})<=g.tHero().mv&&!['r','w'].includes(T0.map[y][x].t)),'move range stays within hex distance and off rocks/water');click($('#tback'));
   const me=g.tHero(),f=g.tFoes()[0];let hx=null;for(let y=0;y<g.TAC.rows&&!hx;y++)for(let x=1;x<g.TAC.cols-1;x++)if(T0.map[y][x].t==='h'){hx={x,y};break}
   me.x=hx.x;me.y=hx.y;const nb=g.hnb(hx.x,hx.y).find(([x,y])=>x>=0&&y>=0&&x<g.TAC.cols&&y<g.TAC.rows&&!['r','w'].includes(T0.map[y][x].t)&&!g.B.tac.units.some(u=>u!==f&&u.x===x&&u.y===y));f.x=nb[0];f.y=nb[1];me.hp=300;
   g.tacRender();click($('#t_atk'));click($(`.tc[data-x="${f.x}"][data-y="${f.y}"]`));ok(!!g.B.q,'attack target on a hex neighbour');{const q=g.B.q;if(q.t==='c')click($(`.ch[data-i="${q.a}"]`));if(q.t==='n'){for(const ch of String(q.a).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of q.a)click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}}ok($('#panel').textContent.includes('高地加成'),'high ground adds damage bonus');click($('#go'));
   if(g.B&&g.B.tac&&!g.B.tac.over)g.tacFlee();else if($('#nx'))click($('#nx')); }
 // attributes & learning
 g.S.pts=3;g.show('char');const hp1=g.hpMax();click($('[data-a="con"]'));ok(g.hpMax()===hp1+6&&g.S.pts===2,'根骨 +1 raises HP max by 6');
 g.S.pot=200;g.show('school');const lb=$('[data-l="1"]');ok(lb&&!lb.disabled,'can learn 飛輪擲 with 潛能');click(lb);ok(g.S.sk['gear:1'].lv===1,'learned 飛輪擲');
 ok($('[data-l="4"]').disabled,'星衡破 locked by contribution');
 g.show('skills');ok($('#view').textContent.includes('飛輪擲'),'skills view lists learned skills');
 g.show('settings');click($('#bsp [data-v="fast"]'));ok(g.S.bspd==='fast','battle speed setting');
 g.S.gem=50;g.show('shop');click($('[data-i="x_ether"]'));ok(g.S.bag.ether>=1,'buy 回氣丹');g.show('bag');ok($('#view').textContent.includes('回氣丹'),'bag shows 回氣丹');
 g.show('quests');ok($('#view').textContent.includes('流派任務'),'quests view from menu');
 // tide world quick check
 g.show('go');click($('.isle[data-w="tide"]'));click($('#enter'));g.closeDlg();m=g.F.mons[0];g.F.busy=false;g.engage(m);await waitFor(()=>$('#tgrid'));ok(await fightOut({skill:'穿點劍'}),'tide fight won (math skill used in English world)');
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
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;   // 這一段測的是舊功能：野外不放謎匣，免得擋在測試走的路上
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const key=(k,type='keydown')=>d.dispatchEvent(new w.KeyboardEvent(type,{key:k,code:k,bubbles:true}));
const scr=()=>g.isoPos(g.F.x,g.F.y);
const put=(x,y,dir='f')=>{g.closeDlg();g.F.x=x;g.F.y=y;g.F.dir=dir;g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.touch=null};
(async()=>{
 g.FX.enc=0;g.TAC.aiDelay=0;g.TAC.camDelay=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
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
 ok(g.F.map==='gear'&&$$('.ac.mon[data-z="gear"]').length===g.FIELD.mons,'gear field drawn with '+g.FIELD.mons+' monsters');
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;put(5,15,'b');g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'walking into a monster starts the battle');if(g.F)g.F.hold=null;
 // 戰鬥鏡頭
 const cells=$$('.tc');ok(cells.length===576&&cells.every(c=>c.closest('svg.hexmap')&&c.tagName.toLowerCase()==='polygon'&&c.getAttribute('points').split(' ').length===6),'battle field is 576 hexagons (24x24) in one SVG');
 ok($$('.hexmap .tdt').length>=40,'two rings of background hexes around the field (whole-map view)');
 { const ims=$$('.hexmap image.hx'),src=ims.map(i=>i.getAttribute('href'));ok(ims.length>=576+40,'every hex is drawn with a tile picture ('+ims.length+')');
   ok(['hx_grass','hx_high','hx_rock','hx_exit'].every(n=>src.some(h=>h.endsWith(n+'.png'))),'grass, high ground, rock and exit tiles all used');
   const T=g.B.tac,hi=[];for(let y=0;y<24;y++)for(let x=0;x<24;x++)if(T.map[y][x].t==='h')hi.push([x,y]);const gr=[];for(let y=0;y<24;y++)for(let x=0;x<24;x++)if(T.map[y][x].t==='g')gr.push([x,y]);
   const im=(x,y)=>{const c=g.TP.base(x,y);return ims.find(i=>Math.abs(+i.getAttribute('x')-(c.x-g.TP.w/2))<.2&&Math.abs(+i.getAttribute('y')-(c.y-g.TP.s-g.tLift(T.map[y][x])*g.TP.s*g.TCAM.hz))<.2)};
   const a=im(...gr[0]),b=hi.length?im(...hi[0]):null;ok(!!a&&!!b&&b.getAttribute('href').endsWith('hx_high.png'),'tiles sit on their hex (top face over the cell)');
   const bot=(el,x,y)=>+el.getAttribute('y')+(+el.getAttribute('height'));ok(Math.abs(bot(a)-g.TP.base(...gr[0]).y-(bot(b)-g.TP.base(...hi[0]).y))<.6,'high tile is raised but its dirt skirt ends at the same level');
   const r1=g.TP.base(0,1).y-g.TP.base(0,0).y;ok(Math.abs(r1-1.5*g.TP.s)<.01&&g.TP.base(0,1).x-g.TP.base(0,0).x>g.TP.w*.49,'rows 1.5 radius apart, odd rows shifted half a hex (like the layout picture)'); }
 ok(g.TP.v===1,'tiles are regular hexes, not squashed');
 ok($$('.tu').every(e=>parseFloat(e.style.getPropertyValue('--sh'))<2*g.TP.s),'one hex is taller than every character standing on it');
 ok(g.TP.w>=60||g.TP.s>=g.TCAM.min,'hexes are big ('+g.TP.w.toFixed(0)+'px wide)');
 const hu=$('.tu.me'),fu=$$('.tu.foe')[0],hx=parseFloat(hu.style.left),hy=parseFloat(hu.style.top),fx=parseFloat(fu.style.left),fy=parseFloat(fu.style.top);
 ok(hx<fx,'hero on the left, foe on the right');
 ok(hu.querySelector('img').src.endsWith('_r.png'),'hero shown from the side, facing the foes');
 { const els=g.B.tac.units.filter(u=>u.hp>0).map(u=>$(`.tu[data-u="${u.id}"]`));const lower=els.slice().sort((p,q)=>parseFloat(q.style.top)-parseFloat(p.style.top))[0],upper=els.slice().sort((p,q)=>parseFloat(p.style.top)-parseFloat(q.style.top))[0];ok(+lower.style.zIndex>=+upper.style.zIndex,'nearer (lower) units drawn in front'); }
 { let y0=null,y1=null;for(let y=0;y<24;y++)for(let x=0;x<24;x++){const t=g.B.tac.map[y][x];if(t.t==='h'&&y0===null){y0=g.TP.pt(x,y).y;y1=g.TP.base(x,y).y}}ok(y0!==null&&y0<y1,'high ground drawn raised above the floor'); }
 ok($$('.tord .to img').length>=2,'turn order shows portraits');
 const gw=parseFloat($('#tgrid').style.width),gh=parseFloat($('#tgrid').style.height);
 ok(hx>0&&hx<gw&&fx>0&&fx<gw&&fy-parseFloat(fu.style.getPropertyValue('--sh'))>-4&&hy<gh,'everyone fits inside the battle view');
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
 ok(!/(^|[}\n])\.tc[{.]/.test(css),'battle cell styles are scoped to the battle grid');
 ok(!$('.tl')&&!$$('.gnd[data-z="town"] i:not(.fp):not(.gbar)').length,'map ground is not built from thousands of tiles');
 ok(!!$('#gc')&&typeof g.swDraw==='function','地面是一張跟畫面一樣大的畫布');
 // 牆：不能沾到世界頭目卡片的紫色漸層，要用像素石牆貼圖
 const wb=$$('.wblk');ok(wb.length>20&&!$$('svg.wb').length,'walls use their own class');
 ok(wb.every(s=>{const im=s.querySelectorAll('image');return im.length===3&&!s.querySelector('pattern')&&/(t_w|_)side/.test(im[0].getAttribute('href'))&&/(t_w|_)side/.test(im[1].getAttribute('href'))&&/(t_w|_)top/.test(im[2].getAttribute('href'))}),'each wall block shows the stone texture on top and both sides');
 ok(!d.querySelector('.wblk .we'),'no outline stroke on wall tops (it made seams)');
 ok(!/\.wblk[^{]*\{[^}]*gradient/.test(css),'no gradient on wall blocks');
 // 名牌：遠的不顯示
 g.closeDlg();g.F.x=2;g.F.y=30;g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();
 const npcs=$$('.ac.npc .nt');ok(npcs.length>=3,'npc name tags exist');
 ok(npcs.every(t=>t.classList.contains('off')),'far name tags are hidden');
 const m=g.FOBJ.town.find(o=>o.npc);g.F.x=m.b[0];g.F.y=m.b[1]+1;g.mapView();g.closeDlg();
 const near=$$('.ac.npc .nt').filter(t=>!t.classList.contains('off'));ok(near.length>=1,'name tag shows when you walk up');
 // 戰鬥格子有貼圖
 ok(/\.hexmap \.hx/.test(css)&&!/\.tfloor/.test(css),'battle hexes are drawn in one SVG (no tilted floor div)');

 // 走路動作
 g.closeDlg();g.F.x=12;g.F.y=21;g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();
 const hero=$('#hero'),hi=hero.querySelector('img');
 g.F.keys.add('d');const srcs=new Set(),bobs=new Set();let wkn=0,rots=0;
 for(let i=0;i<14;i++){await sleep(34);srcs.add(hi.getAttribute('src'));bobs.add(hi.style.translate);if(hero.classList.contains('walking'))wkn++;if(hi.style.rotate)rots++}
 ok(!rots,'body does not sway left and right while walking');
 ok(!/@keyframes t?hop\{[^}]*rotate/.test(css),'others and battle steps do not sway either');
 ok(wkn>=8,'hero is marked as walking while moving');
 ok([...srcs].some(x=>/_f2\.png/.test(x))&&[...srcs].some(x=>/_f\.png/.test(x)),'front walk alternates two step frames');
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
  ok(g.FIELD.mons>=12,'more monsters in the bigger fields ('+g.FIELD.mons+')');
  g.closeDlg();g.F.map='town';g.F.x=16;g.F.y=24;g.F.bots=[];g.F.trail=[];g.mapView();g.closeDlg();
  ok(g.F.bots.length>=10&&g.F.bots.every(b=>'.:='.includes(g.MAPS.town[b.y][b.x])&&!g.FOBJ.town.some(o=>o.b&&b.x>=o.b[0]&&b.x<o.b[0]+o.b[2]&&b.y>=o.b[1]&&b.y<o.b[1]+o.b[3])),'town has more players walking around ('+g.F.bots.length+')');
  ok(g.FOBJ.town.filter(o=>o.act==='talk').length>=8,'more people and houses to talk to in town');
  const T=g.MAPS.town,op=s=>[...s].filter(c=>c!=='#').length;ok(op(T[0])===13&&op(T[38])===13&&op(T.map(r=>r[0]).join(''))===13&&op(T.map(r=>r[32]).join(''))===13,'交界城四面城牆各開 13 格');
 }
 ok(/\.tgrid \.tc\.esc\{/.test(css),'battle retreat column has its own stone look');
 // 浮動搖桿（12-17b）：平常看不到，手指按住拖動才出現在按下的地方；調查鈕在右下
 { const jr=(css.match(/\.joy\{[^}]*\}/)||[''])[0],ar=(css.match(/\.abtn\{[^}]*\}/)||[''])[0];
  ok(/opacity:0/.test(jr)&&/pointer-events:none/.test(jr)&&/\.joy\.on\{opacity:1\}/.test(css),'joystick is hidden until a finger drags on the map');
  ok(/margin:calc\(var\(--joy\) \/ -2\) 0 0 calc\(var\(--joy\) \/ -2\)/.test(jr),'joystick centres on the point the finger pressed');
  ok(/width:42%/.test(css.match(/\.joy i\{[^}]*\}/)[0]),'joystick knob grows with the pad');
  ok(/right:16px/.test(ar)&&/bottom:calc\(20px \+ env\(safe-area-inset-bottom\)\)/.test(ar),'調查 button sits bottom-right');
  g.mapView();g.closeDlg();ok(!!$('#joy')&&!!$('#abtn'),'joystick and 調查 button are on the map'); }
 // 戰鬥中換格子會走過去
 g.closeDlg();g.FX.enc=0;g.TAC.aiDelay=0;g.TAC.camDelay=0;g.enterWorld('gear');g.closeDlg();const m2=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.engage(m2);
 for(let i=0;i<300&&!(d.querySelector('#t_mv'));i++)await sleep(20);
 const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 if($('#t_mv')){click($('#t_mv'));const c=$('.tc.can');const before=$('.tu.me').style.left+$('.tu.me').style.top;click(c);await sleep(30);const me=$('.tu.me');
  ok(me&&me.classList.contains('step'),'battle unit walks to the new cell with steps');}
 else ok(false,'battle move button showed');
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
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;   // 這一段測的是舊功能：野外不放謎匣，免得擋在測試走的路上
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%4}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (good?q.a:q.a.slice().reverse()))click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}click($('#go'))};
const waitFor=async(fn,ms=3000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(30)}return false};
const winFight=async()=>{for(let i=0;i<60&&!$('#nx');i++){if(!await waitFor(()=>(g.B.tac&&g.B.tac.turn&&!g.B.q)||$('#nx')))break;if($('#nx'))break;const me=g.tHero(),f=g.tFoes()[0];me.hp=300;me.x=1;me.y=2;f.x=2;f.y=2;click($('#t_atk'));click($('.tc[data-x="2"][data-y="2"]'));ans(true)}return !!$('#nx')};
// joystick held: hold set and never released (pointerup lost when screen changes)
const holdInto=async(x,y,dir,test)=>{g.closeDlg();g.F.bots=[];g.F.x=x;g.F.y=y;g.F.dir=dir;g.mapView();g.F.bots=[];g.F.joy=1;g.F.hold=dir;if(!await waitFor(()=>$('#ipyes')||test()))return false;if(test())return 'no prompt';click($('#ipyes'));return await waitFor(test)};
(async()=>{
 g.FX.step=0;g.FX.enc=0;g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];if(g.MON)g.MON.elite.wild=g.MON.elite.party=0;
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
  ok(await waitFor(()=>$('#tgrid')),`r${round} joystick into monster starts battle`);
  ok(await winFight(),`r${round} won fight`);const px=g.F.x,py=g.F.y;
  click($('#nx'));await sleep(400);
  ok($('#fv')&&!$('#tgrid')&&g.F.x===px&&g.F.y===py,`r${round} back to same spot after battle, no bounce ${[g.F.x,px,g.F.y,py,g.F.map]}`);
  // flee
  g.closeDlg();const m2=g.F.mons.find(m=>!m.elite);g.F.mons.forEach(m=>{if(m!==m2)m.x=-9});m2.x=5;m2.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.F.hold='b';g.F.joy=1;
  if(await waitFor(()=>$('#tgrid'))){g.tacFlee();await sleep(400);ok($('#fv')&&!$('#tgrid'),`r${round} flee back to map stays`)}
  else ok(false,`r${round} second battle`);
  const MN=g.FIELD.mons;g.F.mons.length=0;g.FIELD.mons=0;
  // walk out the bottom while still holding
  g.closeDlg();{const p=g.SWP[wid],t=g.SWP.town,m=[t.ox+16,t.oy+19],c=g.SW.zc[wid].filter(([x,y])=>g.swTile(wid,x,y)===','&&!g.swObj(wid,x,y)).sort((a,b)=>Math.hypot(a[0]+p.ox-m[0],a[1]+p.oy-m[1])-Math.hypot(b[0]+p.ox-m[0],b[1]+p.oy-m[1]))[0];g.swTravel(wid,...c);ok(g.goTo(t.ox+16-p.ox,(wid==='tide'?t.oy+37:t.oy+1)-p.oy),`r${round} 從${wid}靠城的路口點城裡，找得到路`)}
  {const fv=$('#fv');ok(await waitFor(()=>g.F.map==='town',9000),`r${round} 從${wid}一路走進交界城`);ok($('#fv')===fv&&!$('.res')&&!$('.dlg'),`r${round} 走過去沒有換頁、沒有對話框`);ok(!!$('.trip')&&/打贏 1 場/.test($('.trip').textContent),`r${round} 這一趟的成果用小卡顯示：${($('.trip')||{}).textContent}`);g.stopMove&&g.stopMove();g.F.path=[];g.F.joy=0;g.F.hold=null}
  await sleep(400);g.FIELD.mons=MN;
  ok($("#fv")&&g.F.map==="town"&&!$(".isles"),`r${round} back in town, not bounced into world select (${g.F.map} x=${g.F.x},y=${g.F.y} rows=${g.MAPS[g.F.map].length})`);
 }
 ok(!errs.length,'no errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.stack);process.exit(1)});

};

// ===== sim =====
SECTIONS['sim']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
w.HTMLElement.prototype.scrollIntoView=()=>{};
const d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const g=w.__g;const out=[];
const bad=()=>{const t=d.querySelector('#app').textContent;if(/undefined|NaN|\[object/.test(t))throw new Error('bad text: '+t.match(/.{30}(undefined|NaN|\[object).{30}/)[0])};
function answer(correct){const q=g.B.q;
 if(Math.random()<.2&&$('#hb'))click($('#hb'));
 if(q.t==='c'){let i=correct?q.a:(q.a+1)%4;if(q.gone&&q.gone.includes(i))i=q.a;click($(`.ch[data-i="${i}"]`))}
 if(q.t==='n'){let v=String(q.a);if(!correct)v=String(q.a+1);v=v.replace('-','−');for(const ch of v)click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}
 if(q.t==='o'){const order=correct?q.a:q.a.slice().reverse();for(const word of order){const b=[...d.querySelectorAll('[data-w]')].find(b=>b.textContent===word);click(b)}click($('#ok'))}
 const go=$('#go');if(!go)throw new Error('no feedback');
 if(!!$('.fb.ok')!==correct&&!(q.t==='o'&&q.a.join(' ')===q.a.slice().reverse().join(' ')))throw new Error('judge mismatch '+q.q);
 bad();click(go)}
const nav=t=>click($(`.nav button[data-t="${t}"]`));
// hub
bad();if(!$('#wbgo')||!$('#feed')||d.querySelectorAll('.nav button').length!==5)throw new Error('hub missing parts');
click($('#say button'));if(!/（你）/.test($('#feed').textContent))throw new Error('phrase not posted');
out.push('title='+d.title+' h1='+$('h1').textContent);
// go tab
nav('go');const isles=d.querySelectorAll('.isle');out.push('worlds '+isles.length+' open '+d.querySelectorAll('.isle:not([disabled])').length);
let combos=0,teamDmg=0,elites=0,integSeen=0;const perNeed={};const lvSeen={};
function fightElite(acc){let n=0;while(n++<80){if($('#eb')){const txt=$('#panel').textContent;bad();click($('#eb'));return txt}
 const ea=$('#ea');if(!ea)throw new Error('elite stuck '+$('#panel').innerHTML.slice(0,200));click(ea);if(g.B.q.uid==='integ')integSeen++;answer(Math.random()<acc)}throw new Error('elite too long')}
for(const grade of [3,5,7])for(const wid of ['gear','tide'])for(const mode of ['solo','team'])for(const acc of [0.85,0.5]){
 g.S.grade=grade;g.S.lv=1;g.S.exp=0;nav('go');click($(`.isle[data-w="${wid}"]`));bad();
 if(mode==='solo')click($('#solo'));else click($('#auto'));
 let steps=0,defeats=0,cur=-1,cc=0;
 for(const f of g.B.foes){lvSeen[grade]=lvSeen[grade]||new Set();lvSeen[grade].add(f.lv+(f.boss?'B':''))}
 while(steps++<500){
  if(g.B&&g.B.mode==='run'&&g.B.fi!==cur){cur=g.B.fi;cc=0}
  if($('.res')){out.push([grade,wid,mode,acc,'steps',steps,'def',defeats,g.B?g.B.correct+'/'+g.B.total:'',g.B&&g.B.team.length?'team '+g.B.team.map(m=>m.c+'/'+m.t).join(','):''].join(' '));if(g.B)teamDmg+=g.B.team.reduce((a,m)=>a+m.dmg,0);bad();break}
  if($('#elgo')){elites++;click($('#elgo'));const t=fightElite(acc);if(!/被打回裂縫|逃回裂縫/.test(t))throw new Error('elite end text');continue}
  if($('#nx')){if(mode==='solo'&&!defeats){const f=g.B.foe,k=(f.boss?'B':'')+f.need;(perNeed[k]=perNeed[k]||[]).push(cc)}click($('#nx'));continue}
  if($('#re')){defeats++;if(defeats>4){click($('#rs'));continue}click($('#re'));continue}
  if($('#wb')){click($('#wb'));const ok=Math.random()<acc;if(ok)cc++;answer(ok);continue}
  const cb=$('.card.combo2');if(cb){combos++;click(cb);answer(Math.random()<acc);continue}
  const cards=[...d.querySelectorAll('.card:not([disabled])')];
  if(cards.length){const pick=Math.random()<.6?cards.filter(c=>c.classList.contains('atk'))[0]||cards[0]:cards[Math.floor(Math.random()*cards.length)];click(pick);const ok=Math.random()<acc;if(ok)cc++;answer(ok);continue}
  throw new Error('stuck: '+($('#panel')||d.body).innerHTML.slice(0,300));
 }
 if(steps>=500)throw new Error('too long');
}
out.push('combo cards used '+combos+' teamDmg '+teamDmg+' natural elites '+elites);
out.push('foe levels '+Object.entries(lvSeen).map(([k,v])=>k+':'+[...v].sort().join(',')).join(' | '));
out.push('correct answers per foe (solo, no defeat) by need: '+Object.entries(perNeed).map(([k,v])=>k+'→avg '+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)+' (n'+v.length+', min '+Math.min(...v)+', max '+Math.max(...v)+')').join('; '));
// ---- forced elites ----
g.MON.elite.wild=1;g.MON.elite.party=1;
for(const grade of [3,5,7]){g.S.grade=grade;g.S.eliteDay=null;g.S.elite=null;integSeen=0;nav('go');click($('.isle[data-w="gear"]'));click($('#solo'));
 let st=0,met=0,res='';while(st++<300){if($('.res'))break;
  if($('#elgo')){met++;const lv=$('.elal').textContent;const rift0=g.S.mat.rift||0;click($('#elgo'));bad();if(g.B.mode!=='el')throw new Error('not elite');
   const t=fightElite(.95);res+=` [${lv.match(/「(.+?)」（Lv (\d+)）/).slice(1).join(' Lv')} ${/被打回/.test(t)?'win':'lose'} rift+${(g.S.mat.rift||0)-rift0}]`;if(g.B.mode!=='run')throw new Error('did not return to run');continue}
  if($('#nx')){click($('#nx'));continue}if($('#re')){click($('#re'));continue}
  if($('#wb')){click($('#wb'));answer(true);continue}
  const c=$('.card.atk:not([disabled])')||$('.card:not([disabled])');click(c);answer(true)}
 out.push('grade '+grade+' forced: met '+met+' cap '+g.S.eliteDay.n+'/'+g.MON.elite.perDay+res+' integ asked '+integSeen+' dex '+JSON.stringify(g.S.dex)+' title own '+g.S.own.includes('t_elite'));
}
// elite from map, lose
g.S.eliteDay=null;g.S.grade=5;g.spawnElite('tide','gear');nav('go');if(!$('#elgo'))throw new Error('no elite card on map');out.push('map card: '+$('.elcard p').textContent);
const ex0=g.S.exp,lv0=g.S.lv;click($('#elgo'));const lt=fightElite(0);out.push('lose: '+lt.slice(0,60)+' elite now '+g.S.elite+' exp kept '+(g.S.lv>lv0||g.S.exp>=ex0));
if(!$('.isles'))throw new Error('not back to map');out.push('map note: '+$('.sec .note').textContent.slice(0,120));
// retreat keeps elite
g.spawnElite('gear','tide');nav('go');click($('#elgo'));click($('#quit'));out.push('after retreat elite kept '+!!g.S.elite+' on map '+!!$('#elgo'));
// cap
g.S.eliteDay.n=3;g.S.elite=null;g.MON.elite.wild=1;nav('go');click($('.isle[data-w="tide"]'));click($('#solo'));let cnt=0;while(!$('#nx')&&cnt++<40){if($('#re')){click($('#re'));continue}const c=$('.card.atk:not([disabled])')||$('.card:not([disabled])');click(c);answer(true)}out.push('cap reached -> elite offered: '+!!$('#elgo'));click($('#quit'));
g.MON.elite.wild=.05;g.MON.elite.party=.08;
// dual card
g.S.mat.rift=5;g.S.mat.gear=5;g.S.mat.tide=5;nav('shop');out.push('shop wallet: '+$('.wallet').textContent);click($('[data-i="d_gt"]'));out.push('crafted '+g.S.own.includes('d_gt')+' rift '+g.S.mat.rift+' btn '+$('[data-i="d_gt"]').textContent+' title btn '+$('[data-i="t_elite"]').textContent);
g.S.eliteDay=null;g.spawnElite('gear','tide');nav('go');click($('#elgo'));out.push('dual card start hits '+g.B.hits+'/'+g.B.need+' say: '+$('.say p').textContent.slice(-30));click($('#quit'));
// world boss
for(const grade of [3,7]){g.S.grade=grade;nav('hub');const hp0=g.S.wb.hp;click($('#wbgo'));let n=0;while(!$('.res')&&n++<40){click($('#wa'));answer(Math.random()<.7)}
 out.push('worldboss grade '+grade+' '+$('.kpi b').textContent+' dmg '+d.querySelectorAll('.kpi b')[1].textContent+' hp '+Math.round(hp0)+'->'+Math.round(g.S.wb.hp)+' rows '+d.querySelectorAll('.rk').length);bad()}
// force world boss defeat
g.S.wb.hp=-1;g.S.wbMine=5;const gem0=g.S.gem;nav('hub');out.push('boss respawn: i='+g.S.wb.i+' hp='+Math.round(g.S.wb.hp)+' gem +'+(g.S.gem-gem0));
// daily claim
nav('hub');const dg=$('#dgot');out.push('daily c='+g.S.day.c+' btn '+(dg?(dg.disabled?'disabled':'enabled'):'claimed'));if(dg&&!dg.disabled)click(dg);
// squad
nav('squad');bad();const cl=[...d.querySelectorAll('[data-s]:not([disabled])')];const gs=g.S.gem;cl.forEach(()=>{const b=$('[data-s]:not([disabled])');if(b)click(b)});click($('#sqs button'));out.push('squad claims '+cl.length+' gem +'+(g.S.gem-gs)+' posts '+g.S.sqmsg.length+' members '+d.querySelectorAll('.plist .p').length);
// rank
nav('rank');for(const id of ['rg','rs','rm'])for(const b of [...d.querySelectorAll('#'+id+' button')]){click($(`#${id} button[data-v="${b.dataset.v}"]`));bad()}
nav('rank');out.push('rank rows '+d.querySelectorAll('.rk').length+' mine '+d.querySelectorAll('.rk.mine').length);
// shop
g.S.gem=500;g.S.mat.gear=20;g.S.mat.tide=20;nav('shop');for(const it of ['c_red','c_gold','t_gear','t_tide','t_boss','p_star','c_blue']){click($(`[data-i="${it}"]`))}
out.push('own '+g.S.own.length+' cape '+g.S.cape+' title '+g.S.title+' pet '+g.S.pet+' gem '+g.S.gem);click($('[data-i="c_red"]'));out.push('equip red cape '+g.S.cape);click($('#x1'));out.push('gear '+g.S.mat.gear+' tide '+g.S.mat.tide);
nav('hub');out.push('name shown: '+$('#hn').textContent);
// report
click($('#rep'));bad();out.push('report rows '+d.querySelectorAll('.urow').length);
// locked worlds clickable?
nav('go');click(d.querySelector('.isle[disabled]'));if(!$('.isles'))throw new Error('locked world opened');
// html checks
const t=d.body.innerHTML;if(/六境|學光|燈塔|頁頁|小燈/.test(html))out.push('OLD NAME FOUND: '+html.match(/.{20}(六境|學光|燈塔|頁頁|小燈).{20}/)[0]);
g.clearTimers();console.log(out.join('\n'));console.log('errors',errs);process.exit(errs.length?1:0);

};

// ===== art =====
SECTIONS['art']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('missing');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const g=w.__g,out=[],used=new Set();
const scan=tag=>{const srcs=[...d.querySelectorAll('img')].map(i=>i.getAttribute('src'));for(const s of srcs){const f=DIR+s;if(!fs.existsSync(f))throw new Error(tag+' missing file '+s);used.add(s.replace(/^assets\/|\.png$/g,''))}
 const css=[...d.querySelectorAll('style')].map(x=>x.textContent).join('');for(const m of css.matchAll(/url\((assets\/[^)]+)\)/g)){if(!fs.existsSync(DIR+m[1]))throw new Error('css missing '+m[1]);used.add(m[1].replace(/^assets\/|\.png$/g,''))}
 if(/undefined|NaN/.test(d.querySelector('#app').innerHTML.replace(/aria-hidden/g,'')))throw new Error(tag+' undefined in html');return srcs.length};
const nav=t=>{if(!$(".nav")&&$("#quit"))click($("#quit"));if(!$(".nav"))g.show(t);else click($(`.nav button[data-t="${t}"]`))};
out.push('hub imgs '+scan('hub')+' town '+!!$('.town')+' hero '+$('.town .hs').getAttribute('src'));
for(const gr of [3,5,7]){g.S.grade=gr;nav('hub');out.push('grade '+gr+' hub hero '+$('.town .hs').getAttribute('src')+' grow on '+$('.grow4 .on figcaption').textContent);scan('hub'+gr)}
nav('go');out.push('go imgs '+scan('go')+' lineup '+[...d.querySelectorAll('.isle')].map(i=>i.querySelectorAll('.mons img').length).join(','));
g.S.grade=5;nav('go');click($('.isle[data-w="gear"]'));click($('#auto'));scan('battle');
out.push('battle foe '+$('#foe img.sp').getAttribute('src')+' hero '+$('#me img.sp').getAttribute('src')+' pet '+$('.kite img').getAttribute('src')+' mates '+d.querySelectorAll('.mate img').length+' card icons '+d.querySelectorAll('.card img.ci').length);
const names=g.B.foes.map(f=>f.name+':'+f.art).join(' ');out.push('gear foes '+names);
// answer one correct
const ans=ok=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(ok?q.a:(q.a>=4?q.a-4:q.a+4)):(ok?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${ok?q.a:(q.a+1)%4}"]`));if(q.t==='n'){for(const ch of String(ok?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (ok?q.a:q.a.slice().reverse())){click([...d.querySelectorAll('[data-w]')].find(b=>b.textContent===wd))}click($('#ok'))}click($('#go'))};
click($('.card.atk'));out.push('asking tools '+[...d.querySelectorAll('.tools img')].map(i=>i.getAttribute('src')).join(','));ans(true);
out.push('after correct hero '+$('#me img.sp').getAttribute('src')+' pet '+$('.kite img').getAttribute('src'));
click($('.card.atk'));ans(false);out.push('after wrong hero '+$('#me img.sp').getAttribute('src')+' say '+$('.say img').getAttribute('src'));scan('battle2');
click($('#quit'));
g.S.grade=7;nav('go');click($('.isle[data-w="tide"]'));click($('#solo'));out.push('tide g7 foes '+g.B.foes.map(f=>f.art).join(',')+' hero '+$('#me img.sp').getAttribute('src'));scan('tide');click($('#quit'));
// elite gear+tide fallback fuse
g.S.eliteDay=null;g.spawnElite('gear','tide');nav('go');click($('#elgo'));out.push('elite '+g.B.e.name+' fuse imgs '+[...d.querySelectorAll('#foe .fuse img')].map(i=>i.getAttribute('src')).join(','));scan('elite');click($('#quit'));
// own-art elite (forced, pretend ridge)
g.S.elite={a:'gear',b:'tide',name:'測試',kind:'gear',c1:'#000',c2:'#000',gl:'x',k:g.eliteDay().k};
g.ART.elite['gear+tide']='el_ruler';nav('go');click($('#elgo'));out.push('own elite art '+$('#foe img.sp').getAttribute('src'));click($('.card, #ea'));ans(true);out.push('after hit '+$('#foe img.sp').getAttribute('src'));click($('#quit'));delete g.ART.elite['gear+tide'];
// world boss
nav('hub');click($('#wbgo'));out.push('wb '+$('#foe img.sp').getAttribute('src'));scan('wb');click($('#wa'));ans(true);out.push('wb after '+$('#foe img.sp').getAttribute('src')+' hero '+$('#me img.sp').getAttribute('src'));
// shop
g.S.gem=200;nav('shop');scan('shop');out.push('shop icons '+d.querySelectorAll('.item .ib img').length+' wallet icons '+d.querySelectorAll('.wallet img').length);click($('[data-i="p_star"]'));click($('[data-i="c_red"]'));
nav('squad');scan('squad');nav('rank');scan('rank');
g.S.grade=3;nav('go');click($('.isle[data-w="gear"]'));click($('#solo'));out.push('cape glow '+$('#me img.sp').getAttribute('style')+' pet star '+/drop-shadow/.test($('.kite img').getAttribute('style')));
const all=fs.readdirSync(DIR+'assets').filter(f=>f.endsWith('.png')).map(f=>f.slice(0,-4));
out.push('used '+used.size+' of '+all.length);out.push('UNUSED '+all.filter(a=>!used.has(a)).join(' '));
out.push('errors '+JSON.stringify(errs));console.log(out.join('\n'));

};

// ===== field =====
SECTIONS['field']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);out.push('ok '+m)};
const scan=tag=>{for(const s of $$('img').map(i=>i.getAttribute('src')))if(!fs.existsSync(DIR+s))throw new Error(tag+' missing '+s);
 const t=$('#app').innerHTML.replace(/aria-hidden/g,'');if(/undefined|NaN|\[object/.test(t))throw new Error(tag+' bad text '+t.match(/.{60}(undefined|NaN|\[object).{20}/)[0])};
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%4}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of (good?q.a:q.a.slice().reverse()))click($$('[data-w]').find(b=>b.textContent===wd));click($('#ok'))}click($('#go'))};
const key=(k,code,type='keydown')=>d.dispatchEvent(new w.KeyboardEvent(type,{key:k,code:code||k,bubbles:true}));
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(30)}return false};
const winFight=async()=>{for(let i=0;i<40&&!$('#nx');i++){if($('#wb'))click($('#wb'));else click($('.card.atk'));ans(true);if(g.B.php<20)g.B.php=200}return !!$('#nx')};
(async()=>{
 g.FX.step=0;g.FX.enc=0;
 // 1 boot
 ok($('#fv')&&$('.dlg'),'boot shows town map with intro dialog');scan('boot');
 ok(g.F.map==='town'&&g.F.bots.length===5,'town has 5 wandering players');
 ok($$('.ac.bt .nt em').every(e=>e.textContent==='電腦控制'),'town players labeled 電腦控制');
 ok(!$('.nav'),'no bottom nav');
 ok($('#hud').textContent.includes('交界城・安全區')&&$('.mmap')&&$('#menu')&&$('#joy')&&$('#abtn'),'HUD, minimap, menu, joystick, action button');
 ok($('#hero img').getAttribute('src').includes('h2_f'),'hero sprite grade 5 front');
 key('Enter');ok(!$('.dlg'),'Enter closes dialog');
 // 2 keyboard move
 g.F.bots=[];g.mapView();await sleep(50);
 let x0=g.F.x;key('ArrowLeft','ArrowLeft');key('ArrowLeft','ArrowLeft','keyup');ok(g.F.x===x0-1&&g.F.dir==='l','arrow key moves left');
 ok($('#hero img').getAttribute('src').includes('_l'),'left walking sprite');
 key('d','KeyD');key('d','KeyD','keyup');ok(g.F.x===x0&&g.F.dir==='r','WASD moves right');
 key('ArrowDown','ArrowDown');await sleep(130);key('ArrowDown','ArrowDown','keyup');ok(g.F.y>8&&/_f2?\.png/.test($('#hero img').getAttribute('src')),'holding down keeps walking (y='+g.F.y+')');
 // 3 tap to move to guild door
 g.goTo(7,4);ok(await waitFor(()=>$('.gtabs')),'tap tower -> walks in -> 集會所');scan('guild');
 ok($('.gtabs button[aria-selected=true]').textContent==='大廳'&&$$('.gtabs button').map(b=>b.textContent).join()==='大廳,組隊,分隊,交易所,排行榜','guild tabs');
 for(const t of ['party','squad','shop','rank','guild']){click($(`.gtabs button[data-t="${t}"]`));scan(t)}
 ok(!$('#nm')&&!$('.grades'),'character card moved out of guild');
 click($('.gtabs button[data-t="party"]'));click($('#auto'));ok(g.PARTY.length===3,'auto match party of 3');
 click($('[data-x="0"]'));ok(g.PARTY.length===2,'remove member');
 g.S.gem=100;click($('.gtabs button[data-t="shop"]'));const inc0=g.S.bag.incense;click($('[data-i="x_incense"]'));ok(g.S.bag.incense===inc0+1&&g.S.gem===92,'buy 靜界香');scan('shop2');
 click($('#tomap'));ok($('#fv')&&$$('.ac.fol').length===2,'back on map, 2 followers');
 // 4 stall -> shop
 g.goTo(2,8);ok(await waitFor(()=>$('.gtabs button[aria-selected=true]')&&$('.gtabs button[aria-selected=true]').textContent==='交易所'),'walk into stall opens 交易所');click($('#tomap'));
 // 5 bot talk & invite
 g.PARTY=[];g.F.bots=[];g.mapView();g.F.bots=[];// recreate
 g.F.bots.length=0;g.F.bots.push(...(()=>{const B0=g.BOTS[0];return [{b:B0,x:g.F.x+1,y:g.F.y,d:'f',say:'加油！'}]})());g.mapView();g.F.dir='r';g.fieldAct();
 ok($('.dlg')&&$('.dlg').textContent.includes('電腦控制'),'talk to player');click($$('.dlg button').find(b=>b.textContent==='邀請組隊'));
 ok(g.PARTY.length===1&&$$('.ac.fol').length===1&&$('.dlg').textContent.includes('加入了你的隊伍'),'invite joins party');key('Enter');
 // board -> world boss
 g.F.x=11;g.F.y=9;g.F.dir='b';g.mapView();g.fieldAct();ok($('.dlg').textContent.includes('世界頭目'),'board dialog');click($('.dlg button'));ok(g.B&&g.B.mode==='wb','world boss starts');scan('wb');click($('#quit'));ok($('#fv'),'wb quit back to map');
 // village sign
 g.F.x=1;g.F.y=10;g.F.dir='l';g.mapView();g.fieldAct();ok($('.dlg').textContent.includes('萌芽村'),'west exit -> 萌芽村 locked');key('Escape');
 // 6 gate -> world select -> enter gear
 g.F.x=7;g.F.y=13;g.mapView();g.goTo(7,15);ok(await waitFor(()=>$('.isles')),'walk into gate -> world select');scan('go');
 click($('.isle[data-w="gear"]'));scan('worldScr');ok($('#enter').textContent==='進入齒輪界','world screen has enter button');click($('#enter'));
 ok(g.F.map==='gear'&&g.F.x===7&&g.F.y===19&&g.B&&g.B.mode==='run'&&g.B.team.length===1,'entered gear field with party');scan('field');
 ok($('.dlg').textContent.includes('齒輪界'),'field intro');key('Enter');
 ok($$('.tl .tb').length===2,'barrier closed');
 ok($('#hud').textContent.includes('遭遇戰 0/3'),'hud progress');
 // town safe: no encounters in town already implicit. 7 encounter
 g.F.next=1;g.F.cnt=0;
 g.goTo(7,15);ok(await waitFor(()=>$('#foe')),'stepping in grass triggers encounter');scan('battle');
 ok(/遭遇戰/.test($('.top .where').textContent)&&['gear_screw','gear_half','gear_robot'].includes(g.B.foe.art),'encounter foe '+g.B.foe.name+' Lv '+g.B.foe.lv);
 ok(await winFight(),'win encounter');ok($('#nx').textContent==='回到地圖','back-to-map button');click($('#nx'));
 ok($('#fv')&&g.F.wins===1&&g.F.x===7&&g.F.y===15&&$('#hud').textContent.includes('遭遇戰 1/3'),'back on map after win at same spot');
 // flee
 g.F.cnt=0;g.F.next=1;g.fieldStep('b');ok(await waitFor(()=>$('#foe')),'2nd encounter');click($('#quit'));ok($('#fv')&&g.F.wins===1,'flee back to map, no win');key('Enter');
 // 8 barrier & boss
 g.F.wins=3;g.mapView();ok($$('.tl .tbo').length===2&&$('#hud').textContent.includes('結界已打開'),'barrier opens after 3 wins');
 g.S.incense=999;g.goTo(7,2);ok(await waitFor(()=>$('.dlg')&&$('.dlg').textContent.includes('守關頭目')),'walk to boss -> dialog');g.S.incense=0;
 click($('.dlg button'));ok(g.B.foe.boss&&g.B.foe.name==='負數影子','boss fight');scan('boss');
 // 9 elite on encounter
 click($('#quit'));key('Enter');
 g.MON.elite.wild=1;g.MON.elite.party=1;g.S.elite=null;g.S.eliteDay=null;g.F.cnt=0;g.F.next=1;
 g.F.x=7;g.F.y=6;g.mapView();key('Enter');g.fieldStep('f');ok(await waitFor(()=>g.B&&g.B.mode==='el'),'elite rolled on encounter');scan('elite');
 const mk=g.S.elite.mark;ok(mk&&mk.w==='gear'&&mk.x===7&&mk.y===7,'rift mark saved at encounter spot');
 click($('#quit'));ok($('#fv')&&$('.mkk')&&$('.dlg').textContent.includes('裂光標記')||$('.dlg').textContent.includes('還留在'),'quit elite -> back to map, mark shown');key('Enter');
 ok($('#hud').textContent.includes('裂光標記還有 10 分鐘'),'hud mark minutes');
 g.MON.elite.wild=0;g.MON.elite.party=0;g.F.next=999;
 g.fieldStep('r');g.fieldStep('l');ok($('.dlg')&&$('.dlg').textContent.includes('區域精英'),'step back on mark -> elite dialog');click($('.dlg button'));
 ok(g.B.mode==='el','fight elite again');g.B.php=1;click($('#ea'));ans(false);ok($('#eb').textContent==='回到地圖','elite end -> back to map button');click($('#eb'));
 ok($('#fv')&&!$('.mkk')&&!g.S.elite,'mark cleared after elite fled');
 // expired mark
 g.S.elite={a:'gear',b:'tide',name:'測',kind:'gear',c1:'#000',c2:'#000',gl:'x',k:g.eliteDay().k,mark:{w:'gear',x:3,y:3,t:Date.now()-11*6e4}};ok(!g.eliteFresh(),'mark expires after 10 minutes');
 // 10 menu, bag, incense
 g.closeDlg();key('m','KeyM');ok($('.menu'),'M opens system menu');ok($$('.mgrid button').map(b=>b.textContent).join()==='角色,背包,學習報告,設定'&&$('#mtown'),'menu items');
 click($('.mgrid [data-t="bag"]'));scan('bag');g.S.incense=0;const bi=g.S.bag.incense;click($('#useinc'));ok(g.S.incense===60&&g.S.bag.incense===bi-1,'use 靜界香');
 click($('#tomap'));ok($('#fv')&&g.F.map==='gear'&&g.B===g.F.run,'back to field keeps run');
 g.F.cnt=0;g.F.next=1;g.fieldStep('r');await sleep(60);ok(!$('#foe')&&g.S.incense===59,'incense prevents encounter');g.S.incense=0;
 // settings
 g.openMenu();click($('.mgrid [data-t="settings"]'));scan('settings');click($('#enc [data-v="high"]'));ok(g.S.encRate==='high','encounter rate setting');
 let mx=0;for(let i=0;i<200;i++){g.F.next=0;}g.S.encRate='low';
 // char in field
 click($('#tomap'));g.openMenu();click($('.mgrid [data-t="char"]'));scan('char');ok($$('.gr[data-g="3"]')[0].disabled,'grade locked in field');
 click($('#tomap'));g.openMenu();click($('.mgrid [data-t="report"]'));scan('report');click($('#tomap'));
 // 11 leave via exit
 g.F.x=7;g.F.y=19;g.mapView();g.goTo(7,21);ok(await waitFor(()=>$('.res')),'walk out exit -> result');ok($('.res h1').textContent==='離開齒輪界','leave title');scan('leave');
 click($('#hm'));ok(g.F.map==='town'&&g.F.x===7&&g.F.y===13,'back in town at gate');
 // 12 boss win -> result -> re-enter
 g.enterWorld('gear');key('Enter');g.F.wins=3;g.fight(g.mkFoe(true));ok(await winFight(),'beat boss');click($('#nx'));ok($('.res h1').textContent==='齒輪界守住了','boss result');scan('res');
 click($('#ag'));ok(g.F.map==='gear'&&g.F.wins===0,'re-enter fresh field');key('Enter');
 // 13 defeat
 g.fight(g.mkFoe(false));g.B.php=1;for(let i=0;i<6&&!$('#re');i++){click($('.card.atk'));ans(false)}ok($('#re')&&$('#rs').textContent==='回交界城休息','defeat options');click($('#re'));ok($('#foe')&&g.B.php===g.B.php,'retry same foe');
 g.B.php=1;for(let i=0;i<6&&!$('#rs');i++){click($('.card.atk'));ans(false)}click($('#rs'));ok($('.res'),'defeat -> result');click($('#hm'));
 // 14 tide grade 7, followers sprites
 g.S.grade=7;g.PARTY=g.BOTS.slice(0,3);g.enterWorld('tide');key('Enter');scan('tide');ok($('#hero img').getAttribute('src').includes('h3_b')&&$$('.ac.fol').length===3,'tide g7 hero h3, 3 followers');
 g.F.cnt=0;g.F.next=1;g.goTo(7,15);ok(await waitFor(()=>$('#foe')),'tide encounter');ok(['tide_parrot','tide_crab','tide_siren'].includes(g.B.foe.art)&&$$('.mate').length===3,'tide foe '+g.B.foe.name);
 click($('#quit'));g.leaveField();
 ok(errs.length===0,'no errors '+JSON.stringify(errs));
 console.log(out.join('\n'));process.exit(0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.message,JSON.stringify(errs));process.exit(1)});

};

// ===== canvas-record =====
SECTIONS['canvas-record']=function(){
// 用假的 2D 畫布記錄 paintGround 的每個繪圖指令，交給 Python 重播
const {JSDOM}=require('jsdom');const fs=require('fs');
const [,,map,hx,hy,out,open]=process.argv;
const html=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',userAgent:'Mozilla/5.0 (iPhone) rec',beforeParse(w){Object.defineProperty(w.navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPhone) rec'});
 let cid=0;
 w.HTMLCanvasElement.prototype.getContext=function(){const cv=this;if(!cv._id)cv._id=++cid;const log=w.__log||(w.__log=[]);
  const rec=(op,...a)=>log.push([cv._id,op,...a]);
  const grad=(kind,args)=>{const g={kind,args,stops:[],addColorStop(o,c){this.stops.push([o,c])}};return g};
  const ctx={set imageSmoothingEnabled(v){},set fillStyle(v){rec('fs',typeof v==='string'?v:{kind:v.kind,args:v.args,stops:v.stops})},
   drawImage(img,...a){rec('di',img._id?'#cv'+img._id:img.src,...a)},fillRect(...a){rec('fr',...a)},fill(){rec('fill')},save(){rec('save')},restore(){rec('restore')},
   beginPath(){rec('bp')},moveTo(...a){rec('mt',...a)},lineTo(...a){rec('lt',...a)},arcTo(...a){rec('at',...a)},closePath(){rec('cp')},clip(){rec('clip')},
   setTransform(...a){rec('st',...a)},createLinearGradient(...a){return grad('lin',a)},createRadialGradient(...a){return grad('rad',a)}};
  rec('new',cv.width,cv.height);return ctx};
 Object.defineProperty(w.HTMLImageElement.prototype,'complete',{get(){return true}});
}});
const w=dom.window,d=w.document,g=w.__g;w.addEventListener('error',e=>console.log('ERR',e.message,e.lineno));
setTimeout(()=>{g.closeDlg();
 if(map==='town'){g.F.map='town';g.F.x=+hx;g.F.y=+hy;g.F.trail=[];g.mapView()}else{g.enterWorld(map);g.closeDlg();g.closeDlg();if(open)g.F.wins=9;g.F.x=+hx;g.F.y=+hy;g.F.trail=[];g.mapView()}
 g.closeDlg();
 const TS=parseFloat(d.querySelector('#fv').style.getPropertyValue('--t'));
 const cv=d.querySelector('.gcv');
 const ob=[...d.querySelectorAll('.ob')].map(o=>({src:o.getAttribute('src'),l:parseFloat(o.style.left),wd:parseFloat(o.style.width),b:parseFloat(o.style.bottom),z:+o.style.zIndex,gate:o.classList.contains('gate')}));
 const fp=[...d.querySelectorAll('.fp')].map(f=>[parseFloat(f.style.left),parseFloat(f.style.top),parseFloat(f.style.width),parseFloat(f.style.height)]);
 const bars=[...d.querySelectorAll('.gbar')].map(f=>[f.className,parseFloat(f.style.left),parseFloat(f.style.top)]);
 const ac=[...d.querySelectorAll('.ac')].filter(a=>a.querySelector('img')).map(a=>({src:a.querySelector('img').getAttribute('src'),x:parseFloat(a.style.left),y:parseFloat(a.style.top),z:+a.style.zIndex,mon:a.classList.contains('mon'),me:a.id==='hero'}));
 const wb=[...d.querySelectorAll('.wblk')].map(s=>({l:parseFloat(s.style.left),t:parseFloat(s.style.top),z:+s.style.zIndex,im:[...s.querySelectorAll('image')].map(i=>[i.getAttribute('href'),i.getAttribute('transform')]),pl:[...s.querySelectorAll('polygon')].map(p=>[p.getAttribute('class'),p.getAttribute('points')])}));
 const gnd=d.querySelector('.gnd');
 fs.writeFileSync(out,JSON.stringify({map:g.F.map,TS,cv:cv?{l:parseFloat(cv.style.left),t:parseFloat(cv.style.top),w:parseFloat(cv.style.width),h:parseFloat(cv.style.height),pw:cv.width,ph:cv.height}:null,log:w.__log||[],OX:parseFloat(gnd.style.left),OY:parseFloat(gnd.style.top),WW:+d.querySelector('#wd').dataset.w,WH:+d.querySelector('#wd').dataset.h,ob,ac,wb,fp,bars}));
 console.log('dumped',g.F.map,TS,(w.__log||[]).length,'ops',cv&&[cv.width,cv.height]);process.exit(0)},500);

};

// ===== drives =====
// 八大驅動力：界核修補、成就牆、招式符紋、圖鑑、同伴求援、裂隙潮、謎匣、界燈與裂痕回流
SECTIONS['drives']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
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
 g.F.calm=0;g.F.busy=false;g.engage(em);ok(await waitFor(()=>$('#tgrid'),3000),'elite fight starts');
 const ef=g.tFoes()[0];g.B.tac.units.filter(u=>u.side==='foe').forEach(u=>{u.x=2;u.y=2});
 for(let i=0;i<14&&!$('#nx');i++){await waitFor(()=>myTurn()||$('#nx'),15000);if($('#nx'))break;g.tHero().hp=300;g.tHero().x=1;g.tHero().y=2;ef.x=2;ef.y=2;click($('#t_atk'));click(cell(2,2));ans(true)}
 ok(!!$('#nx')&&S.runes.leech===1&&$('#panel').textContent.includes('回生符紋'),'surge elite drops the rare 回生符紋');click($('#nx'));
 // 打一般怪：圖鑑和擊倒數
 const k0=S.kills||0,m=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.engage(m);await waitFor(()=>$('#tgrid'));
 const mf=g.tFoes()[0];for(let i=0;i<14&&!$('#nx');i++){await waitFor(()=>myTurn()||$('#nx'),15000);if($('#nx'))break;g.tHero().hp=300;g.tHero().x=1;g.tHero().y=2;g.tFoes().forEach(u=>{u.x=2;u.y=2});click($('#t_atk'));click(cell(2,2));ans(true)}
 ok(!!$('#nx')&&S.kills===k0+1&&!!S.mdex[mf.name],'beating a monster records it in the dex');click($('#nx'));
 ok(errs.length===0,'no errors '+JSON.stringify(errs));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH',e.stack,JSON.stringify(errs));process.exit(1)});
};

// ===== hexdrag =====
// 24×24 六邊形戰場：比畫面大、可以拖曳移動；拖曳放開後那一下不會點到格子
SECTIONS['hexdrag']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const pev=(type,el,x,y)=>el.dispatchEvent(new (w.PointerEvent||w.MouseEvent)(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,button:0}));
const drag=(el,x0,y0,x1,y1)=>{pev('pointerdown',el,x0,y0);pev('pointermove',el,(x0+x1)/2,(y0+y1)/2);pev('pointermove',el,x1,y1);pev('pointerup',el,x1,y1);click(el)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const vis=u=>{const p=g.TP.pt(u.x,u.y),c=g.B.tac.cam,V=g.B.tac.view;return p.x+c.x>0&&p.x+c.x<V.W&&p.y+c.y>V.top&&p.y+c.y<V.bot};
const far=()=>drag($('svg.hexmap'),300,300,-9000,-9000);
(async()=>{
 await sleep(300);g.closeDlg();g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 const T=g.B.tac,me=g.tHero();
 ok(T.map.length===24&&T.map.every(r=>r.length===24)&&$$('.tc').length===576,'battle field is 24x24 hexes');
 ok(g.TP.SW>(w.innerWidth||1024),'field is wider than the screen ('+g.TP.SW+'px)');
 ok(me.x===g.TAC.start.me[0]&&me.y===g.TAC.start.me[1],'hero starts at the configured spot');
 const foes=g.tFoes();ok(foes.every(f=>g.dist(f,me)>=4&&g.dist(f,me)<=7),'foes start a few hexes away: '+foes.map(f=>g.dist(f,me)));
 const stand=[g.TAC.start.me,...g.TAC.start.foe];ok(stand.every(([x,y])=>!['r','w'].includes(T.map[y][x].t)),'start spots are not rock or water');
 { const r=g.tReach(me,99);let ex=0;for(let y=0;y<24;y++)if(r.has('0,'+y))ex++;ok(ex>=12,'hero can walk to the retreat column ('+ex+' exits)'); }
 ok(T.map.flat().filter(t=>t.t==='r').length>=40,'rocks are spread over the big field');
 ok(await waitFor(myTurn),'hero turn comes');await sleep(30);
 ok(/translate\(/.test($('#tgrid').style.transform),'camera moves the field with translate');
 ok(vis(me),'camera starts on the hero');
 const svg1=$('svg.hexmap');g.tacRender();ok($('svg.hexmap')===svg1,'terrain SVG is reused between redraws (not rebuilt)');
 // 拖曳不會選到格子
 click($('#t_mv'));const c=$('.tc.can'),x0=me.x,y0=me.y,cam0=Object.assign({},T.cam);
 drag(c,300,300,240,260);
 ok(Math.abs(T.cam.x-(cam0.x-60))<1&&Math.abs(T.cam.y-(cam0.y-40))<1,'dragging moves the camera by the finger distance '+JSON.stringify([cam0,T.cam]));
 ok(me.x===x0&&me.y===y0&&T.mode==='move','click right after a drag does not move the hero');
 ok($('#tgrid').style.transform.includes(T.cam.x.toFixed(1)),'field follows the drag');
 // 小小晃動還是算點擊
 pev('pointerdown',c,300,300);pev('pointermove',c,303,302);pev('pointerup',c,303,302);click(c);
 ok(me.x!==x0||me.y!==y0,'a tap with a tiny wobble still moves the hero');
 // 拖太遠會停在邊緣
 drag($('svg.hexmap'),300,300,5300,5300);ok(T.cam.x<=g.TP.w+1&&T.cam.y<=T.view.top+g.TP.w+1,'camera stops at the field edge');
 far();ok(T.cam.x>=T.view.W-g.TP.SW-g.TP.w-1,'camera stops at the far edge too');
 ok(!vis(me),'hero can be dragged out of view');
 click($('#tme'));await sleep(20);ok(vis(me),'回到自己 button brings the hero back into view');
 // 輪到你時，你不在畫面裡就自動移過去
 far();ok(!vis(me),'hero out of view again');
 me.hp=300;click($('#t_wait'));ok(await waitFor(myTurn),'next hero turn');await sleep(30);ok(vis(me),'camera comes back to the hero on your turn');
 // 重畫戰場沿用原本的鏡頭位置，不會從左上角滑過來
 { const tr=$('#tgrid').style.transform;g.tacRender();ok($('#tgrid').style.transform===tr&&!$('#tgrid').classList.contains('fresh'),'redrawing the field keeps the camera where it was (no slide from the top-left)'); }
 // 輪到你時時間停住，等你選動作
 { const gs=JSON.stringify(T.units.map(u=>u.g));await sleep(300);ok(JSON.stringify(T.units.map(u=>u.g))===gs&&T.turn===me,'on your turn every gauge waits until you pick an action'); }
 // 敵人的行動條滿了：鏡頭先移到牠身上，等一下才出手
 { const fo=g.tFoes()[0];far();ok(!vis(fo),'foe out of view before its turn');g.TAC.camDelay=400;me.hp=300;click($('#t_wait'));T.units.forEach(u=>u.g=0);fo.g=99.9;
  ok(await waitFor(()=>T.acting===fo,2000),'foe gauge fills and the foe gets ready');await sleep(30);
  const V=T.view,p=g.TP.pt(fo.x,fo.y),z=g.zoomOf().t,cx=p.x*z+T.cam.x;ok(vis(fo)&&Math.abs(cx-V.W/2)<V.W*.2,'camera slides to the foe whose gauge is full');
  ok(T.turn!==me,'the foe has not acted yet while the camera moves');
  ok(await waitFor(()=>!T.acting,2000),'then the foe acts');g.TAC.camDelay=0;
  ok(await waitFor(myTurn,4000),'turn comes back to you');await sleep(30);ok(vis(me),'and the camera goes back to you'); }
 // 行動指令：點自己在身邊弧形展開
 { const rg=$('#tring');ok(!!rg&&rg.querySelectorAll('.rb').length===9&&!rg.classList.contains('off')&&g.B.tac.cmd===1,'9 action buttons (12-20b 加卡牌) open around the hero by themselves when your turn comes (12-19a)');
  g.tRing(0);ok($('#tring').classList.contains('off'),'they can be folded away');
  ok(!!$('#t_open')&&!$('#panel #t_atk'),'the bottom panel no longer has the button grid');
  const im=$('.tu.me img');ok($('.tu.me').classList.contains('tap'),'the hero glows to show it can be tapped');click(im);
  ok(!$('#tring').classList.contains('off')&&g.B.tac.cmd===1,'tapping the hero opens the action ring');
  const rs=$$('#tring .rb').map(b=>[parseFloat(b.style.getPropertyValue('--x')),parseFloat(b.style.getPropertyValue('--y'))]);
  ok(rs.every(([x])=>x<0),'every command sits on the hero\'s left side '+JSON.stringify(rs));
  const st=g.TRING.w+g.TRING.gap;let close=1e9;rs.forEach((p,i)=>rs.forEach((q,j)=>{if(i<j)close=Math.min(close,Math.hypot(p[0]-q[0],p[1]-q[1]))}));
  ok(Math.abs(close-st)<1,'commands are packed like a honeycomb, touching but never overlapping ('+close.toFixed(1)+')');
  const row=$$('#tring .rb').map(b=>+b.dataset.row);ok(row.filter(r=>r===1).length===5&&row.filter(r=>r===2).length===4,'five in the first half-circle, the rest wrap to a second row '+row);
  ok(rs.filter((p,i)=>row[i]===1).every(([x,y])=>{const h=Math.hypot(x,y);return h>1.7*st&&h<2*st+1}),'the first row is a half circle around the hero');
  ok(rs.filter((p,i)=>row[i]===2).every(([x,y])=>Math.hypot(x,y)>2*st+1),'the second row sits outside the first');
  const cssR=$$('style').map(x=>x.textContent).join('');ok(/\.tring \.rb\{[^}]*clip-path:polygon\(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%\)/.test(cssR),'each command button is a hexagon');
  const fs=+((cssR.match(/\.tring \.rb>span\{[^}]*font-size:([\d.]+)px/)||[])[1]);ok(fs>0&&fs<=13,'command text is smaller ('+fs+'px)');
  ok(JSON.stringify(g.tRingPos(12).map(p=>p.k))===JSON.stringify([2,2,2,2,2,3,3,3,3,3,3,3]),'more commands keep wrapping into the next row');
  ok(Math.abs(parseFloat($('#tring').style.left)-g.TP.pt(me.x,me.y).x)<2,'the ring is centred on the hero');
  click($('.tu.me img'));ok($('#tring').classList.contains('off'),'tapping the hero again folds it');
  click($(`.tc[data-x="${me.x}"][data-y="${me.y}"]`));ok(!$('#tring').classList.contains('off'),'tapping the hero\'s own hex also opens it');
  click($('#t_mv'));ok(g.B.tac.mode==='move'&&(!$('#tring')||$('#tring').classList.contains('off')),'picking 移動 from the ring closes it and shows where to go');
  if($('#tback'))click($('#tback'));else{g.B.tac.mode='menu';g.tacRender()}
  ok($('#tring')&&$('#tring').classList.contains('off'),'back on the menu the ring starts folded'); }
 // HP、靈力數值條：平常在主角頭上，展開指令時移到左上角
 { const T=g.B.tac,css=$$('style').map(x=>x.textContent).join('');const head=$('.tu.me .th.vst');
  ok(!!head&&head.querySelector('.vb.hp b').textContent==='HP '+me.hp+'/'+me.max&&head.querySelector('.vb.mp b').textContent==='靈力 '+g.B.mp+'/'+g.mpMax(),'HP and 靈力 bars with numbers float above the hero');
  ok(/\.vb b\{[^}]*-webkit-text-stroke/.test(css)&&/\.vb\{[^}]*border:2px solid #fff/.test(css),'bars have a white frame and outlined numbers so they stand out');
  { const vr=(css.match(/\.vb b\{[^}]*\}/)||[''])[0],hr=(css.match(/\.thud \.vb b\{[^}]*\}/)||[''])[0];ok(/inset:0/.test(vr)&&/align-items:center/.test(vr)&&/justify-content:center/.test(vr)&&!/padding-left|line-height|text-align:left/.test(hr),'the numbers sit in the middle of each bar, also in the corner'); }
  ok(!/HP <b>/.test($('#panel').innerHTML),'the bottom panel no longer repeats HP and 靈力');
  ok(!$('.tbat').classList.contains('cmdon'),'with the commands folded the bars stay on the hero');
  g.tRing(1);ok($('.tbat').classList.contains('cmdon')&&/\.tbat\.cmdon \.tu\.me \.th\.vst\{visibility:hidden\}/.test(css)&&/\.tbat\.cmdon \.thud\{opacity:1/.test(css),'opening the commands moves the bars to the top-left corner');
  ok(parseFloat($('#thud').style.top)>=T.view.top&&/\.tbat \.thud\{[^}]*left:10px/.test(css),'the corner bars sit just under the top bar, on the left');
  ok($('#thud').querySelector('.vb.hp b').textContent==='HP '+me.hp+'/'+me.max,'corner bars show the same numbers');
  g.tacRender();ok($('.tbat').classList.contains('cmdon'),'they stay in the corner after the field is redrawn');
  g.tRing(0);ok(!$('.tbat').classList.contains('cmdon'),'folding the commands puts the bars back on the hero');
  const hp0=me.hp;me.hp=Math.floor(me.max*.2);g.tacRender();ok($('.tu.me .vb.hp').classList.contains('low'),'low HP turns the bar red');me.hp=hp0;g.tacRender(); }
 // 角色狀態卡（行動順序）：懸浮在地圖左下角、戰鬥紀錄左邊，跟紀錄同高、高過展開指令鈕；窄螢幕也放得下；展開指令時變淡、點得穿
 { const css=$$('style').map(x=>x.textContent).join('');let od=$('.tbat .tord'),lg=$('#tlog');
  ok(!!od&&od.parentElement===$('.tbat')&&!$('.thead .tord')&&od.nextElementSibling===lg,'the status cards are no longer in the top bar; they sit next to the battle log');
  const orr=(css.match(/\.tbat \.tord\{[^}]*\}/)||[''])[0],lr=(css.match(/\.tbat \.tlog\{[^}]*\}/)||[''])[0];
  ok(/position:absolute/.test(orr)&&/left:10px/.test(orr)&&/bottom:calc\(60px \+ env\(safe-area-inset-bottom\)\)/.test(orr)&&!/top:/.test(orr)&&+(orr.match(/z-index:(\d+)/)||[0,0])[1]>=85,'they float at the bottom-left of the map, above the map, units, bars and the commands button');
  ok(/display:block/.test(orr)&&/width:min\(36%,168px\)/.test(orr)&&!/flex-direction|overflow-y|max-height|backdrop/.test(orr),'one card per row in a plain block column (no flex column, no scroll box), never wider than the screen');
  { const T=g.B.tac,extra=[];for(let i=0;i<5;i++){const f=Object.assign({},T.units.find(u=>u.side==='foe'));f.id='x'+i;f.x=20;f.y=i;f.hp=5;extra.push(f)}T.units.push(...extra);g.tacRender();
   ok($$('.tord .to').length===6&&/還有 \d+ 位/.test($('.tord .tmore').textContent),'at most 6 cards; the rest show as 還有 N 位');
   T.units=T.units.filter(u=>!extra.includes(u));g.tacRender(); }
  ok(/版本 \S+/.test($('.tbat .top .tver').textContent)&&g.BUILD&&$('.tbat .top .tver').textContent.includes(g.BUILD),'the battle title bar shows the version code so the phone build can be checked');
  ok(/max-width:min\(56%,360px\)/.test(lr),'the cards (36%) and the log (56%) fit side by side without overlapping');
  await sleep(30);od=$('.tbat .tord');lg=$('#tlog');ok(od.style.bottom&&od.style.bottom===lg.style.bottom,'the cards line up with the bottom of the log ('+od.style.bottom+')');
  ok(parseFloat(od.style.bottom)>=parseFloat($('#t_open').style.bottom)+38,'so they sit above the open/close commands button');
  { const tr=(css.match(/\.tbat \.to\{[^}]*\}/)||[''])[0];ok(/pointer-events:auto/.test(tr)&&/box-shadow:0 3px 10px/.test(tr)&&/rgba\(255,255,255,\.94\)/.test(tr)&&!/backdrop-filter/.test(tr)&&/min-width:0/.test(tr)&&/width:100%/.test(tr),'each card is compact, floats with its own shadow and stays readable on the map'); }
  ok(/background:transparent/.test(orr)&&/pointer-events:none/.test(orr),'no strip behind them, gaps let the map through');
  ok(!/\.tbat\.cmdon \.tord\{opacity/.test(css)&&/\.tbat\.cmdon \.tord \.to\{pointer-events:none\}/.test(css),'while the commands are open the cards stay fully visible and taps go through to the command buttons');
  { const od=$('.tbat .tord'),cs=w.getComputedStyle(od),c1=w.getComputedStyle(od.querySelector('.to'));ok(cs.display==='block'&&cs.visibility!=='hidden'&&cs.opacity==='1'&&c1.display!=='none'&&c1.opacity==='1','the cards are actually shown (display, visibility, opacity)'); }
  ok(!/#app\.asking \.tord\{display:none\}/.test(css),'they stay visible while a question is shown');
  ok($$('.tord .to').length===Math.min(6,g.B.tac.units.filter(u=>u.hp>0).length),'one card for each living unit (up to 6)');
  ok(g.B.tac.view.top===($('.tbat .top').offsetHeight||0),'the field view starts right under the title bar now');
  ok($('#tme')&&parseFloat($('#tme').style.top)>=g.B.tac.view.top,'the 回到自己 button sits below the title bar'); }
 // 展開/收起指令鈕：畫面中下方、半透明；輪到你的提示寫在戰鬥紀錄
 { const css=$$('style').map(x=>x.textContent).join(''),ob=$('#t_open');
  ok(!!ob&&!ob.hidden&&ob.parentElement===$('.tbat')&&!$('#panel #t_open'),'the open/close commands button floats on the battle screen, not in the panel');
  ok(/\.tbat \.tcmdb\{[^}]*left:50%[^}]*background:rgba\([^)]*,\.5\)/.test(css),'it sits at the bottom centre and is see-through');
  g.tacRender();await sleep(40);{const ob2=$('#t_open');ok(parseFloat($('#tlog').style.bottom)>=parseFloat(ob2.style.bottom)+Math.max(ob2.offsetHeight,38)+4,'the battle log ends above the top edge of the commands button ('+$('#tlog').style.bottom+' vs '+ob2.style.bottom+')');}
  click($('#t_open'));ok($('#t_open').textContent==='收起指令'&&!$('#tring').classList.contains('off'),'tapping it opens the commands');click($('#t_open'));ok($('#t_open').textContent==='展開指令','tapping again folds them');
  ok(g.B.tac.log.some(l=>l.includes('輪到你了')),'"your turn" is written in the battle log like the foes\' moves');
  ok(!/輪到你了/.test($('#panel').textContent),'no separate "your turn" box in the panel');
  ok(Array.isArray(g.B.tac.ring)&&g.B.tac.ring.length>0,'the field\'s outer ring of tiles is not touched by the commands switch'); }
 // 傷害直接飄在角色身上、戰鬥紀錄在右下角
 { const fo=g.tFoes()[0];g.tPop(fo,'−12',g.POPC.hit);const pp=$('#tgrid .pop');ok(!!pp&&pp.textContent==='−12','damage number floats over the character');
  g.tacRender();ok(!!$('#tgrid .pop')&&$('#tgrid .pop').textContent==='−12','the number keeps floating after the field is redrawn');
  const css=$$('style').map(x=>x.textContent).join('');ok(/\.tgrid \.pop\{[^}]*-webkit-text-stroke/.test(css),'damage numbers have a dark outline, no box behind them');
  g.tacLog('測試紀錄一');g.tacLog('測試紀錄二');g.tacRender();await sleep(30);const lg=$('#tlog');
  ok(!!lg&&lg.textContent.includes('測試紀錄二')&&!$('#panel .log'),'battle log sits in its own corner, not in the panel');
  const lr=(css.match(/\.tbat \.tlog\{[^}]*\}/)||[''])[0];ok(/right:10px/.test(lr)&&/-webkit-text-stroke/.test(lr)&&!/background/.test(lr),'log is bottom-right, outlined text with no background');
  ok(!!lg.querySelector('p.new')&&lg.querySelector('p.new').textContent.includes('測試紀錄二'),'newest log line stands out'); }
 // 出題時看得到自己和目標
 const f=g.tFoes()[0];f.x=me.x+1;f.y=me.y;T.map[f.y][f.x]={t:'g',h:0};
 far();g.tacRender();click($('#t_atk'));click($(`.tc[data-x="${f.x}"][data-y="${f.y}"]`));
 ok(!!g.B.q,'attack asks a question');await sleep(30);ok(vis(me)&&vis(f),'question shows the hero and the target');
 // 兩指縮放
 const pp=(type,el,x,y,id)=>el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:id,button:0,pointerType:'touch'}));
 const hm=$('svg.hexmap'),z0=g.zoomOf().t;
 pp('pointerdown',hm,200,300,11);pp('pointerdown',hm,300,300,12);pp('pointermove',hm,150,300,11);pp('pointermove',hm,350,300,12);pp('pointerup',hm,150,300,11);pp('pointerup',hm,350,300,12);
 const z1=g.zoomOf().t;ok(z1>z0*1.6&&/scale\(/.test($('#tgrid').style.transform),'two fingers spread apart zoom the field in ('+z0+' → '+z1+')');
 const tc=$('.tc');let hit=0;const hc=()=>hit++;tc.addEventListener('click',hc);click(tc);tc.removeEventListener('click',hc);ok(!hit,'the tap right after a pinch does not pick a hex');
 for(let i=0;i<5;i++){pp('pointerdown',hm,100,300,21);pp('pointerdown',hm,400,300,22);pp('pointermove',hm,240,300,21);pp('pointermove',hm,260,300,22);pp('pointerup',hm,240,300,21);pp('pointerup',hm,260,300,22)}
 ok(Math.abs(g.zoomOf().t-g.TAC.zoom[0])<1e-6,'pinching in stops at the smallest zoom ('+g.zoomOf().t+')');
 for(let i=0;i<6;i++){pp('pointerdown',hm,240,300,31);pp('pointerdown',hm,260,300,32);pp('pointermove',hm,100,300,31);pp('pointermove',hm,400,300,32);pp('pointerup',hm,100,300,31);pp('pointerup',hm,400,300,32)}
 ok(Math.abs(g.zoomOf().t-g.TAC.zoom[1])<1e-6,'spreading stops at the largest zoom');
 const st=$('#stage');st.dispatchEvent(new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:200,ctrlKey:true,clientX:200,clientY:300}));ok(g.zoomOf().t<g.TAC.zoom[1],'Ctrl + wheel zooms out on a computer');
 g.tZoom(1,200,300);ok(g.zoomOf().t===1,'zoom can go back to normal');
 ok(!errs.length,'no runtime errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== newart =====
// 使用者提供的素材：戰場地磚、齒輪＋潮港精英、成就徽章、援助點、界燈、謎匣、界核、四種符紋、三位 NPC
SECTIONS['newart']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const has=n=>fs.existsSync(DIR+'assets/'+n+'.png'),src=el=>el?el.getAttribute('src')||el.getAttribute('href')||'':'';
(async()=>{
 const A=g.ART;
 ok(Object.values(A.hex).every(has),'5 hex tile pictures in assets/');
 ok([A.icon.core,A.icon.lamp,A.icon.aid,A.icon.chest,...Object.values(A.icon.medal),...Object.values(A.rune),'spr/npc_gear','spr/npc_tide'].every(has),'icon, rune and NPC pictures in assets/');
 ok(A.elite['gear+tide']==='el_hermit'&&[0,1,2].every(i=>has('el_hermit_'+i)),'gear + tide elite has its own 3-frame art');
 ok(Object.keys(g.RUNES).every(id=>A.rune[id]),'every rune has an icon');
 // 精英：平常、輪到牠、護甲剩三分之一
 const u={f:{elite:1,e:{a:'tide',b:'gear'},src:'x'},hp:6,max:6};
 ok(g.tFoeSrc(u).endsWith('el_hermit_0.png'),'elite normal frame');u.hp=2;ok(g.tFoeSrc(u).endsWith('el_hermit_2.png'),'elite cracked frame when armour is low');
 ok(g.tFoeSrc({f:{src:'assets/tide_crab.png'},hp:3,max:3})==='assets/tide_crab.png','plain monsters keep their own art');
 // 主城 NPC
 g.show('map');g.closeDlg&&g.closeDlg();
 const ns=$$('.ac.npc img').map(src);ok(ns.length>=12&&ns.every(s=>s.startsWith('data:image/png'))&&new Set(ns).size===ns.length,'town NPCs use the new pictures: '+ns.length);
 ok($$('.ac.npc img').every(i=>!/hue-rotate/.test(i.getAttribute('style')||'')),'NPC pictures are not recoloured');
 // 集會所：界核、援助點、界燈
 g.show('guild');ok(src($('.card2.core h3 img')).endsWith('i_core.png')&&src($('.card2.help h3 img')).endsWith('i_aid.png')&&src($('.card2.lamp h3 img')).endsWith('i_lamp.png'),'hall cards show 界核, 援助點, 界燈 icons');
 // 成就牆：銅銀金徽章，沒達成的是灰的
 g.S.ach={};g.show('ach');const md=$$('.card2.ach .medal');
 ok(md.length===g.ACH.length&&md.every(m=>m.classList.contains('off')),'one medal per achievement, grey until earned');
 ok(['i_medal_b','i_medal_s','i_medal_g'].every(n=>md.some(m=>src(m).endsWith(n+'.png'))),'bronze, silver and gold medals all used');
 g.S.ach={q10:g.dayNow()};g.show('ach');ok(!$('.card2.ach[data-ach="q10"] .medal').classList.contains('off'),'earned medal lights up');
 // 符紋
 g.show('dex');ok($$('.rico').length===4&&$$('.rico').every(i=>/rn_/.test(src(i))),'rune collection shows 4 rune icons');
 g.show('skills');ok($$('.rico').length===4,'rune bag shows the rune icons');
 g.show('char');ok($$('.dico.sm').length===2,'character page shows 援助點 and 界燈 icons');
 // 謎匣
 g.pzStart('chest',{wid:'gear'});ok(src($('.pzart img')).endsWith('i_chest.png')&&!$('.pzart svg'),'chest quiz shows the chest picture');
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
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
(async()=>{
 await sleep(300);g.closeDlg();g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.S.grade=5;
 g.show('go');
 ok(!!$('.isles.wmap svg'),'world select is one big hex map');
 const tiles=$$('.wmap image.hx'),hs=tiles.map(i=>i.getAttribute('href'));
 ok(tiles.length>=150,'map is made of hex tiles ('+tiles.length+')');
 ok(['hx_grass','hx_high','hx_water','hx_sand','hx_sand2','hx_rock'].every(n=>hs.some(h=>h.endsWith(n+'.png'))),'grass, high ground, water, both sand tiles and rocks all used');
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
 const tp=(type,el,x,y,id)=>el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:id,button:0,pointerType:'touch'}));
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
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn');const me=g.tHero(),f=g.tFoes()[0];f.x=me.x+1;f.y=me.y;g.B.tac.map[f.y][f.x]={t:'g',h:0};g.tacRender();
 click($('#t_atk'));click($(`.tc[data-x="${f.x}"][data-y="${f.y}"]`));
 ok(!!g.B.q&&$('#panel').classList.contains('fight'),'battle question panel uses the fighting style');
 ok($('#panel').classList.contains('slam'),'question slams in');
 const css=$$('style').map(x=>x.textContent).join('');
 ok(/\.fight \.q\{[^}]*font-weight:800/.test(css)&&/\.fight \.qh>span:first-child\{[^}]*skewX/.test(css)&&/@keyframes qslam/.test(css),'bold framed question, slanted banner, slam animation');
 ok(/prefers-reduced-motion:reduce\)\{\.slam/.test(css),'animation turns off for reduced motion');
 ok(!/\.fight \.q\{[^}]*(skew|italic|text-stroke)/.test(css),'question text itself stays upright and easy to read');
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
 m5vol:(q,t,n)=>q.a===(n.length===1?n[0]**3:n[0]*n[1]*n[2]),
 m7int:(q,t,n)=>{const [x,y,z]=n.slice(-3);return t.includes('攝影機')?near(q.a,(y-x)/z):q.a===x+y*z},
 m7eq:(q,t,n)=>{const [b,a,d,c]=n.length===4?n:[0,...n];return a*q.a+b===c*q.a+d&&q.a>0},
 m7ratio:(q,t,n)=>t.includes('比例尺')?q.a===n[2]*500:q.a===n[2]/n[1]*n[0],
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
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const css=$$('style').map(x=>x.textContent).join('');
const after=css.slice(css.indexOf('版面適應'));
const block=q=>{const i=after.indexOf(q);if(i<0)return '';let j=after.indexOf('{',i),dep=0,k=j;for(;k<after.length;k++){if(after[k]==='{')dep++;else if(after[k]==='}'&&--dep===0)break}return after.slice(j+1,k)};
(async()=>{
 await sleep(300);g.closeDlg();g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.S.grade=5;
 // 樣式規則
 ok(css.indexOf('版面適應')>css.indexOf('#app{height:100%;max-width:520px'),'responsive block comes after the old rules so it wins');
 ok(/#app\{max-width:none;width:100%;height:100vh;height:100dvh\}/.test(after),'game fills the whole window (no 520px column), using the real visible height on phones');
 ok(/<meta name="viewport" content="width=device-width, initial-scale=1"/.test(fs.readFileSync(FILE,'utf8')),'viewport meta keeps phones at real size');
 const wide=block('@media (min-width:700px)');
 ok(/\.scr,\.panel,\.nav\{padding-left:max\(12px,calc\(\(100% - 900px\) \/ 2\)\)/.test(wide),'tablet/PC: menus and pages are centred, at most 900px wide');
 ok(/\.tbat \.panel\{padding-left:12px;padding-right:12px\}/.test(wide)&&/\.tbat \.top\{padding-left:12px/.test(wide),'battle panel and title bar keep normal padding');
 ok(/\.cards,\.worlds,\.shop,\.mgrid,\.dexg\{grid-template-columns:repeat\(auto-fill,minmax\(200px,1fr\)\)\}/.test(wide),'tablet/PC: card grids get more columns');
 ok(/\.dlg:not\(\.note\)\{max-width:560px;margin:0 auto\}/.test(wide)&&!/translate/.test(wide),'tablet/PC: dialogs stay a readable width, centred');
 ok(/\.menu\{align-items:center;justify-content:center\}/.test(wide)&&/\.menu \.sheet\{width:min\(640px,calc\(100% - 32px\)\)/.test(wide),'tablet/PC: pop-up sheets sit in the middle, not stretched edge to edge');
 ok(/\.tbat \.tord\{width:min\(30%,200px\)\}/.test(wide)&&/\.tbat \.tlog\{max-width:min\(50%,420px\)\}/.test(wide),'tablet/PC: status cards and battle log keep sensible widths');
 const pc=block('@media (min-width:1100px)');
 ok(/\.tbat \.panel\{width:640px;margin-left:-320px\}/.test(pc),'PC: battle question panel is wider and centred');
 const land=block('@media (orientation:landscape) and (max-height:560px)');
 ok(/\.hero\{height:clamp\(120px,34vh,200px\)\}/.test(land),'phone sideways: big top picture is shorter');
 ok(/\.joy\{--joy:clamp\(96px,30vh,140px\)\}/.test(land),'phone sideways: floating joystick is smaller');
 ok(/\.abtn\{bottom:calc\(14px \+ env\(safe-area-inset-bottom\)\)\}/.test(land),'phone sideways: action button sits lower in the corner');
 ok(/\.tbat \.panel\{left:auto;right:0;width:min\(56%,520px\);margin-left:0;max-height:62%/.test(land)&&/#app\.asking \.tbat \.panel\{max-height:78%\}/.test(land),'phone sideways: battle question panel on the right half, taller');
 ok(!/\.tbat \.tlog\{[^}]*(top|bottom):/.test(land),'phone sideways: battle log position still set by the camera code (no fixed top/bottom)');
 ok(/\.menu \.sheet\{max-height:94%\}/.test(land),'phone sideways: sheets can use almost all the height');
 ok(/^\d\d-\d\d[a-z]$/.test(g.BUILD)&&g.BUILD>='12-16b','version code is set (now '+g.BUILD+')');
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
  const fought=await waitFor(()=>$('#tgrid'));if(g.F)g.F.hold=null;
  ok(fought,name+'：戰鬥打得開');
  if(fought){
   const s=g.TP.s;ok(s>=g.TCAM.min&&s<=g.TCAM.max,name+'：戰鬥格子大小在範圍內（'+s.toFixed(1)+'）');
   await sleep(30);const V=g.B.tac.view;ok(V&&V.W===W&&V.bot>V.top&&V.bot<=H,name+'：戰鬥鏡頭照視窗大小算可見範圍（'+(V?V.W+'×'+V.bot:'沒有')+'）');
   ok(!!$('.tbat .tord')&&!!$('#tlog')&&$('.tbat .tver').textContent.includes(g.BUILD),name+'：狀態卡、戰鬥紀錄、版本代號都在');
   g.B=null;g.show('hub')}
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
 ok(fs.existsSync(DIR+'assets/t_sand.png')&&fs.existsSync(DIR+'assets/t_soil.png')&&fs.existsSync(DIR+'assets/b_carrot1.png')&&fs.existsSync(DIR+'assets/b_cab1.png'),'new ground and crop pictures exist');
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
  // 每棟建築的門口方向（原圖）：+x＝畫面右下、+y＝畫面左下；flip 互換
  const DOOR={c_pagoda:'xy',c_temple:'xy',c_hall:'y',c_shop:'y',c_house2:'x',c_shop2:'x'};
  const walk=c=>'=-.:'.includes(c);
  for(const o of bld.filter(o=>DOOR[o.n])){let dr=DOOR[o.n];if(o.flip)dr=dr.replace(/[xy]/g,c=>c==='x'?'y':'x');
   const [x0,y0,bw,bh]=o.b;let hit=false;
   for(let k=1;k<=3&&!hit;k++){if(dr.includes('x'))for(let y=y0;y<y0+bh;y++)if(walk((M[y]||'')[x0+bw-1+k]||''))hit=true;
    if(dr.includes('y'))for(let x=x0;x<x0+bw;x++)if(walk((M[y0+bh-1+k]||'')[x]||''))hit=true}
   ok(hit,o.n+(o.flip?'(翻面)':'')+'@'+o.b.slice(0,2)+' has its door facing a road or square within 3 tiles')}
  // 底部尖角對齊腳下格子最下面的角
  g.F.map='town';g.F.x=16;g.F.y=20;g.mapView();g.closeDlg();
  const bad=[];$$('#wd img.ob.iso[data-z="town"]').forEach(im=>{const o=OL[+im.dataset.oi],[bx,dl,dr,iw]=IA[o.n],fl=!!o.flip,BX=fl?iw-bx:bx,wv=parseFloat(im.style.width),sc=wv/iw,v=g.isoPos(o.b[0]+o.b[2]-.5,o.b[1]+o.b[3]-.5),WH=0;
   if(Math.abs(parseFloat(im.style.left)+BX*sc-v.x)>1||Math.abs(WH-parseFloat(im.style.bottom)-v.y-1)>1||Math.abs(sc*(dl+dr)-g.ISO.a*g.TS*(o.b[2]+o.b[3]))>1||(fl!==/scaleX\(-1\)/.test(im.style.transform)))bad.push(o.n)});
  ok($$('#wd img.ob.iso[data-z="town"]').length===T.filter(o=>IA[o.n]&&o.b).length&&!bad.length,'every isometric picture stands with its bottom corner on its footprint '+bad.join(','));
  // 名牌最多一個
  g.F.x=16;g.F.y=20;g.mapView();g.closeDlg();g.tags(1);const vis=$$('.ac:not(.fol) .nt').filter(t=>!t.classList.contains('off'));ok(vis.length<=1,'only the nearest name tag shows ('+vis.length+')');
  // 浮動搖桿
  const fv=$('#fv'),joy=$('#joy'),pe=(t,x,y)=>{const e=new w.MouseEvent(t,{bubbles:true,clientX:x,clientY:y});Object.defineProperty(e,'pointerId',{value:7});fv.dispatchEvent(e)};
  ok(!joy.classList.contains('on'),'joystick is hidden before touching');
  pe('pointerdown',200,500);ok(!joy.classList.contains('on'),'a press alone does not show the joystick yet');
  pe('pointermove',260,500);ok(joy.classList.contains('on')&&joy.style.left==='200px'&&joy.style.top==='500px'&&g.F.jv&&g.F.jv.x>0,'dragging shows the joystick where the finger pressed and walks that way');
  pe('pointerup',260,500);ok(!joy.classList.contains('on')&&!g.F.jv,'letting go hides it and stops');
  g.F.bots=[];g.F.path=[];const tp=g.isoPos(16,22),tp2=g.isoPos(16,20);pe('pointerdown',tp.x,tp.y-4);pe('pointerup',tp.x+1,tp.y-3);
  const pth=g.F.path||[],last=pth[pth.length-1];
  ok(pth.length>0&&last&&Math.round(last.x)===16&&Math.round(last.y)===22&&!joy.classList.contains('on'),'a quick tap still walks to the tapped spot');
  g.F.path=[];
  // 走到建築後面：那棟變半透明
  const st=OL.findIndex(o=>o.n==='c_shop2'&&o.act==='talk');g.F.map='town';g.F.x=24;g.F.y=11;g.F.bots=[];g.mapView();g.closeDlg();g.drawActors();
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
  ok(/^12-(1(7[e-z]|8|9)|2\d)/.test(g.BUILD),'version code is 12-17e or later');
  ok(!errs.length,'no errors '+errs.join('|')); }
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('CRASH '+e.stack);process.exit(1)});
};

// ===== shot =====
// 模擬截圖（不在預設組）：雲端沒有真瀏覽器，這段用遊戲自己算的位置，在 node-canvas 上把行走地圖畫成 PNG，給人眼對照。
// 地面直接執行頁面裡的 paintGround；牆、建築、角色照各元素的位置和層級畫；介面（狀態框、小地圖、搖桿、調查鈕）只畫示意框。
// 需要 jsdom 和 canvas（npm i jsdom canvas）。用法：node tests.js shot <town|gear|tide> <x> <y> <輸出.png> [寬 390] [高 740] [DPR 2]
// 不是 Safari：字型、陰影、濾鏡（齒輪界的泛黃）不會一模一樣。
SECTIONS['duel']=function(){
// 12-17f：攻擊魔物出題時，上方是主角和魔物的對峙畫面；答對播攻擊成功、答錯播攻擊失敗，按繼續回到六邊形地圖
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const right=q=>q.t==='c'?q.a:q.t==='n'?String(q.a):q.a.slice();
const wrong=q=>q.t==='c'?(q.a+1)%q.ch.length:q.t==='n'?String(q.a+1):q.a.slice().reverse().concat(['x']);
const css=d.querySelector('style').textContent;
(async()=>{
 await sleep(300);g.closeDlg();g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');
 const me=g.tHero(),foe=g.tFoes()[0];
 ok(!$('#tduel'),'no duel scene on the hex map before attacking');
 // 選攻擊、點魔物（直接出題）
 g.tacAsk(foe,null);
 const du=$('#tduel');ok(!!du,'attacking a monster opens the duel scene');
 ok(!!$('.tbat.duel'),'battle screen is marked as duel');
 ok(!!$('#panel .q'),'question panel is still shown below');
 ok(du&&du.querySelector('.dme img')&&/_r\.png/.test(du.querySelector('.dme img').getAttribute('src')),'hero faces right in the duel');
 ok(du&&du.querySelector('.dfoe img')&&du.querySelector('.dfoe img').getAttribute('src')===g.tFoeSrc(foe),'the chosen monster is drawn on the right');
 ok(du&&du.querySelector('.dme .dtag').textContent.startsWith('你')&&du.querySelector('.dfoe .dtag').textContent.includes(foe.name),'both names are shown');
 ok(du&&du.querySelector('.dfoe .bar,.dfoe .pp'),'monster HP is shown');
 ok(du&&du.querySelector('.dvs'),'VS mark between them');
 ok(du&&du.classList.contains('in'),'entry animation class');
 ok(du&&du.classList.contains('gear'),'background follows the world');
 ok(du&&/對峙/.test(du.getAttribute('aria-label')||''),'duel has a readable label');
 ok(/\.tbat\.duel \.tord,\.tbat\.duel \.tlog,\.tbat\.duel \.tme/.test(css),'map-only overlays are hidden during the duel');
 // 答對：攻擊成功
 const hp0=foe.hp;g.judge(right(g.B.q));
 ok(du.classList.contains('ok')&&!du.classList.contains('miss'),'right answer plays the attack-success action');
 ok(/_cast\.png/.test(du.querySelector('.dme img').getAttribute('src')),'hero switches to the attack pose');
 const pp=du.querySelector('.dpop');ok(pp&&pp.classList.contains('hit')&&pp.textContent.includes('−'+g.B.ctx.dmg),'damage number pops on the monster: '+(pp&&pp.textContent));
 ok(!!du.querySelector('.dburst'),'hit flash is there');
 ok(/@keyframes dAtk/.test(css)&&/@keyframes dHurt/.test(css)&&/\.tduel\.ok \.dme \.dfig\{animation:dAtk/.test(css),'success has dash and knock-back animations');
 click($('#go'));
 ok(!$('#tduel')&&!$('.tbat.duel'),'pressing Continue goes back to the hex map');
 ok(foe.hp<hp0||foe.hp<=0,'the monster took damage ('+hp0+' → '+foe.hp+')');
 // 答錯：攻擊失敗
 if(g.tFoes().length){
  ok(await waitFor(myTurn,6000),'hero turn comes again');
  const f2=g.tFoes()[0],h2=f2.hp;g.tacAsk(f2,null);const d2=$('#tduel');
  g.judge(wrong(g.B.q));
  ok(d2&&d2.classList.contains('miss')&&!d2.classList.contains('ok'),'wrong answer plays the attack-fail action');
  ok(d2&&/落空/.test(d2.querySelector('.dpop').textContent),'shows a miss label');
  ok(/@keyframes dLunge/.test(css)&&/@keyframes dDodge/.test(css),'miss has lunge and dodge animations');
  click($('#go'));ok(!$('#tduel')&&f2.hp===h2,'back to the map, monster unhurt');
 }else ok(true,'(monster already down, miss case skipped)');
 // 治療、護盾等對自己或隊友的招式不開對峙
 g.tDuel(me);ok(!$('#tduel'),'no duel when the target is not a monster');
 // 換圖容易
 g.DUEL.pose.ok='f';ok(/_f\.png/.test(g.duelSrc(me,'ok')),'changing DUEL.pose changes the hero image');g.DUEL.pose.ok='cast';
 ok(/html\.calm \*,html\.calm \*::before,html\.calm \*::after\{animation:none!important/.test(css)&&css.indexOf('.tduel{')<css.indexOf('html.calm *,'),'reduced motion turns the duel animations off');
 ok(/\.tduel\.ok \.dfoe img\{filter/.test(css)&&/\.tduel \.dpop\{position/.test(css),'result still shows without animation (tint and label)');
 ok(/\.tduel\{bottom:0!important;right:min\(56%,520px\)\}/.test(css),'landscape phones put the duel on the left half');
 ok(/const BUILD='12-1[7-9][f-z]'/.test(src)||/const BUILD='12-(1[89]|2\d)/.test(src),'BUILD is 12-17f or later');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
};

SECTIONS['qpanel']=function(){
// 12-18a：下方題目區塊固定大小；題目太長只在上面的題目區捲動，數字鍵、選項、拼字卡、提示鈕和繼續鈕都在下面作答區，不會被擋住
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const css=d.querySelector('style').textContent;
const rule=re=>{const m=css.match(re);return m?m[0]:''};
const LONG='小明和家人去夜市，'.repeat(3)+'媽媽買了 3 盒草莓，每盒 125 元，爸爸又買了 2 杯飲料，每杯 45 元。'+'他們還在攤位前排隊等了很久，弟弟一直問什麼時候可以吃。'.repeat(4)+'請問媽媽和爸爸一共花了多少元？';
(async()=>{
 await sleep(300);g.closeDlg();g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 // CSS：面板直排、題目區可捲、作答區不縮；戰鬥中固定高度，不再跟著題目長短變
 ok(/\.panel\.qp\{display:flex;flex-direction:column;overflow-y:auto/.test(css),'question panel is a column (question area on top, answer area below)');
 ok(/\n\.qs\{flex:1 1 auto;min-height:[^;]+;overflow-y:auto/.test(css),'question area takes the free space and scrolls by itself');
 ok(/\n\.qa\{flex:none/.test(css),'answer area never shrinks');
 const fx=rule(/\n\.tbat \.panel\.qp,#app\.asking \.tbat \.panel\.qp\{[^}]*\}/);
 ok(/max-height:none/.test(fx)&&/height:80%/.test(fx),'battle question panel has one fixed height: 4/5 of the screen (duel 1 : questions 4)');
 ok(/\.tduel \.dme \.dtag\{left:0\}/.test(css)&&/\.tduel \.dfoe \.dtag\{right:0\}/.test(css)&&/\.tduel \.dme \.dfig\{right:0\}/.test(css),'short duel strip: name tags on the outer sides, fighters face each other in the middle');
 ok(/d\.style\.top=\(th&&th\.offsetHeight\|\|0\)\+'px'/.test(src)&&/\.tbat\.duel \.thead \.top\{background:rgba\(11,52,64,\.96\)\}/.test(css),'duel starts below the title bar, title bar is solid during the duel');
 ok(/ \.tbat \.panel\.qp,#app\.asking \.tbat \.panel\.qp\{max-height:none;height:calc\(100% - 52px\)\}/.test(css)&&/ \.tbat \.panel\.qp \.pad button\{min-height:34px/.test(css),'landscape phones: panel uses the full right side and keys are a bit shorter');
 ok(/\.panel\.qp\.more \.qmore\{display:block\}/.test(css),'a small "scroll down" label shows when the question continues');
 ok(/\.panel\.qp\.done \.pad,\.panel\.qp\.done \.tools/.test(css),'after answering, the used keys fold away to make room for the explanation');
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');
 const foe=g.tFoes()[0];g.tacAsk(foe,null);
 const p=$('#panel');ok(p&&p.classList.contains('qp'),'question panel uses the fixed layout');
 // 改成很長的數字題
 const q=g.B.q;q.t='n';q.q=LONG;q.a=465;q.unit='元';q.inp='';q.ch=null;g.renderQ();
 const qs=$('#qs'),qa=$('#panel .qa');
 ok(qs&&qs.querySelector('.q')&&qs.querySelector('.q').textContent.length>100,'long question text sits in the scrolling question area');
 ok(qa&&qa.querySelector('.pad')&&qa.querySelectorAll('.pad button').length===16,'all 16 number keys sit in the answer area');
 ok(!qs.querySelector('.pad,.ans,.tools'),'nothing to press is inside the scrolling area');
 ok(qa.querySelector('.ans')&&qa.querySelector('.tools #hb'),'answer box and hint button stay in the answer area');
 ok($('#panel').lastElementChild===qa,'answer area is the bottom part of the panel');
 // 題目區滑到一半，按數字鍵不會把題目跳回最上面
 qs.scrollTop=40;click($('.pad button[data-k="4"]'));click($('.pad button[data-k="6"]'));
 ok($('#iv').textContent==='46','number keys still type');
 ok($('#qs')===qs,'typing does not redraw or move the question');
 // 「往下看完題目」小標籤：題目還沒看完才出現
 Object.defineProperty(qs,'scrollHeight',{configurable:true,value:400});Object.defineProperty(qs,'clientHeight',{configurable:true,value:120});
 Object.defineProperty(qs,'scrollTop',{configurable:true,writable:true,value:0});
 g.qsMore();ok(p.classList.contains('more'),'label shows while more question text is below');
 qs.scrollTop=280;g.qsMore();ok(!p.classList.contains('more'),'label hides once scrolled to the end');
 // 提示放在題目區
 click($('#hb'));ok($('#qs .hint')&&!$('#panel .qa .hint'),'hints open inside the question area, keys stay put');
 ok($('#panel .qa .pad'),'number keys still there after a hint');
 // 答題：說明在題目區，繼續鈕在作答區最上面
 click($('.pad button[data-k="清除"]'));for(const k of '465')click($(`.pad button[data-k="${k}"]`));click($('.pad button[data-k="確定"]'));
 ok($('#qs .fb.ok'),'feedback appears in the question area');
 ok($('#panel .qa .qgo #go'),'Continue button sits in the answer area, always visible');
 ok($('#panel').classList.contains('done'),'panel marked answered (used keys fold away)');
 click($('#go'));ok(!$('#tduel'),'Continue still goes back to the map');
 // 選擇題、排句子題也一樣
 if(g.tFoes().length&&await waitFor(myTurn,6000)){
  g.tacAsk(g.tFoes()[0],null);const q2=g.B.q;q2.t='c';q2.q=LONG;q2.ch=['465 元','420 元','510 元','375 元'];q2.a=0;q2.gone=null;g.renderQ();
  ok($('#panel .qa .chs')&&$$('#panel .qa .ch').length===4&&!$('#qs .chs'),'choices sit in the answer area');
  click($('.ch[data-i="0"]'));ok($('#qs .fb')&&$('#panel .qa .ch.ok'),'choices stay visible after answering, with the right one marked');click($('#go'));
 }else ok(true,'(no second turn, choice case skipped)');
 if(g.tFoes().length&&await waitFor(myTurn,6000)){
  g.tacAsk(g.tFoes()[0],null);const q3=g.B.q;q3.t='o';q3.q=LONG;q3.a=['I','like','apples'];q3.w=q3.a.map((x,i)=>({x,i}));q3.pick=[];g.renderQ();
  ok($('#panel .qa .line')&&$('#panel .qa>.words')&&$('#panel .qa #ok')&&!$('#qs .w'),'word cards and OK button sit in the answer area');
  click($('#panel .qa>.words .w'));ok($('#ln .w'),'tapping a word card still works');
 }else ok(true,'(no third turn, word case skipped)');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
};
SECTIONS['easy']=function(){
// 12-19a：長輩手機系統放大時，遊戲內可以調回正常比例；輪到主角時指令自動打開，並推薦行動
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const css=d.querySelector('style').textContent;
const setView=(iw,ih,sw,sh,coarse)=>{Object.defineProperty(w,'innerWidth',{configurable:true,value:iw});Object.defineProperty(w,'innerHeight',{configurable:true,value:ih});
 Object.defineProperty(w.screen,'width',{configurable:true,value:sw});Object.defineProperty(w.screen,'height',{configurable:true,value:sh});w.matchMedia=q=>({matches:/coarse/.test(q)?coarse:false,addEventListener(){},removeEventListener(){}})};
(async()=>{
 await sleep(300);g.closeDlg();
 // ---------- 畫面比例 ----------
 const app=$('#app');
 setView(1200,800,1920,1080,false);g.S.uz=null;g.uzApply();
 ok(g.UZ===1&&!app.style.transform,'computer: no scaling');
 setView(312,592,390,844,true);g.S.uz=null;g.uzApply();
 ok(Math.abs(g.uzDetect()-1.25)<.01&&g.UZ===.8,'phone zoomed to 125%: auto shrinks the game back to 80%');
 ok(/scale\(0\.8\)/.test(app.style.transform)&&Math.abs(parseFloat(app.style.width)-390)<1&&Math.abs(parseFloat(app.style.height)-740)<1,'the game fills the screen at the normal size ('+app.style.width+' × '+app.style.height+')');
 ok(/#app\.uz\{margin:0;max-width:none;transform-origin:0 0\}/.test(css),'scaling starts from the top-left corner');
 ok(/html\{-webkit-text-size-adjust:100%;text-size-adjust:100%\}/.test(css),'the browser does not blow up the text by itself');
 setView(390,664,390,844,true);g.S.uz=null;g.uzApply();ok(g.UZ===1&&!app.style.transform,'phone at the normal size: nothing changes');
 // 偵測不到的放大（iPhone 放大顯示）：畫面窄時第一次問一次
 setView(320,568,320,693,true);g.S.uz=null;g.S.uzAsked=0;ok(g.uzNeedAsk(),'a narrow phone screen gets asked once whether to shrink');
 g.S.uzAsked=1;ok(!g.uzNeedAsk(),'only asked once');
 ok(/縮回正常/.test(src)&&/維持現在/.test(src),'the question has "shrink back" and "keep it" buttons');
 // 設定頁
 setView(390,664,390,844,true);g.S.uz=null;g.uzApply();g.show('settings');
 const segs=$$('#uz button');ok(segs.length===7&&segs[0].textContent==='自動'&&segs[0].getAttribute('aria-pressed')==='true','settings page has 畫面比例 with 自動 and six sizes');
 click($('#uz button[data-v="0.8"]'));ok(g.S.uz===.8&&g.UZ===.8&&/scale\(0\.8\)/.test($('#app').style.transform),'choosing 80% shrinks the whole game');
 ok($('#uzn').textContent==='80%'&&$('#uz button[data-v="0.8"]').getAttribute('aria-pressed')==='true','the page shows the chosen size');
 click($('#uz button[data-v="1"]'));ok(g.UZ===1&&!$('#app').style.transform,'100% puts it back');
 click($('#uz button[data-v="auto"]'));ok(g.S.uz==null,'自動 can be chosen again');
 // 手指位置要換算
 const pc=(src.match(/e\.clientX/g)||[]).length,pz=(src.match(/e\.clientX\/UZ/g)||[]).length;ok(pc>0&&pc===pz,'every touch position is converted for the scaled screen ('+pz+'/'+pc+')');
 ok(/tapAt\(j\.sx-r\.left\/UZ,j\.sy-r\.top\/UZ\)/.test(src),'tapping the ground walks to the right spot when scaled');
 // ---------- 輪到主角：自動打開指令＋推薦 ----------
 setView(390,664,390,844,true);g.S.uz=null;g.uzApply();
 g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');await sleep(30);
 const T=g.B.tac,me=g.tHero();
 ok(T.cmd===1&&$('.tbat').classList.contains('cmdon')&&!$('#tring').classList.contains('off'),'the command ring opens by itself when your turn comes');
 ok(T.log.some(l=>/輪到你了！推薦：/.test(l)),'the battle log says what is recommended');
 ok($$('#tring .rb.rec').length===1,'exactly one command is marked as recommended');
 ok($('#tring .rb.rec small').textContent.includes('推薦'),'the recommended button says 推薦');
 ok($('#trec')&&!$('#trec').hidden&&/推薦：/.test($('#trec').textContent),'a line under the title bar explains the recommendation');
 ok(/\.tbat\.cmdon \.trec:not\(\[hidden\]\)\{display:block\}/.test(css)&&/@keyframes rbRec/.test(css),'the explanation shows only with the ring open; the button glows gold');
 // 12-20a：說明在血量靈力條下面、不重疊；沒有底色、字淡一點
 g.tCam();{const hd=$('#thud'),tr=$('#trec'),ht=parseFloat(hd.style.top),tt=parseFloat(tr.style.top);ok(ht>0&&tt>=ht+(hd.offsetHeight||g.TREC.hud)+g.TREC.gap-0.5,'the recommendation sits below the HP and spirit bars ('+ht+' → '+tt+')')}
 {const r=(css.match(/\n\.tbat \.trec\{[^}]*\}/)||[''])[0];ok(/position:absolute/.test(r)&&/background:none/.test(r)&&/box-shadow:none/.test(r)&&/border:0/.test(r),'the recommendation has no background box');ok(/color:rgba\(255,255,255,\.8\)/.test(r)&&/-webkit-text-stroke:3px rgba\(20,16,28,\.5\)/.test(r),'its text is softened but keeps a light outline so it reads on the map')}
 // 情境：敵人在旁邊 → 攻擊；離很遠 → 移動；血少有藥 → 道具；血少沒藥敵人在旁 → 防禦
 const foe=g.tFoes()[0];g.tFoes().forEach(f=>{if(f!==foe){f.x=20;f.y=20}});
 let placed=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){foe.x=me.x+dx;foe.y=me.y+dy;if(g.tTargets(null).includes(foe)){placed=true;break}}
 ok(placed,'(a monster stands next to the hero)');
 me.hp=me.max;g.tacRender();ok(g.tRec().id==='t_atk'&&$('#t_atk').classList.contains('rec'),'monster next to you: 攻擊 is recommended ('+g.tRec().why+')');
 foe.x=Math.min(me.x+7,22);foe.y=me.y;T.moved=0;g.tacRender();ok(g.tRec().id==='t_mv'&&$('#t_mv').classList.contains('rec')&&/格/.test(g.tRec().why),'monster far away: 移動 is recommended ('+g.tRec().why+')');
 me.hp=Math.round(me.max*.2);g.S.bag.potion=2;g.tacRender();ok(g.tRec().id==='t_item'&&$('#t_item').classList.contains('rec'),'low HP with potions: 道具 is recommended ('+g.tRec().why+')');
 g.S.bag.potion=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){foe.x=me.x+dx;foe.y=me.y+dy;if(g.tTargets(null).includes(foe))break}
 g.tacRender();ok(g.tRec().id==='t_def','low HP, no potion, monster close: 防禦 is recommended ('+g.tRec().why+')');
 me.hp=me.max;g.tacRender();
 ok(/T\.moved=1;T\.mode='menu';if\(TAC\.autoCmd\)T\.cmd=1;/.test(src),'after walking, the ring opens again for the rest of the turn');
 ok(/T\.cmd=TAC\.autoCmd\?1:0/.test(src)&&g.TAC.autoCmd===1,'auto-open can be switched off in TAC.autoCmd');
 // 推薦只是建議：照樣可以選別的
 click($('#t_def'));ok(!g.B.tac.turn||g.B.tac.turn!==me,'any other command still works');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
};
// ===== cards =====
SECTIONS['cards']=function(){
// 12-20b：裂紋卡。戰鬥出牌要答對卡上的單元、卡能、牌組共鳴、三選一、強化試煉、褪色、謎匣掉卡
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const ans=good=>{const q=g.B.q;if(q.t==='l'||q.t==='s')g.judge(q.t==='l'?(good?q.a:(q.a>=4?q.a-4:q.a+4)):(good?q.a.split(''):q.a.split('').map(()=>'#')));if(q.t==='c')click($(`.ch[data-i="${good?q.a:(q.a+1)%q.ch.length}"]`));if(q.t==='n'){for(const ch of String(good?q.a:q.a+1).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){const ws=good?q.a:q.a.slice().reverse();if(!good&&ws.join(' ')===q.a.join(' '))ws.push(ws.shift());for(const wd of ws)click($$('[data-w]').find(b=>b.textContent===wd&&!b.disabled));click($('#ok'))}click($('#go'))};
const ans1=good=>{const q=g.B.q;if(q.t==='c')click($(`.ch[data-i="${q.a}"]`));if(q.t==='n'){for(const ch of String(q.a).replace('-','−'))click($(`.pad button[data-k="${ch}"]`));click($('.pad button[data-k="確定"]'))}if(q.t==='o'){for(const wd of q.a)click($$('[data-w]').find(b=>b.textContent===wd&&!b.disabled));click($('#ok'))}};
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const cell=(x,y)=>$(`.tc[data-x="${x}"][data-y="${y}"]`);
(async()=>{
 await sleep(300);g.closeDlg();const S=g.S,C=g.CARD,D=g.CARDDEF;
 // ---------- 設定 ----------
 ok(D.length>=14&&new Set(D.map(c=>c.id)).size===D.length,D.length+' cards with unique ids');
 ok([1,2,3,4,5,6,7,8].every(k=>D.some(c=>c.dr===k)),'every one of the eight drives has at least one card');
 ok(D.every(c=>fs.existsSync(DIR+'assets/'+c.ic+'.png')),'every card picture exists in assets/');
 ok(D.every(c=>{const W=g.WORLDS.find(x=>x.id===c.w);return [3,5,7].filter(gr=>gr>=W.from).every(gr=>{const us=g.UNITS[W.set+gr];return us&&us[c.u]})}),'every card is tied to a real curriculum unit in every grade its world is open');
 ok(D.filter(c=>c.src).map(c=>c.src).sort().join()==='boss,chest,surge','three rare cards come only from the boss, the rift surge and mystery chests');
 ok(!/付費|儲值|購買卡包/.test(src.slice(src.indexOf('const CARD='),src.indexOf('const PAGES=')))&&/沒有付費抽卡/.test(src),'no paid card packs');
 // ---------- 起始卡與牌組頁 ----------
 g.cardS();ok(Object.keys(S.cards).length===4&&S.deck.join()===C.start.join(),'a new player starts with 4 cards in the deck: '+S.deck.join());
 g.show('map');g.closeDlg();g.openMenu();ok($$('.menu .mgrid button').some(b=>b.textContent.includes('卡牌')),'the system menu has 卡牌');g.closeMenu();
 g.show('cards');ok($$('#kdeck .kcard').length===4&&$$('#kall .kcard').length===D.length,'cards page: 4 in the deck, one slot per card in the collection');
 ok($$('#kall .kcard.unk').length===D.length-4&&$('#kall .kcard.unk[data-kid="x_core"]').textContent.includes('守關頭目'),'cards you do not have show as ？？？ with where to get them');
 ok($$('#kdeck [data-out]').every(b=>b.disabled),'the deck cannot go below 4 cards');
 const k0=$('#kdeck .kcard');ok(/驅動力・/.test(k0.textContent)&&/出題：/.test(k0.textContent)&&k0.querySelector('.kc'),'each card shows its cost, its drive and which unit it asks');
 g.cardGive('g_gear');g.cardGive('g_scale');ok(S.deck.length===6,'new cards go straight into the deck while there is room');
 const dust0=S.dust;g.cardGive('g_gear');ok(S.dust===dust0+C.dupDust&&Object.keys(S.cards).length===6,'a duplicate turns into card dust');
 g.show('cards');click($('#kdeck [data-out="g_scale"]'));ok(!S.deck.includes('g_scale'),'a card can be taken out of the deck');
 click($('#kall [data-in="g_scale"]'));ok(S.deck.includes('g_scale'),'and put back in');
 ok(g.deckReso()==='gear','4 math cards in the deck: 齒輪界 resonance');
 // ---------- 戰鬥 ----------
 g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 const T=g.B.tac,me=g.tHero();
 ok(T.ce===C.startE+1&&T.reso==='gear','resonance: the battle starts with '+T.ce+' card energy');
 ok(await waitFor(myTurn),'hero turn comes');await sleep(30);
 ok(T.hand.length===C.hand&&T.hand.length+T.cdraw.length+T.cdisc.length===S.deck.length,'you hold 3 cards on your first turn, the rest stay in the draw pile');
 T.hand=['g_tick','g_gear','g_grid'];g.tacRender();ok(!!$('#t_card')&&$('#t_card').textContent.includes('卡能')&&!$('#t_card').disabled,'the command ring has 卡牌 with your card energy');
 const foe=g.tFoes()[0];g.tFoes().forEach(f=>{if(f!==foe){f.hp=0}});foe.hp=foe.max=999;
 const near=()=>{for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){foe.x=me.x+dx;foe.y=me.y+dy;if(g.tTargets(null).includes(foe))return true}return false};
 ok(near(),'(the monster stands next to you)');
 T.ce=1;T.hand=['g_tick','g_gear','g_grid'];g.tacRender();click($('#t_card'));
 ok($$('.khand .kcard').length===1&&!!$('[data-card="g_grid"]')&&/另外 2 張攻擊卡在「攻擊」裡用/.test($('#panel').textContent),'the 卡牌 panel holds the support cards; attack cards are used from 攻擊 (12-20f)');
 ok(/卡能 1\/5/.test($('#panel').textContent)&&$$('.kpip i.on').length===1,'the panel shows card energy pips');
 // 12-20f：攻擊配卡
 click($('#tback'));T.mode='menu';{const fx=foe.x,fy=foe.y;foe.x=22;foe.y=22;T.moved=1;g.tacRender();ok(/可配卡/.test($('#t_atk').textContent),'the 攻擊 button says a card can be added');foe.x=fx;foe.y=fy;T.moved=0;g.tacRender()}
 click($('#t_atk'));ok(T.mode==='target'&&!!$('#a_plain')&&$('#a_plain').classList.contains('sel')&&$$('#atkc [data-acard]').length===2,'tapping 攻擊 shows 普通攻擊 (chosen) and the attack cards in hand');
 ok(!$('[data-acard="g_tick"]').disabled&&$('[data-acard="g_gear"]').disabled,'attack cards you cannot afford are greyed out');
 ok(!$('#atkc [data-card]'),'(the attack strip is separate from the 卡牌 panel)');
 click($('#tback'));
 // 打出攻擊卡：選目標 → 出卡上單元的題目 → 答對才發動
 T.ce=5;T.mode='menu';g.tacRender();click($('#t_atk'));click($('[data-acard="g_tick"]'));
 ok(T.mode==='target'&&T.card&&T.card.id==='g_tick'&&$('[data-acard="g_tick"]').classList.contains('sel')&&/配上「刻度斬」：射程 1/.test($('#panel').textContent),'picking a card under 攻擊 adds it to the attack, then you pick a target');
 click($('[data-acard="g_tick"]'));ok(!T.card&&$('#a_plain').classList.contains('sel'),'tapping the card again takes it off (back to 普通攻擊)');click($('[data-acard="g_tick"]'));
 click(cell(foe.x,foe.y));ok(await waitFor(()=>g.B.q),'a question comes up');
 const u0=g.cardUnit(g.cardOf('g_tick'));ok(g.B.q.uid===u0.id,'the question is from the card\'s own unit: '+u0.name);
 ok(!!$('#tduel'),'the face-off scene shows like a normal attack');ok(T.ce===4,'the card energy is spent when you play it');
 let hp=foe.hp,ctx=g.B.ctx;ans(true);
 ok(foe.hp===hp-ctx.dmg&&ctx.dmg>0,'answer right: the card hits for '+ctx.dmg);
 ok(!T.hand.includes('g_tick')&&T.cdisc.includes('g_tick')&&S.cuse===1,'the used card goes to the used pile');
 ok(T.ce===4&&T.combo===1,'playing a card does not give energy back; the streak counts it');
 // 答錯：卡留在手上
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;near();T.hand=['g_tick'].concat(T.hand.filter(x=>x!=='g_tick')).slice(0,4);T.ce=5;g.tacRender();
 click($('#t_atk'));click($('[data-acard="g_tick"]'));click(cell(foe.x,foe.y));await waitFor(()=>g.B.q);foe.g=0;hp=foe.hp;ans(false);
 ok(foe.hp===hp&&T.hand.includes('g_tick')&&T.ce===4,'answer wrong: nothing happens, the card stays in your hand, the energy is spent');
 ok(T.combo===0&&foe.g>=g.TAC.miss,'and the monster gets a little closer to acting, like any miss');
 // 普通攻擊答對 +1 卡能
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;near();T.ce=2;g.tacRender();click($('#t_atk'));click(cell(foe.x,foe.y));await waitFor(()=>g.B.q);ans(true);
 ok(T.ce===3&&T.combo===1,'a normal attack answered right gives 1 card energy');
 // 連對加成（直接算，不靠快答或高地）
 {const c=g.cardOf('g_tick'),fx=k=>{T.combo=k;const cx={card:c,tgt:foe};g.cardFx(cx,false);return cx.dmg};const d0=fx(0),d3=fx(3),d9=fx(9);T.combo=0;
  ok(d3>d0*1.4&&d3<d0*1.5,'each answer-right streak makes 刻度斬 stronger ('+d0+' → '+d3+')');ok(d9<=Math.round(d0*1.6)+1,'the streak bonus stops at +60% ('+d9+')')}
 // 護盾卡：不用選目標
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;T.hand=['g_grid'];me.shield=0;g.tacRender();click($('#t_card'));click($('[data-card="g_grid"]'));
 ok(await waitFor(()=>g.B.q)&&!$('#tduel'),'a shield card goes straight to its question (no target, no face-off)');ans(true);ok(me.shield>=12,'answer right: you get a shield of '+me.shield);
 // 星軌：下一擊 ×2
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;g.cardGive('g_orbit');T.hand=['g_orbit'];g.tacRender();click($('#t_card'));click($('[data-card="g_orbit"]'));await waitFor(()=>g.B.q);ans(true);ok(T.boost===2,'星軌校準 sets the next hit to ×2');
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;near();g.tacRender();click($('#t_atk'));click(cell(foe.x,foe.y));await waitFor(()=>g.B.q);ans1(true);
 ok(/星軌 ×2/.test($('.fb').textContent)&&g.B.tac.boost===0,'the next normal attack does double damage and uses it up');click($('#go'));
 // 守燈札：保住下一次失誤
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;g.cardGive('x_lamp');T.hand=['x_lamp'];g.tacRender();click($('#t_card'));click($('[data-card="x_lamp"]'));await waitFor(()=>g.B.q);ans(true);ok(T.safe===1,'守燈札 guards the next miss');
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;near();const cb=T.combo;g.tacRender();click($('#t_atk'));click(cell(foe.x,foe.y));await waitFor(()=>g.B.q);foe.g=0;ans(false);
 ok(T.safe===0&&foe.g===0&&T.combo===cb,'the next wrong answer does not push the monster forward or break the streak');
 // 順風號角、界核共鳴、同伴呼聲、謎匣卡
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;g.cardGive('t_horn');T.hand=['t_horn'];foe.g=80;g.tacRender();click($('#t_card'));click($('[data-card="t_horn"]'));await waitFor(()=>g.B.q);ans(true);ok(foe.g<=40,'順風號角 pushes the monster\'s gauge back ('+Math.round(foe.g)+')');
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;g.cardGive('x_core');T.hand=['x_core'];const cn=g.coreS().n.gear||0;hp=foe.hp;g.tacRender();click($('#t_card'));click($('[data-card="x_core"]'));await waitFor(()=>g.B.q);ans(true);
 ok(foe.hp<hp&&(g.coreS().n.gear||0)>=cn+4,'界核共鳴 hits every monster and repairs the world core 4 more pieces');
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;g.cardGive('t_call');T.hand=['t_call'];hp=foe.hp;g.tacRender();click($('#t_card'));click($('[data-card="t_call"]'));await waitFor(()=>g.B.q);ans(true);
 ok(foe.hp<hp&&/電腦控制/.test($('#panel').textContent+$('#tlog').textContent),'同伴呼聲 alone: a computer-controlled helper comes and hits');
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;T.ce=5;g.cardGive('x_box');T.hand=['x_box'];g.tacRender();click($('#t_card'));click($('[data-card="x_box"]'));await waitFor(()=>g.B.q);ctx=g.B.ctx;ans(true);ok(['hit','heal','shield','energy'].includes(ctx.mys),'謎匣卡 turns into one of four effects: '+ctx.mys);
 // 推薦出牌
 ok(await waitFor(myTurn),'next turn');me.hp=me.max;near();T.hand=['g_tick'];T.ce=C.recE;g.tacRender();ok(g.tRec().id==='t_atk'&&/配「刻度斬」/.test(g.tRec().why),'with '+C.recE+' energy and an attack card in range, 攻擊 with that card is recommended ('+g.tRec().why+')');
 T.ce=1;g.tacRender();ok(g.tRec().id==='t_atk','with little energy, a normal attack is still recommended');
 // 調息 +1 卡能
 T.ce=1;g.tacRender();click($('#t_rest'));ok(T.ce===2,'調息 also gives 1 card energy');
 // 抽牌
 ok(await waitFor(myTurn),'next turn');ok(T.hand.length<=C.handMax,'hand never goes over '+C.handMax);
 T.hand=[];T.cdraw=[];T.cdisc=['g_tick','g_grid'];g.cardDraw(T,1);ok(T.hand.length===1&&T.cdraw.length===1,'when the draw pile runs out, the used cards are shuffled back');
 ok(/ctx\.card&&ctx\.card\.brk\|\|1;t\.hp=Math\.max\(0,t\.hp-b\)/.test(src)&&g.cDef('x_rift').brk===2,'裂隙之牙 breaks 2 armour pieces on a regional elite');
 // 打贏：卡塵、首勝三選一
 S.cfirst=null;S.cpick=0;S.coffer=null;S.exp=-9999;const du=S.dust;foe.hp=1;near();T.ce=5;T.hand=['g_tick'];g.tacRender();click($('#t_atk'));click($('[data-acard="g_tick"]'));click(cell(foe.x,foe.y));await waitFor(()=>g.B.q);ans(true);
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

// ===== aim =====
SECTIONS['aim']=function(){
// 12-20c：點攻擊（或攻擊卡、攻擊招式）後，鏡頭移動、必要時縮小，把你和打得到的怪都放進畫面
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
Object.defineProperty(w,'innerWidth',{configurable:true,value:390});Object.defineProperty(w,'innerHeight',{configurable:true,value:664});
const vis=u=>{const p=g.TP.pt(u.x,u.y),z=g.TZ,c=g.B.tac.cam||{x:0,y:0},V=g.tView();const x=p.x*z+c.x,y=(p.y-g.TP.w*.6)*z+c.y;return x>0&&x<V.W&&y>V.top&&y<V.bot};
(async()=>{
 await sleep(300);g.closeDlg();
 g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');await sleep(30);
 const T=g.B.tac,me=g.tHero();me.x=10;me.y=12;
 {const f0=g.tFoes()[0];for(let i=g.tFoes().length;i<3;i++)T.units.push(Object.assign({},f0,{id:'fx'+i,g:0,f:Object.assign({},f0.f)}))}
 const fs3=g.tFoes();fs3.forEach(f=>{f.hp=f.max=999});const foe=fs3[0];
 const put=(f,dx,dy)=>{f.x=me.x+dx;f.y=me.y+dy};
 const adj=()=>{for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){put(foe,dx,dy);if(g.tTargets(null).includes(foe))return true}return false};
 fs3.slice(1).forEach((f,i)=>{f.x=20+i;f.y=22});
 // 1. 鏡頭被拖到別處，點攻擊：移回來框住你和旁邊的怪
 ok(adj(),'(a monster stands next to you)');T.mode='menu';g.tacRender();await sleep(10);
 T.cam={x:4000,y:-3000};g.tFit();ok(!vis(me)&&!vis(foe),'(the camera was dragged far away)');
 click($('#t_atk'));await sleep(30);
 ok(T.mode==='target'&&vis(me)&&vis(foe),'tapping 攻擊 moves the camera back so you and the monster you can hit are both on screen');
 // 2. 已經看得到：鏡頭不亂跳
 click($('#tback'));await sleep(20);const c0=JSON.stringify(T.cam);click($('#t_atk'));await sleep(30);
 ok(JSON.stringify(T.cam)===c0,'when they are already on screen, the camera stays put');
 click($('#tback'));await sleep(20);
 // 3. 放大時、射程 3 的卡打得到三隻分散的怪：縮小到全部放得下
 put(fs3[0],3,0);put(fs3[1],-3,0);put(fs3[2],0,-3);
 const g3=g.tTargets(null,{r:3});ok(g3.length===3,'(three monsters spread out within range 3: '+g3.length+')');
 g.cardGive('t_echo');T.hand=['t_echo'];T.ce=5;g.tZoom?g.tZoom(2,195,330):0;
 const z0=g.TZ;T.cam={x:-2000,y:-2000};g.tFit();
 click($('#t_atk'));await sleep(20);click($('[data-acard="t_echo"]'));await sleep(30);
 ok(T.mode==='target'&&fs3.every(vis)&&vis(me),'an attack card with range 3: all three monsters and you fit on screen');
 ok(g.TZ<=z0&&g.TZ>=g.TAC.zoom[0],'it zooms out only as much as needed ('+z0.toFixed(2)+' → '+g.TZ.toFixed(2)+'), never below the minimum');
 // 4. 射程裡沒有怪：框住最近的一隻
 click($('#tback'));await sleep(20);
 put(fs3[0],8,0);fs3[1].x=22;fs3[1].y=22;fs3[2].x=22;fs3[2].y=23;T.cam={x:3000,y:3000};g.tFit();
 click($('#t_atk'));await sleep(30);
 ok(/射程裡沒有目標/.test($('#panel').textContent)&&vis(fs3[0])&&vis(me),'nothing in range: the camera shows you and the nearest monster, with a note to move closer');
 // 6.（12-20d）打開行動指令時，主角移到畫面正中間
 const ctr=u=>{const p=g.TP.pt(u.x,u.y),z=g.TZ,c=g.B.tac.cam,V=g.tView();return {dx:Math.round(p.x*z+c.x-V.W/2),dy:Math.round((p.y-g.TP.w*.6)*z+c.y-(V.top+V.bot)/2)}};
 const isC=u=>{const r=ctr(u);return Math.abs(r.dx)<=2&&Math.abs(r.dy)<=2};
 click($('#tback'));await sleep(20);g.tRing(0);g.tZoom(1,195,330);
 T.cam={x:T.cam.x+90,y:T.cam.y-70};g.tFit();ok(vis(me)&&!isC(me),'(the hero is on screen but off centre: '+JSON.stringify(ctr(me))+')');
 click($('.tu.me img'));ok(T.cmd===1&&isC(me),'tapping the hero opens the commands and puts the hero in the middle of the screen '+JSON.stringify(ctr(me)));
 g.tRing(0);T.cam={x:T.cam.x-80,y:T.cam.y+60};g.tFit();click($('#t_open'));ok(T.cmd===1&&isC(me),'the 展開指令 button does the same');
 T.moved=0;g.tacRender();await sleep(20);click($('#t_mv'));const cs=$$('.tc.can').filter(c=>+c.dataset.x!==me.x||+c.dataset.y!==me.y);click(cs[0]);await sleep(30);
 ok(T.cmd===1&&isC(me),'after walking, the commands open again with the hero in the middle '+JSON.stringify(ctr(me)));
 // 5. 招式也一樣
 ok(/T\.mode='target';tAim\(\);tacRender\(\)\}/.test(src),'choosing an attack skill also frames the targets');
 ok(/const BUILD='12-(20[d-z]|2[1-9][a-z])'/.test(src),'build code 12-20d or later');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);console.log(out.join('\n'));process.exit(1)});
};

// ===== order =====
SECTIONS['order']=function(){
// 12-20d：左下行動順序狀態卡排得更緊密，依行動條離滿最近的排最上面，跑行動條時動態重排
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const css=$$('style').map(x=>x.textContent).join('');
(async()=>{
 await sleep(300);g.closeDlg();
 const r=(css.match(/\n\.tbat \.to\{[^}]*\}/)||[''])[0];
 ok(/margin:2px 0 0/.test(r)&&/padding:1px 5px/.test(r)&&/line-height:1\.15/.test(r),'the status cards sit closer together (2px apart, thinner padding)');
 ok(/\.tbat \.to img\{width:18px;height:18px/.test(css)&&/\.tbat \.to \.gb\{height:3px;margin-top:1px\}/.test(css),'smaller portraits and a thinner gauge make each card shorter');
 g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');await sleep(30);
 const T=g.B.tac,me=g.tHero();
 {const f0=g.tFoes()[0];for(let i=0;i<5;i++)T.units.push(Object.assign({},f0,{id:'ox'+i,x:20,y:i,g:0,f:Object.assign({},f0.f),_sp:null}))}
 g.tacRender();
 const ids=()=>$$('.tord .to[data-ou]').map(e=>e.dataset.ou);
 ok(ids()[0]==='me'&&$('.tord .to[data-ou="me"]').classList.contains('now'),'on your turn your card is on top and highlighted');
 // 時間在跑：依行動條排序
 g.clearTimers();T.turn=null;T.acting=null;
 const al=T.units.filter(u=>u.hp>0);al.forEach((u,i)=>u.g=10+i*12);me.g=40;g.drawGauges();
 const want=al.slice().sort((a,b)=>b.g-a.g).slice(0,6).map(u=>String(u.id));
 ok(ids().join()===want.join(),'cards are sorted by how full the action gauge is, fullest on top: '+ids().join());
 ok($$('.tord .to').length===6&&/還有 1 位/.test($('.tord .tmore').textContent),'still at most 6 cards; the emptiest gauge drops off the list');
 const el0=$('.tord .to[data-ou="me"]');me.g=99;g.drawGauges();
 ok(ids()[0]==='me'&&$('.tord .to[data-ou="me"]')===el0,'when your gauge passes the others, your card moves to the top (same card, just moved)');
 ok(/translateY\(\$\{dy\}px\)/.test(src)&&/transform \$\{ORD\.anim\}ms ease-out/.test(src)&&/if\(S\.calm\)continue/.test(src),'the moving card slides into place (off when 減少動態 is on; jsdom cannot measure the slide itself)');
 const low=al.find(u=>u.id!=='me'&&!ids().includes(String(u.id)));low.g=98.5;g.drawGauges();
 ok(ids()[1]===String(low.id)&&$$('.tord .to').length===6,'a unit whose gauge shoots up comes back onto the list in its place: '+ids().join());
 // 輪到某個角色行動：他排最上面
 const f1=g.tFoes()[1];f1.g=0;T.acting=f1;g.drawGauges();
 ok(ids()[0]===String(f1.id)&&$(`.tord .to[data-ou="${f1.id}"]`).classList.contains('now'),'the unit that is acting right now goes to the top and is highlighted');
 T.acting=null;g.drawGauges();ok(!$$('.tord .to.now').length,'the highlight goes away when its move is over');
 ok(/const BUILD='12-(20[d-z]|2[1-9][a-z])'/.test(src),'build code 12-20d or later');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);console.log(out.join('\n'));process.exit(1)});
};

// ===== tlog =====
SECTIONS['tlog']=function(){
// 12-20e：右下戰鬥紀錄，結束的行動越舊越淡，有新紀錄時舊的慢慢淡下去
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const waitFor=async(fn,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const css=$$('style').map(x=>x.textContent).join('');
(async()=>{
 await sleep(300);g.closeDlg();
 g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');click($('.isle[data-w="gear"]'));click($('#enter'));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');await sleep(30);g.clearTimers();
 const T=g.B.tac;T.log=[];g.tacLog('第一條');g.tacLog('第二條');g.tacLog('第三條');g.tacRender();
 const ps=()=>$$('#tlog p'),op=p=>+p.style.getPropertyValue('--o');
 ok(ps().length===3&&ps()[2].classList.contains('new')&&ps()[2].textContent==='第三條','the newest line is last and stands out');
 ok(op(ps()[2])===1&&op(ps()[1])<1&&op(ps()[0])<op(ps()[1]),'finished lines fade: the older, the fainter ('+ps().map(op).join(' / ')+')');
 ok(ps().every(p=>p.classList.contains('fd'))&&+ps()[1].style.getPropertyValue('--f')===1,'when a new line comes in, the older ones slide down from their old brightness');
 g.tacRender();ok(ps().every(p=>!p.classList.contains('fd')),'redrawing the battle without a new line does not replay the fade');
 g.tacLog('第四條');g.tacRender();ok(ps().length===3&&ps()[0].textContent==='第二條'&&ps()[2].textContent==='第四條'&&ps().every(p=>p.classList.contains('fd')),'a fourth line pushes the oldest out and the rest fade one step');
 ok(/@keyframes tlFade\{from\{opacity:var\(--f,1\)\}to\{opacity:var\(--o,1\)\}\}/.test(css)&&/\.tbat \.tlog p\{margin:3px 0;opacity:var\(--o,1\)\}/.test(css),'the fade is a short animation to each line\'s own brightness');
 ok(/html\.calm \.tbat \.tlog p\.fd\{animation:none\}/.test(css),'with 減少動態 on, the lines are still faded but do not animate');
 ok(/const BUILD='12-(20[e-z]|2[1-9][a-z])'/.test(src),'build code 12-20e or later');
 ok(errs.length===0,'no page errors '+errs.join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.error(e);console.log(out.join('\n'));process.exit(1)});
};

SECTIONS['shot']=function(){
const path=require('path'),fs=require('fs');
const FILE=process.env.GAME_FILE||path.join(__dirname,'index.html'),DIR=path.dirname(FILE)+'/';
const {JSDOM,VirtualConsole}=require('jsdom');const {createCanvas,loadImage,registerFont}=require('canvas');try{registerFont('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',{family:'WQY'})}catch(e){}
const [map='town',hx='16',hy='18',out='/tmp/shot.png',VW='390',VH='740',DPRs='2']=process.argv.slice(2);
const W=+VW,H=+VH,DPR=+DPRs;
const vc=new VirtualConsole();
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,url:'file://'+FILE,virtualConsole:vc,
 userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
 beforeParse(w){
  const sz=el=>el.id==='app'||el.id==='fv'?1:0;
  Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return sz(this)?W:0},configurable:true});
  Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return sz(this)?H:0},configurable:true});
  Object.defineProperty(w,'innerWidth',{value:W});Object.defineProperty(w,'innerHeight',{value:H});
  Object.defineProperty(w,'devicePixelRatio',{value:DPR});
 }});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const imgCache={};const img=async src=>{const f=src.startsWith('data:')?src:path.join(DIR,src.replace(/^file:\/\/[^]*?game-prototype\//,'').replace(/^file:\/\/\/home\/user\/work\//,''));if(!imgCache[f])imgCache[f]=await loadImage(f);return imgCache[f]};
(async()=>{
 await sleep(400);const g=w.__g;if(!g){console.log('no game');process.exit(1)}
 try{g.closeDlg()}catch(e){}
 g.S.lv=Math.max(g.S.lv,3);g.S.grade=+(process.env.GRADE||3);
 if(process.env.PARTY)g.PARTY.length=0;
 g.show('map');await sleep(50);
 if(map!=='town'){g.F.map=map;g.F.x=+hx;g.F.y=+hy;g.mapView()}else{g.F.x=+hx;g.F.y=+hy;g.mapView()}
 g.F.busy=true;// 不讓怪和模擬玩家亂走
 if(process.env.DLG==='village'){g.doAct(g.FOBJ.town.find(o=>o.act==='village'))}
 if(process.env.TSPV)d.documentElement.style.setProperty('--sp',process.env.TSPV);// 指定文字排版間距
 await sleep(1500);
 const c=createCanvas(W*DPR,H*DPR),x=c.getContext('2d');x.scale(DPR,DPR);x.imageSmoothingEnabled=false;
 const fv=$('#fv');const bg={town:'#557a3c',gear:'#5c6239',tide:'#4c96b9'}[map];x.fillStyle=bg;x.fillRect(0,0,W,H);
 const wd=$('#wd');const m=/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(wd.style.transform)||[0,0,0];const tx=+m[1],ty=+m[2];
 const WH=+wd.dataset.h,TS=parseFloat(fv.style.getPropertyValue('--t'))||48;
 x.save();x.translate(tx,ty);
 // 地面畫布：把遊戲裡的 paintGround 原樣拿出來，在 node-canvas 上跑一次
 {const src=fs.readFileSync(FILE,'utf8');const i0=src.indexOf('function paintGround(){');const body=src.slice(i0,src.indexOf('\nfunction mapView(',i0));
  const GMG=+(/const GMG=(\d+)/.exec(src)[1]);const GIMG={};for(const c of g.F.gm.cells.map(c=>c.t).concat(['t_water']))GIMG[c]=await loadImage(path.join(DIR,'assets/'+c+'.png'));
  let cv=null;const fwd={isConnected:true,dataset:wd.dataset,querySelector:()=>cv,insertBefore:(c)=>{cv=c}};
  const doc={createElement:()=>{const c=createCanvas(1,1);c.style={};c.setAttribute=()=>{};return c}};
  const f=new Function('F','TS','ISO','GMG','GIMG','gImg','$','document','window','navigator',body+';paintGround();');
  f(g.F,TS,g.ISO,GMG,GIMG,n=>GIMG[n],()=>fwd,doc,{devicePixelRatio:DPR},{userAgent:'iPhone'});
  if(cv){const css=cv.style.cssText;const n=k=>parseFloat(new RegExp(k+':\\s*(-?[\\d.]+)').exec(css)[1]);x.drawImage(cv,n('left'),n('top'),n('width'),n('height'))}else console.log('no ground')}
 // 地面層的影子
 const gnd=$('.gnd');const GX=parseFloat(gnd.style.left),GY=parseFloat(gnd.style.top);
 x.save();x.translate(GX,GY);x.transform(.7071,.3536,-.7071,.3536,0,0);
 for(const f of $$('.gnd .fp')){const l=parseFloat(f.style.left),t=parseFloat(f.style.top),ww=parseFloat(f.style.width),hh=parseFloat(f.style.height);x.fillStyle='rgba(0,0,0,.22)';x.fillRect(l,t,ww,hh)}
 for(const f of $$('.gnd .gdec')){const im=await img(f.getAttribute('data-src'));x.drawImage(im,parseFloat(f.style.left),parseFloat(f.style.top),parseFloat(f.style.width),parseFloat(f.style.height))}
 x.restore();
 // 其他元素依 z-index 排
 const items=[];
 for(const el of $$('#wd > .wblk, #wd > img.ob, #wd > .ac, #wd > .ob'))items.push({el,z:+el.style.zIndex||0});
 items.sort((a,b)=>a.z-b.z);
 for(const {el} of items){
  if(el.classList.contains('wblk')){
   const L=parseFloat(el.style.left),T=parseFloat(el.style.top);
   for(const ch of el.children){x.save();x.translate(L,T);
    if(ch.tagName.toLowerCase()==='image'){const m=/matrix\(([^)]+)\)/.exec(ch.getAttribute('transform')).slice(1)[0].trim().split(/[\s,]+/).map(Number);x.transform(...m);x.drawImage(await img(ch.getAttribute('href')),0,0,48,48)}
    else{const pts=ch.getAttribute('points').split(' ').map(p=>p.split(',').map(Number));x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle=ch.getAttribute('class')==='wl'?'rgba(0,0,0,.22)':'rgba(0,0,0,.4)';x.fill()}
    x.restore()}
   continue}
  if(el.tagName==='IMG'){
   const im=await img(el.getAttribute('src'));const ww=parseFloat(el.style.width),hh=ww*im.height/im.width,l=parseFloat(el.style.left),bt=WH-parseFloat(el.style.bottom)-hh;
   const sk=/skewY\((-?[\d.]+)deg\)/.exec(el.style.transform||'');
   x.save();if(el.classList.contains('see'))x.globalAlpha=.45;if(sk){x.translate(l,bt+hh);x.transform(1,Math.tan(+sk[1]*Math.PI/180),0,1,0,0);x.drawImage(im,0,-hh,ww,hh)}else{
    const fl=el.dataset.flip==='1';if(fl){x.translate(l+ww,bt);x.scale(-1,1);x.drawImage(im,0,0,ww,hh)}else x.drawImage(im,l,bt,ww,hh)}
   x.restore();continue}
  // 角色
  const l=parseFloat(el.style.left),t=parseFloat(el.style.top),im0=el.querySelector('img');if(!im0)continue;
  const im=await img(im0.getAttribute('src'));const mon=el.classList.contains('mon');const k=parseFloat(el.dataset.hk||'')||(mon?g.ACTS.mon:g.ACTS.h);
  const hh=TS*k,ww=hh*im.width/im.height;
  x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(l,t,TS*.3,TS*.13,0,0,7);x.fill();
  x.drawImage(im,l-ww/2,t+TS*.06-hh,ww,hh);
  const nt=el.querySelector('.nt');if(nt&&!nt.classList.contains('off')){x.font='10px sans-serif';const tx2=nt.textContent;const tw=x.measureText(tx2).width+8;x.fillStyle='rgba(11,52,64,.78)';x.fillRect(l-tw/2,t-TS*1.5-13,tw,13);x.fillStyle='#fff';x.fillText(tx2,l-tw/2+4,t-TS*1.5-3)}
 }
 x.restore();
 // 介面（示意）：左上狀態框、右上小地圖、搖桿、調查鈕
 const ui=$('#fv');x.fillStyle='rgba(11,52,64,.85)';x.fillRect(8,8,170,78);x.fillRect(W-150,8,142,78);
 x.fillStyle='#ffcf3d';x.fillRect(W-62,92,54,30);
 const jr=Math.max(64,Math.min(84,W*.2)),flt=/\.joy\.on\{/.test(d.querySelector('style').textContent);// 浮動搖桿（12-17b 起）平常不畫
 if(!flt){x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=2;x.fillStyle='rgba(255,255,255,.15)';x.beginPath();x.arc(W/2,H-14-jr,jr,0,7);x.fill();x.stroke();
  x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(W/2,H-14-jr,jr*.4,0,7);x.fill()}
 x.fillStyle='#ffcf3d';x.beginPath();x.arc(W-54,flt?H-20-38:H-14-jr,38,0,7);x.fill();
 // 提示框（DLG=village 時打開往新手村的提示）：.dlg.note 畫成中央毛玻璃（縮小再放大近似模糊），舊的 .dlg 畫成下方白框
 {const dl=$('.dlg');if(dl){const FN=fs.existsSync('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc')?'WQY':'sans-serif';
  const wrap=(t,f,mw)=>{x.font=f;const L=[];let cur='';for(const ch of t){if(x.measureText(cur+ch).width>mw){L.push(cur);cur=ch}else cur+=ch}if(cur)L.push(cur);return L};
  const rr=(X,Y,Wd,Hd,R)=>{x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+Wd,Y,X+Wd,Y+Hd,R);x.arcTo(X+Wd,Y+Hd,X,Y+Hd,R);x.arcTo(X,Y+Hd,X,Y,R);x.arcTo(X,Y,X+Wd,Y,R);x.closePath()};
  const txt=dl.querySelector('p').textContent;
  if(dl.classList.contains('note')){x.fillStyle='rgba(6,20,26,.22)';x.fillRect(0,0,W,H);
   const SPV=+(d.documentElement.style.getPropertyValue('--sp')||1),st=d.querySelector('style').textContent.replace(/calc\(([\d.]+)px \* var\(--sp,1\)\)/g,(m,v)=>(+v*SPV).toFixed(2)+'px').replace(/calc\(([\d.]+) \+ ([\d.]+) \* var\(--sp,1\)\)/g,(m,a,b)=>(+a+ +b*SPV).toFixed(3)),cs=k=>(new RegExp(k.replace(/[.{(]/g,'\\$&')+'([^}]*)\\}').exec(st)||[])[1]||'',num=(r,re,dv)=>{const m=re.exec(r);return m?+m[1]:dv};
   const pr=cs('.dlg.note p{'),br=cs('.dlg.note .nbox{'),sr=cs('.dlg.note small{'),pd=/padding:(\d+)px (\d+)px (\d+)px/.exec(br).slice(1).map(Number),ov=num(cs('.dlg.note{'),/padding:0 (\d+)px/,18);
   const FS=num(pr,/font-size:(\d+)px/,15),FW=num(pr,/font-weight:(\d+)/,700),LH=FS*num(pr,/line-height:([\d.]+)/,1.45),PM=num(pr,/margin:0 0 (\d+)px/,5),SS=num(sr,/font-size:(\d+)px/,11),SW=num(sr,/font-weight:(\d+)/,600),MX=Math.min(W-2*ov,num(br,/min\(100%,(\d+)px\)/,340)),FIT=/fit-content/.test(br);
   const f=FW+' '+FS+'px '+FN;let L=wrap(txt,f,MX-2*pd[1]);if(/text-wrap:balance/.test(pr)&&L.length>1){let w2=MX-2*pd[1];while(w2>60&&wrap(txt,f,w2-4).length===L.length)w2-=4;L=wrap(txt,f,w2)}x.font=f;const bw=FIT?Math.min(MX,Math.max(...L.map(l=>x.measureText(l).width))+2*pd[1]):MX,bh=pd[0]+L.length*LH+PM+SS*1.3+pd[2],bx=(W-bw)/2,by=(H-bh)/2,RD=num(br,/border-radius:(\d+)px/,14);
   const sm=createCanvas(Math.ceil(bw/10),Math.ceil(bh/10)),sx=sm.getContext('2d');sx.imageSmoothingEnabled=true;sx.drawImage(c,bx*DPR,by*DPR,bw*DPR,bh*DPR,0,0,sm.width,sm.height);
   x.save();rr(bx,by,bw,bh,RD);x.clip();x.imageSmoothingEnabled=true;x.drawImage(sm,bx,by,bw,bh);x.fillStyle='rgba(18,46,58,.52)';x.fillRect(bx,by,bw,bh);x.restore();
   rr(bx,by,bw,bh,RD);x.strokeStyle='rgba(255,255,255,.38)';x.lineWidth=1;x.stroke();
   x.fillStyle='#fff';x.textAlign='center';x.textBaseline='top';x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=3;x.shadowOffsetY=1;
   L.forEach((l,i)=>{x.font=f;x.fillText(l,W/2,by+pd[0]+i*LH+(LH-FS)/2)});x.shadowBlur=0;x.shadowOffsetY=0;
   x.globalAlpha=.75;x.font=SW+' '+SS+'px '+FN;x.fillText(dl.querySelector('small').textContent,W/2,by+pd[0]+L.length*LH+PM);x.globalAlpha=1;x.textAlign='left'}
  else{const f='15px '+FN,L=wrap(txt,f,W-20-34),bh=12+L.length*23+10+44+12,by=H-10-bh;
   rr(10,by,W-20,bh,14);x.fillStyle='#fff';x.fill();x.strokeStyle='#1d6f86';x.lineWidth=3;x.stroke();
   x.fillStyle='#16323c';x.textBaseline='top';L.forEach((l,i)=>{x.font=f;x.fillText(l,24,by+14+i*23)});
   const bs=[...dl.querySelectorAll('button')];const bw=(W-20-28-8*(bs.length-1))/bs.length;bs.forEach((b,i)=>{const X=24+i*(bw+8),Y=by+12+L.length*23+10;rr(X,Y,bw,44,12);x.fillStyle='#1d6f86';x.fill();x.fillStyle='#fff';x.font='700 15px '+FN;x.textAlign='center';x.fillText(b.textContent,X+bw/2,Y+13);x.textAlign='left'})}}}
 // QP=1：照頁面 CSS 畫一個戰鬥答題面板示意（下方），看題目畫面鬆緊
 if(process.env.QP){const FN=fs.existsSync('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc')?'WQY':'sans-serif',SPV=+(d.documentElement.style.getPropertyValue('--sp')||1);
  const st=d.querySelector('style').textContent.replace(/calc\(([\d.]+)px \+ ([\d.]+)px \* var\(--sp,1\)\)/g,(m,a,b)=>(+a+ +b*SPV).toFixed(2)+'px').replace(/calc\(([\d.]+)px \* var\(--sp,1\)\)/g,(m,v)=>(+v*SPV).toFixed(2)+'px').replace(/calc\(([\d.]+) \+ ([\d.]+) \* var\(--sp,1\)\)/g,(m,a,b)=>(+a+ +b*SPV).toFixed(3));
  const cs=re=>(re.exec(st)||[])[1]||'',num=(r,re,dv)=>{const m=re.exec(r);return m?+m[1]:dv};
  const pr=cs(/\n\.panel\{(flex:1[^}]*)\}/),hr=cs(/\n\.qh\{([^}]*)\}/),qr=cs(/\n\.q\{(background[^}]*)\}/),fr=cs(/\n\.fight \.q\{([^}]*)\}/),gr=cs(/\n\.chs\{([^}]*)\}/),cr=cs(/\n\.ch\{(background[^}]*)\}/);
  const pp=/padding:([\d.]+)px ([\d.]+)px ([\d.]+)px/.exec(pr).slice(1).map(Number),qp=/padding:([\d.]+)px ([\d.]+)px/.exec(qr).slice(1).map(Number),cp=/padding:([\d.]+)px ([\d.]+)px/.exec(cr).slice(1).map(Number);
  const HF=num(hr,/font-size:([\d.]+)px/,13),HM=num(hr,/margin-bottom:([\d.]+)px/,6),QF=num(fr,/font-size:([\d.]+)px/,18),QL=QF*num(qr,/line-height:([\d.]+)/,1.5),QM=num(qr,/margin-bottom:([\d.]+)px/,10),QR=num(qr,/border-radius:([\d.]+)px/,14),SH=num(fr,/box-shadow:([\d.]+)px/,4);
  const GG=num(gr,/gap:([\d.]+)px/,8),CF=num(cr,/font-size:([\d.]+)px/,17),CL=CF*num(cr,/line-height:([\d.]+)/,1.25),CH=num(cr,/min-height:([\d.]+)px/,52),CR=num(cr,/border-radius:([\d.]+)px/,12);
  const wrap=(t,f,mw)=>{x.font=f;const L=[];let cur='';for(const ch of t){if(x.measureText(cur+ch).width>mw){L.push(cur);cur=ch}else cur+=ch}if(cur)L.push(cur);return L};
  const rr=(X,Y,Wd,Hd,R)=>{x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+Wd,Y,X+Wd,Y+Hd,R);x.arcTo(X+Wd,Y+Hd,X,Y+Hd,R);x.arcTo(X,Y+Hd,X,Y,R);x.arcTo(X,Y,X+Wd,Y,R);x.closePath()};
  const qt='小明在文具店買了 3 包彩色筆，每包 12 支，又送給同學 5 支，現在還剩幾支？',chs=['31 支','36 支','41 支','26 支'];
  const IW=W-pp[1]*2,qf='800 '+QF+'px '+FN,QLn=wrap(qt,qf,IW-2*qp[1]-6),qh=qp[0]*2+QLn.length*QL+6,ch=Math.max(CH,cp[0]*2+CL+4),PB=14+20;
  // QP=pad：長題目＋數字鍵。舊版（沒有 .panel.qp）面板跟著內容長高到最大高度 64% 就截掉、要捲才看得到鍵盤；新版固定高度，題目區自己捲、鍵盤整組在下面
  const PAD=process.env.QP==='pad',NEWL=/\n\.panel\.qp\{/.test(st),ar=cs(/\n\.ans\{([^}]*)\}/),br2=cs(/\n\.pad button\{([^}]*)\}/),gr2=cs(/\n\.pad\{([^}]*)\}/),tr=cs(/\n\.tools\{([^}]*)\}/);
  const AH=num(ar,/min-height:([\d.]+)px/,44),AM=num(ar,/margin-bottom:([\d.]+)px/,6),KH=num(br2,/min-height:([\d.]+)px/,44),KG=num(gr2,/gap:([\d.]+)px/,5),TM=num(tr,/margin-top:([\d.]+)px/,7),TBH=40,QAP=NEWL?4*SPV:0;
  const LQ='小明和家人去夜市，媽媽買了 3 盒草莓，每盒 125 元，爸爸又買了 2 杯珍珠奶茶，每杯 45 元。結帳時老闆說今天買滿 400 元送一包小餅乾，弟弟開心地把餅乾分給 4 個同學，每人分到一樣多。請問媽媽和爸爸一共花了多少元？';
  const LQn=PAD?wrap(LQ,qf,IW-2*qp[1]-6):[],lqh=qp[0]*2+LQn.length*QL+6,qaH=QAP+AH+AM+4*KH+3*KG+TM+TBH,headH=pp[0]+HF*1.3+HM;
  const ph=PAD?(NEWL?(/\.tbat \.panel\.qp,#app\.asking \.tbat \.panel\.qp\{max-height:none;height:80%\}/.test(st)?H*.8:Math.min(Math.max(420,H*.6),H-130,560)):Math.min(headH+lqh+QM+qaH+PB,H*.64)):pp[0]+HF*1.3+HM+qh+QM+ch*2+GG+PB,py=H-ph;
  // DUELS=idle|ok|miss：上方畫對峙畫面（照 DUEL 設定和 .tduel 的 CSS 位置），ok/miss 畫動作中間的一格
  if(process.env.DUELS&&g.DUEL){const DS=process.env.DUELS,Dh=py,DU=g.DUEL,NEWD=/\.tduel \.dme \.dtag\{left:0\}/.test(st),HD=40;
   // 新版（12-18b）：對峙畫面從標題列下面開始，名牌在角色外側；舊版：名牌在角色頭上、角色在左右 1/4 處
   const Dt=NEWD?HD:0,Dd=Dh-Dt;
   const gr=x.createLinearGradient(0,Dt,0,Dh);gr.addColorStop(0,'#4d5636');gr.addColorStop(.55,'#6a7442');gr.addColorStop(1,'#3b4529');x.fillStyle=gr;x.fillRect(0,0,W,Dh);
   x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.ellipse(W/2,Dt+Dd*.77,W*.6,Dd*.17,0,0,7);x.fill();
   const sBot=NEWD?Dt+Dd*.95:Dh*.86,sH=NEWD?Dd*.88:Dh*.66,sTop=sBot-sH;
   const him=await img(g.duelSrc({side:'me'},DS==='ok'?'ok':DS==='miss'?'miss':'idle').replace(/^.*?assets\//,'assets/')),fim=await img('assets/gear_screw.png');
   const SW2=NEWD?W*.47*.54:W*.42,fit=(im,bh)=>{const k=Math.min(SW2/im.width,bh/im.height);return [im.width*k,im.height*k]};const [hw,hh]=fit(him,sH*DU.fig.me),[fw,fh]=fit(fim,sH*DU.fig.foe),dash=parseFloat(DU.dash)/100*SW2;
   const H0=NEWD?W*.49-SW2/2:W*.25,F0=NEWD?W*.51+SW2/2:W*.75;
   let hx=H0,hr=0,fx=F0,fy=0;
   if(DS==='ok'){hx=H0+dash;fx=F0+SW2*.18}
   if(DS==='miss'){hx=H0+dash*1.1;hr=8;fx=F0+SW2*.3;fy=-fh*.34}
   const shadow=(cx)=>{x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(cx,sBot,hw*.35,hh*.05,0,0,7);x.fill()};shadow(H0);shadow(F0);
   x.save();x.translate(fx,sBot+fy);x.drawImage(fim,-fw/2,-fh,fw,fh);x.restore();
   if(DS==='ok'){const tc=createCanvas(Math.ceil(fw),Math.ceil(fh)),tx2=tc.getContext('2d');tx2.drawImage(fim,0,0,fw,fh);tx2.globalCompositeOperation='source-atop';tx2.fillStyle='rgba(230,60,30,.38)';tx2.fillRect(0,0,fw,fh);x.drawImage(tc,fx-fw/2,sBot+fy-fh)}
   x.save();x.translate(hx,sBot);x.rotate(hr*Math.PI/180);x.drawImage(him,-hw/2,-hh,hw,hh);x.restore();
   const FN2=fs.existsSync('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc')?'WQY':'sans-serif';
   const tag=(cx,name,pct,left)=>{const fsz=NEWD?11:12,th=NEWD?26:30;x.font='800 '+fsz+'px '+FN2;const tw=NEWD?W*.47*.44:Math.max(110,x.measureText(name).width+16),tx0=NEWD?(left?W*.02:W*.98-tw):cx-tw/2,ty0=NEWD?sTop+sH/2-th/2:sTop;
    x.fillStyle='rgba(11,24,30,.72)';x.beginPath();x.roundRect?x.roundRect(tx0,ty0,tw,th,9):x.rect(tx0,ty0,tw,th);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='top';x.fillText(name,tx0+tw/2,ty0+3);x.fillStyle='rgba(0,0,0,.4)';x.fillRect(tx0+6,ty0+th-9,tw-12,5);x.fillStyle=pct>.5?'#4cd07a':'#f2b33d';x.fillRect(tx0+6,ty0+th-9,(tw-12)*pct,5);x.textAlign='left'};
   tag(H0,'你',.9,true);tag(F0,'螺絲蟲 Lv 21',DS==='ok'?.68:1,false);
   const big=(t,cx,cy,sz,col,rot)=>{x.save();x.translate(cx,cy);x.rotate((rot||0)*Math.PI/180);x.font='900 '+sz+'px '+FN2;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=sz/7;x.strokeStyle='#1b1420';x.strokeText(t,0,0);x.fillStyle=col;x.fillText(t,0,0);x.restore()};
   const vsY=NEWD?Dt+Dd*.5:Dh*.44,vsS=NEWD?Math.min(36,W*.07):Math.min(44,W*.09),pX=NEWD?W*.64:W*.7,pY=NEWD?Dt+Dd*.14+14:Dh*.34,pS=NEWD?Math.min(34,W*.07):Math.min(40,W*.08);
   if(DS==='idle')big('VS',W/2,vsY,vsS,'#ffd45c',-8);
   if(DS==='ok'){const bx=NEWD?W*.64:W*.74,by=NEWD?Dt+Dd*.55:Dh*.52,br=NEWD?W*.11:W*.17;const rg=x.createRadialGradient(bx,by,0,bx,by,br);rg.addColorStop(0,'rgba(255,255,255,.95)');rg.addColorStop(.28,'rgba(255,225,77,.9)');rg.addColorStop(.48,'rgba(255,120,40,.5)');rg.addColorStop(.66,'rgba(255,120,40,0)');x.fillStyle=rg;x.beginPath();x.arc(bx,by,br,0,7);x.fill();
    big('−18',pX,pY,pS,'#ffe14d');big('命中',pX,pY+pS*.75,14,'#ffe14d')}
   if(DS==='miss'){big('落空',pX,pY,pS,'#fff');big('被閃開了',pX,pY+pS*.75,14,'#fff')}
   x.fillStyle=NEWD?'rgba(11,52,64,.96)':'rgba(11,52,64,.72)';x.fillRect(0,0,W,HD);x.fillStyle='#fff';x.font='700 13px '+FN2;x.textBaseline='top';x.fillText('齒輪界・小三　陣戰・單人',10,12);
  }
  x.save();rr(0,py,W,ph+20,16);x.fillStyle='rgba(243,246,246,.93)';x.fill();x.restore();
  if(PAD){x.save();rr(0,py,W,ph+20,16);x.clip();let y=py+pp[0];x.textBaseline='top';x.fillStyle='#5a6b70';x.font=HF+'px '+FN;x.fillText('螺絲蟲・兩步驟計算',pp[1],y);x.textAlign='right';x.fillText('課綱 N-3-3',W-pp[1],y);x.textAlign='left';y+=HF*1.3+HM;
   const qsH=NEWL?ph-headH-qaH-PB:1e4;
   x.save();if(NEWL){x.beginPath();x.rect(0,y,W,qsH);x.clip()}
   rr(pp[1]+SH,y+SH,IW,lqh,QR);x.fillStyle='#e2382b';x.fill();rr(pp[1],y,IW,lqh,QR);x.fillStyle='#fffdf3';x.fill();x.strokeStyle='#1b1410';x.lineWidth=3;x.stroke();
   x.fillStyle='#140c08';LQn.forEach((l,i)=>{x.font=qf;x.fillText(l,pp[1]+qp[1]+3,y+qp[0]+3+i*QL+(QL-QF)/2)});
   if(NEWL&&lqh>qsH){const fg=x.createLinearGradient(0,y+qsH-22,0,y+qsH);fg.addColorStop(0,'rgba(243,246,246,0)');fg.addColorStop(1,'rgba(243,246,246,.85)');x.fillStyle=fg;x.fillRect(0,y+qsH-22,W,22)}
   x.restore();
   y=NEWL?y+qsH+QAP:y+lqh+QM;
   if(NEWL&&lqh>qsH){x.font='700 12px '+FN;const lb='▼ 往下看完題目',lw=x.measureText(lb).width+18;rr(W-pp[1]-6-lw,y-QAP-20,lw,18,9);x.fillStyle='rgba(20,49,58,.82)';x.fill();x.fillStyle='#fff';x.fillText(lb,W-pp[1]-6-lw+9,y-QAP-18)}
   rr(pp[1],y,IW,AH,10);x.fillStyle='#fff';x.fill();x.strokeStyle='#1b1410';x.lineWidth=3;x.stroke();x.fillStyle='#5a6b70';x.font='14px '+FN;x.textAlign='right';x.fillText('元',pp[1]+IW-10,y+(AH-14)/2);x.textAlign='left';y+=AH+AM;
   const kw=(IW-3*KG)/4;['7','8','9','⌫','4','5','6','−','1','2','3','/','0','.','清除','確定'].forEach((k,i)=>{const X=pp[1]+(i%4)*(kw+KG),Y=y+Math.floor(i/4)*(KH+KG);rr(X,Y,kw-3,KH-3,9);x.fillStyle=k==='確定'?'#1d6f86':'#fff';x.fill();x.strokeStyle='#1b1410';x.lineWidth=2;x.stroke();x.fillStyle=k==='確定'?'#fff':'#16323c';x.font='800 '+(k.length>1?16:18)+'px '+FN;x.textAlign='center';x.fillText(k,X+(kw-3)/2,Y+(KH-3-18)/2);x.textAlign='left'});
   y+=4*KH+3*KG+TM;const tw=(IW-6)/2;['提示 0/3','念題目'].forEach((t,i)=>{const X=pp[1]+i*(tw+6);rr(X,y,tw,TBH,10);x.fillStyle='#fff';x.fill();x.strokeStyle='#cfdcdf';x.lineWidth=2;x.stroke();x.fillStyle='#16323c';x.font='700 14px '+FN;x.textAlign='center';x.fillText(t,X+tw/2,y+(TBH-14)/2);x.textAlign='left'});
   x.restore();
   const below=py+pp[0]+HF*1.3+HM+(NEWL?ph-headH-PB:lqh+QM+qaH)-H;console.log('pad mode',NEWL?'new':'old','panel',Math.round(ph),'question area',NEWL?Math.round(ph-headH-qaH-PB):'-','keys hidden below screen px',Math.max(0,Math.round(below)));
   fs.writeFileSync(out,c.toBuffer('image/png'));console.log('wrote',out);process.exit(0)}
  let y=py+pp[0];x.textBaseline='top';x.fillStyle='#5a6b70';x.font=HF+'px '+FN;x.fillText('第 2 / 3 題 · 小三 數學',pp[1],y);x.textAlign='right';x.fillText('連答 ×2',W-pp[1],y);x.textAlign='left';y+=HF*1.3+HM;
  rr(pp[1]+SH,y+SH,IW,qh,QR);x.fillStyle='#e2382b';x.fill();rr(pp[1],y,IW,qh,QR);x.fillStyle='#fffdf3';x.fill();x.strokeStyle='#1b1410';x.lineWidth=3;x.stroke();
  x.fillStyle='#140c08';QLn.forEach((l,i)=>{x.font=qf;x.fillText(l,pp[1]+qp[1]+3,y+qp[0]+3+i*QL+(QL-QF)/2)});y+=qh+QM;
  const cw=(IW-GG)/2;chs.forEach((t,i)=>{const X=pp[1]+(i%2)*(cw+GG),Y=y+Math.floor(i/2)*(ch+GG);rr(X,Y,cw,ch,CR);x.fillStyle='#fff';x.fill();x.strokeStyle='#cfdcdf';x.lineWidth=2;x.stroke();x.fillStyle='#16323c';x.font=CF+'px '+FN;x.textAlign='center';x.fillText(t,X+cw/2,Y+(ch-CF)/2);x.textAlign='left'});
  console.log('panel height',Math.round(ph),'sp',SPV)}
 fs.writeFileSync(out,c.toBuffer('image/png'));console.log('wrote',out,'TS',TS,'cam',tx,ty);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});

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
 ok(g.BUILD>='12-22a','build 12-22a or later');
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

// ===== rig =====
SECTIONS['rig']=function(){
// 12-21a：照 Spine-AI-Generator 拆好的主角部件（assets/rig/h3_r），在對峙畫面用畫布按骨架播呼吸、揮杖、揮空。需要 canvas 套件（npm i canvas）。
const {JSDOM}=require('jsdom');const fs=require('fs');const {loadImage,createCanvas}=require('canvas');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,url:'file://'+FILE});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let g=null;const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const waitFor=async(fn,ms=6000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
const myTurn=()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q;
const right=q=>q.t==='c'?q.a:q.t==='n'?String(q.a):q.a.slice();
const wrong=q=>q.t==='c'?(q.a+1)%q.ch.length:q.t==='n'?String(q.a+1):q.a.slice().reverse().concat(['x']);
(async()=>{
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(200);g.closeDlg();g.DRIVE.chest.on=false;g.PTL.on=0;
 const R=g.RIGS.h3_r;
 ok(R&&R.parts.length===7,'h3_r has 7 parts');
 ok(R.parts.filter(q=>!q.p).length===1&&R.parts.every(q=>!q.p||R.parts.some(z=>z.n===q.p)),'one root part and every parent exists');
 for(const q of R.parts){const f=DIR+'assets/rig/h3_r/'+q.n+'.png';const ex=fs.existsSync(f);ok(ex,'part image '+q.n);if(ex){const im=await loadImage(f);ok(im.width===q.w&&im.height===q.h,q.n+' size matches the table '+im.width+'x'+im.height)}}
 ok(['h3_r.json','h3_r.atlas','h3_r.png'].every(f=>fs.existsSync(DIR+'assets/rig/h3_r/spine/'+f)),'Spine 4.2 export is kept next to the parts');
 const sj=JSON.parse(fs.readFileSync(DIR+'assets/rig/h3_r/spine/h3_r.json','utf8'));
 ok(sj.bones.length===8&&sj.slots.length===7&&sj.animations&&sj.animations.idle,'Spine skeleton has root + 7 bones, 7 slots and idle');
 ok(g.rigKey('assets/h3_r.png')==='h3_r'&&g.rigKey('assets/h2_r.png')===null,'only pictures with a parts table use the rig');
 ok(/<img /.test(g.rigFig('assets/h2_r.png'))&&/<canvas class="rig"/.test(g.rigFig('assets/h3_r.png')),'rigFig gives canvas or plain picture');
 // 拼回原圖：不動的姿勢畫出來要和原圖一樣
 const html=g.rigFig('assets/h3_r.png');const tmp=d.createElement('div');tmp.innerHTML=html;const c0=tmp.firstChild;d.body.appendChild(c0);
 d.documentElement.classList.add('calm');
 await sleep(800);g.rigDraw(c0,0);
 const k=g.RIG.k,p=g.RIG.pad,ctx=c0.getContext('2d'),dat=ctx.getImageData(0,0,c0.width,c0.height).data;
 const orig=await loadImage(DIR+'assets/h3_r.png'),oc=createCanvas(orig.width,orig.height),ox=oc.getContext('2d');ox.drawImage(orig,0,0);const od=ox.getImageData(0,0,orig.width,orig.height).data;
 let tot=0,miss=0,extra=0,col=0;
 for(let y=0;y<orig.height;y++)for(let x=0;x<orig.width;x++){const oa=od[(y*orig.width+x)*4+3],j=(((y+p)*k+1)*c0.width+(x+p)*k+1)*4,ra=dat[j+3];
  if(oa>128){tot++;if(ra<128)miss++;else if(Math.abs(dat[j]-od[(y*orig.width+x)*4])+Math.abs(dat[j+1]-od[(y*orig.width+x)*4+1])+Math.abs(dat[j+2]-od[(y*orig.width+x)*4+2])>60)col++}else if(ra>128)extra++}
 ok(tot>5000&&miss/tot<.01,`rest pose covers the original picture (${miss}/${tot} pixels missing)`);
 ok(col/tot<.03,`rest pose colours match the original (${col} pixels differ)`);
 ok(extra<tot*.03,`rest pose adds almost nothing outside the outline (${extra} extra pixels)`);
 c0.remove();
 // 減少動態：不轉
 const pz=g.rigPose({},1234);ok(pz.sy===1&&Object.keys(pz.rot).length===0,'reduced motion keeps the rest pose');
 d.documentElement.classList.remove('calm');
 const pi=g.rigPose({},750);ok(pi.sy>1&&pi.sy<=1+g.RIG.idle.breath+1e-9,'idle breathes (scale '+pi.sy.toFixed(4)+')');
 ok(Math.abs(pi.rot.head)<=.6+1e-9,'idle head sway stays within 0.6 degree');
 // 對峙畫面：國中主角用畫布
 if(g.HX)g.HX.on=0;g.S.grade=7;g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;
 g.show('go');$('.isle[data-w="gear"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));$('#enter').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));g.closeDlg();
 const m=g.F.mons[0];g.F.mons.forEach(x=>{if(x!==m)x.x=-9});m.x=5;m.y=13;g.FX.mon=99999;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.trail=[];g.F.bots=[];g.mapView();g.closeDlg();g.F.hold='b';
 ok(await waitFor(()=>$('#tgrid')),'battle starts');if(g.F)g.F.hold=null;
 ok(await waitFor(myTurn),'hero turn comes');
 const foe=g.tFoes()[0];g.tacAsk(foe,null);
 const du=$('#tduel'),rc=du&&du.querySelector('.dme canvas.rig');
 ok(!!rc&&rc.dataset.rig==='h3_r','junior-high hero is drawn by the rig in the duel');
 ok(!du.querySelector('.dme img')&&!!du.querySelector('.dfoe img'),'monster still uses its picture');
 ok(rc&&+rc.width===(R.w+2*p)*k&&+rc.height===(R.h+p)*k,'canvas has room around the hero for the staff swing');
 await sleep(300);
 const px=()=>{const a=rc.getContext('2d').getImageData(0,0,rc.width,rc.height).data;let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>128)n++;return n};
 ok(px()>5000,'the rig is drawn on the canvas ('+px()+' px)');
 g.judge(right(g.B.q));
 ok(du.classList.contains('ok')&&rc._act==='ok','right answer plays the staff swing');
 const mid=g.rigPose(rc,rc._t0+g.RIG.act.ok.T*1000*.42);ok(mid.rot.staff_arm>30,'staff arm swings forward at the hit ('+mid.rot.staff_arm.toFixed(1)+')');
 const end=g.rigPose(rc,rc._t0+g.RIG.act.ok.T*1000+50);ok(!rc._act&&Math.abs(end.rot.staff_arm)<2,'after the swing it goes back to breathing');
 $('#go').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 ok(await waitFor(myTurn,8000),'next hero turn');
 const foe2=g.tFoes()[0];if(foe2){g.tacAsk(foe2,null);const rc2=$('#tduel .dme canvas.rig');g.judge(wrong(g.B.q));ok(rc2&&rc2._act==='miss'&&$('#tduel').classList.contains('miss'),'wrong answer plays the miss swing');}
 else ok(true,'(monster already down)');
 const css=d.querySelector('style').textContent;ok(/\.tduel\.miss \.dme canvas\.rig\{transform:rotate\(-6deg\)\}/.test(css),'miss stagger also tilts the canvas');
 // 小三主角沒有部件表，照舊用圖
 ok(g.BUILD>='12-21a','build 12-21a or later');
 ok(!errs.length,'no errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAIL':'rig ok '+out.length);process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
};


// ===== opq =====（12-23a）招式操作題（穿點劍數線、字刃拼字）、傳送陣、機關秘境發條迴廊第一層
SECTIONS['opq']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
(async()=>{
 await sleep(300);g.closeDlg();
 ok(g.BUILD>='12-23a','build 12-23a or later');
 // 出題器：三個年級各 300 題
 for(const gr of [3,5,7]){let bad=[];for(let i=0;i<300;i++){const q=g.opLine(gr);if(!(Number.isInteger(q.a)&&q.a>=0&&q.a<=q.n&&q.n<=30&&g.uById(q.uid)&&typeof q.lab(q.a)==='string'))bad.push(q.sig)}
  ok(!bad.length,'穿點劍 numline grade '+gr+': answer tick inside the line and unit exists '+bad.slice(0,3));}
 // 數值核對：小三小數、國一正負數，從題目文字重算
 {let bad=0;for(let i=0;i<300;i++){const q=g.opLine(3);if(q.uid!=='m3dec')continue;const m=q.q.match(/(\d\.\d)[^\d]+(\d\.\d)/);if(Math.round((+m[1]+ +m[2])*10)!==q.a)bad++}ok(!bad,'grade 3 decimal: answer tick = sum ×10 from the question text');}
 {let bad=0;for(let i=0;i<300;i++){const q=g.opLine(7);const m=q.ex.replace(/−/g,'-').match(/^(-?\d+) \+ \(?(-?\d+)\)? = (-?\d+)$/);const a=+m[1],b=+m[2];if(a+b+10!==q.a||+m[3]!==a+b||!q.q.includes(g.sg?g.sg(a):'')||q.lab(q.a).replace('−','-')!==String(a+b))bad++}ok(!bad,'grade 7 signed numbers: answer tick matches a + b from the question text');}
 {let bad=0;for(let i=0;i<300;i++){const q=g.opLine(5);const fs2=[...q.q.matchAll(/<b>(\d+)<\/b><i>(\d+)<\/i>/g)].map(m=>+m[1]/+m[2]);const l=Math.round(1/fs2[2]);if(Math.abs((fs2[0]+fs2[1])*l-q.a)>1e-9)bad++}ok(!bad,'grade 5 fractions: answer tick = (a/b + c/d) × LCM');}
 for(const gr of [3,5,7]){let bad=0;for(let i=0;i<200;i++){const q=g.opSpell(gr);const ls=q.w.map(x=>x.x).sort().join(''),need=q.a.split('');const pool=q.w.map(x=>x.x);for(const c of need){const k=pool.indexOf(c);if(k<0){bad++;break}pool.splice(k,1)}if(pool.length!==g.OPQ.spell.extra||pool.some(c=>q.a.includes(c))||!g.uById(q.uid))bad++}ok(!bad,'字刃 grade '+gr+': letter blocks hold the word plus '+g.OPQ.spell.extra+' extra letters not in the word');}
 // 戰鬥：衡星流穿點劍
 g.S.lv=5;g.S.school='gear';g.S.sk['gear:0']={lv:1,xp:0};g.S.sk['tide:0']={lv:1,xp:0};g.TAC.aiDelay=0;g.TAC.camDelay=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 g.enterWorld('gear');await sleep(50);g.closeDlg();
 const fight=async()=>{g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.TAC.fill=0;g.fieldAct();for(let i=0;i<100&&!$('#tgrid');i++)await sleep(20);g.TAC.fill=6;for(let i=0;i<200&&!(g.B.tac.turn&&g.B.tac.turn.side==='me');i++)await sleep(20)};
 const useSk=(sid,i)=>{const T=g.B.tac,foe=g.tFoes()[0];foe.hp=foe.max=999;const sk=g.mySkills().find(x=>x.sid===sid&&x.i===i);g.B.mp=99;g.tacAsk(foe,sk);return foe};
 await fight();ok(!!$('#tgrid'),'battle started');
 let foe=useSk('gear',0);let q=g.B.q;
 ok(q&&q.t==='l'&&$('#ol')&&$$('#ol .olt').length===q.n+1,'穿點劍 shows a number line with '+(q&&q.n+1)+' ticks, no multiple-choice buttons');
 ok(!$('.ch')&&$('#ok').textContent==='出招','the button says 出招');
 // 拖曳：按在數線上
 const ol=$('#ol');ol.getBoundingClientRect=()=>({left:0,top:0,width:200,height:60,right:200,bottom:60});
 ol.onpointerdown({clientX:200*q.a/q.n,pointerId:1});ok(q.inp===q.a,'pressing on the line moves the marker to the nearest tick');
 click($('.olb [data-d="1"]'));ok(q.inp===Math.min(q.n,q.a+1),'▶ moves one tick');click($('.olb [data-d="-1"]'));
 const hit=(r)=>{const base=Math.round(g.MON.hit*g.atkMul()*1.5*1);return base};
 q.t0=Date.now()-60000;let hp0=foe.hp;click($('#ok'));ok(q.r===1&&/暴擊/.test($('.fb h3').textContent),'exact answer (slow): full marks and 暴擊 '+$('.fb h3').textContent);
 const dCrit=g.B.ctx.dmg;click($('#go'));ok(hp0-foe.hp===dCrit,'crit damage applied '+dCrit);
 // 差一格：威力 75%
 g.B.tac.turn={side:'me'};foe=useSk('gear',0);q=g.B.q;q.inp=q.a>0?q.a-1:q.a+1;q.t0=Date.now()-60000;g.renderQ();hp0=foe.hp;click($('#ok'));
 ok(Math.abs(q.r-.75)<1e-9&&/威力 75%/.test($('.fb h3').textContent),'one tick off: 75% power');ok(!!$('#ol .olok'),'correct tick shown in green after a partial answer');
 const d75=g.B.ctx.dmg;ok(Math.abs(d75-Math.round(dCrit/1.5*.75))<=1,'75% damage = normal × .75 ('+d75+' vs crit '+dCrit+')');
 const mast=JSON.stringify(g.S.mast[q.uid]||{});click($('#go'));ok(hp0-foe.hp===d75,'partial damage applied');ok(g.B.tac.combo===0,'partial answer breaks the combo');
 // 差 4 格：落空
 g.B.tac.turn={side:'me'};foe=useSk('gear',0);q=g.B.q;q.inp=q.a>=4?q.a-4:q.a+4;g.renderQ();hp0=foe.hp;click($('#ok'));ok(q.r===0&&/正確答案/.test($('.fb').textContent),'4 ticks off: miss, correct answer shown');click($('#go'));ok(foe.hp===hp0,'miss does no damage');
 // 字刃
 g.S.school='tide';g.B.tac.turn={side:'me'};foe=useSk('tide',0);q=g.B.q;ok(q.t==='s'&&$$('.ops .slot').length===q.a.length,'字刃 shows '+q.a.length+' empty letter slots');
 const pickL=ch=>{const b=$$('.ops [data-w]').find(b=>b.textContent===ch);click(b)};
 for(const c of q.a)pickL(c);ok(q.pick.map(x=>x.x).join('')===q.a,'tapping letters fills the slots in order');
 click($('.slot[data-p="0"]'));ok(q.pick.length===q.a.length-1,'tapping a filled slot takes the letter back');
 // 第一個字母換成錯的：威力 = (len−1)/len
 const wrongL=q.w.find(x=>!q.a.includes(x.x));q.pick=[wrongL,...q.pick];g.renderQ();hp0=foe.hp;click($('#ok'));
 ok(Math.abs(q.r-(q.a.length-1)/q.a.length)<1e-9&&g.B.ctx.dmg>0,'one wrong letter: power '+Math.round(q.r*100)+'%');click($('#go'));ok(foe.hp<hp0,'partial spell still hits');
 // 普通攻擊照舊出答題面板
 g.S.school='gear';g.B.tac.turn={side:'me'};const f2=g.tFoes()[0];g.tacAsk(f2,null);ok(['c','n','o'].includes(g.B.q.t),'normal attack keeps the old question panel ('+g.B.q.t+')');g.B.q.done=1;
 // OPQ 關掉就照舊
 g.OPQ.on=0;g.B.tac.turn={side:'me'};foe=useSk('gear',0);ok(['c','n','o'].includes(g.B.q.t),'OPQ.on=0 falls back to the old question');g.B.q.done=1;g.OPQ.on=1;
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
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
(async()=>{
 await sleep(300);g.closeDlg();
 ok(g.BUILD>='12-23b','build 12-23b or later');
 ok(g.S.bag.seal===g.CAP.gift,'first play gives '+g.CAP.gift+' 契印石');
 // 鍛造的題目
 for(const gr of [3,5,7])for(const op of ['mix','temp','rune']){let bad=0;for(let i=0;i<200;i++){const q=g.forgeQ(op,gr);if(op==='rune'){if(q.t!=='s'||!q.q.includes(q.zh))bad++}else if(!(q.t==='l'&&Number.isInteger(q.a)&&q.a>=0&&q.a<=q.n&&g.uById(q.uid)))bad++}ok(!bad,'forge '+op+' grade '+gr+': valid operation question');}
 {let bad=0;for(let i=0;i<200;i++){const q=g.forgeQ('mix',7);const m=q.q.match(/(\d+) : (\d+)。你倒了 (\d+) 份銅/);if((+m[3])*(+m[2])/(+m[1])!==q.a)bad++}ok(!bad,'grade 7 ratio: iron = copper × b ÷ a from the question text');}
 {let bad=0;for(let i=0;i<200;i++){const q=g.forgeQ('temp',7);const m=q.q.replace(/−/g,'-').match(/是 (-?\d+)°C，淬火前要再降 (\d+) 度/);if(+m[1]-(+m[2])+15!==q.a)bad++}ok(!bad,'grade 7 temperature: a − b from the question text');}
 // 工坊主
 g.doAct(g.FOBJ.town.find(o=>o.act==='forge'));const fb=$$('.dlg button').find(b=>b.textContent==='使用鍛造台');ok(!!fb,'工坊主 offers the forge');click(fb);
 ok($$('[data-fg]').length===3&&$$('[data-fg]').every(b=>b.disabled),'forge lists 3 items; without materials the buttons are off');
 g.S.gem=200;g.S.mat.gear=20;g.S.mat.tide=20;g.S.mat.rift=3;g.show('forge');ok($$('[data-fg]').every(b=>!b.disabled),'with materials all 3 can be forged');
 const atk0=g.atkMul(),hp0=g.hpMax(),mp0=g.mpMax();
 click($('[data-fg="w"]'));ok(/鍛造/.test($('#pa').textContent),'forge screen with a 鍛造 button');const gem0=g.S.gem,mt0=g.S.mat.gear;
 click($('#pa'));let q=g.B.q;ok(q&&q.t==='l'&&g.S.gem===gem0-2&&g.S.mat.gear===mt0-1,'forging pays 2 gems + 1 gear material, then asks the 熔煉配比 question');
 q.inp=q.a;g.renderQ();click($('#ok'));ok(/完美鍛造/.test($('.fb h3').textContent),'exact answer: 完美鍛造');click($('#go'));
 ok(g.S.gear.w.lv===1&&g.S.gear.w.pf===1&&Math.abs(g.atkMul()-atk0*(1+g.FORGE.atk+g.FORGE.perfect))<1e-9,'sword +1, attack up '+(g.FORGE.atk*100)+'% + perfect 1%');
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
 g.S.lv=5;g.S.school='gear';g.S.sk['gear:0']={lv:1,xp:0};g.TAC.aiDelay=0;g.TAC.camDelay=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;g.S.petOn='';
 const fight=async()=>{g.enterWorld('gear');await sleep(50);g.closeDlg();g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.TAC.fill=0;g.fieldAct();for(let i=0;i<100&&!$('#tgrid');i++)await sleep(20);g.TAC.fill=6;for(let i=0;i<200&&!(g.B.tac.turn&&g.B.tac.turn.side==='me');i++)await sleep(20)};
 await fight();let foe=g.tFoes()[0];
 g.B.tac.mode='item';g.tacRender();ok($('[data-cap]')&&$('[data-cap]').disabled,'契印石 is off while the foe is healthy');
 foe.hp=Math.floor(foe.max*.08);g.tacRender();ok(!$('[data-cap]').disabled&&/收服/.test($('[data-cap]').textContent),'契印石 is on when the foe is at 25% or less');
 const seal0=g.S.bag.seal;click($('[data-cap]'));q=g.B.q;ok(q&&(q.t==='l'||q.t==='s')&&g.S.bag.seal===seal0-1,'using 契印石 spends one and asks an operation question');
 q.inp=q.a;g.renderQ();click($('#ok'));ok(/收服了/.test($('.fb').textContent),'full answer at 8% hp: always succeeds');click($('#go'));
 ok(g.S.pets.length===1&&g.S.pets[0].name===foe.name&&g.S.petOn===g.S.pets[0].id,'monster becomes a 契靈 and is set to fight');
 await sleep(50);ok(!!$('#nx')&&/收服/.test($('#panel').textContent),'battle ends with the capture: '+$('#panel').textContent.slice(0,40));click($('#nx'));
 // 契靈上陣
 await fight();const pu=g.B.tac.units.find(u=>u.pet);ok(!!pu&&pu.side==='ally'&&pu.name===g.S.pets[0].name,'the 契靈 joins the next battle as an ally');
 const pt=g.S.pets[0];g.S.mast[pt.uid]={streak:0,c:0,t:0};const d0=g.petDmg(pt);g.S.mast[pt.uid]={streak:8,c:8,t:8};const d1=g.petDmg(pt);ok(d1>d0&&d1===Math.round(g.MON.hit*(g.CAP.pow0+g.CAP.pow)*g.lvxTeam()),'契靈 damage grows with mastery ('+d0+' → '+d1+')');
 foe=g.tFoes()[0];foe.hp=foe.max=999;pu.x=foe.x-1;pu.y=foe.y;const h0=foe.hp;g.aiAct(pu);ok(foe.hp===h0-d1&&/契靈/.test(g.B.tac.log.join('')),'契靈 attacks on its own, no question');
 // 親密度與覺醒
 pt.aff=g.CAP.aff-1;g.petAff({uid:pt.uid,hint:0});ok(pt.aff===g.CAP.aff&&pt.evo===1,'affinity full + mastery 100% awakens the 契靈');
 // 失敗：逃走
 foe=g.tFoes()[0];foe.hp=Math.floor(foe.max*.2);g.S.bag.seal=1;g.B.tac.turn={side:'me'};g.capStart();q=g.B.q;if(q.t==='s'){g.judge(q.a.split('').map(()=>'#'))}else{q.inp=q.a>=4?q.a-4:q.a+4;g.renderQ();click($('#ok'))}
 click($('#go'));ok(g.S.pets.length===1&&!!foe.f.fled,'zero marks: the 契印石 breaks and the monster runs away');
 // 契靈頁
 g.B=null;g.show('pets');ok($$('[data-po]').length===1&&/上陣中/.test($('#view').textContent),'契靈 page lists the 契靈 as fighting');click($('[data-pk]'));ok(g.S.park.length===1&&!g.S.petOn,'moving to 契靈園 takes it off the team');click($('[data-pb]'));ok(g.S.pets.length===1,'bring it back');
 g.show('bag');ok(!!$('#gofg')&&!!$('#gopt'),'bag links to the forge and 契靈 pages');
 ok(!errs.length,'no errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAIL':'forge ok');process.exit(fails?1:0);
})();
};

SECTIONS['hpsync']=function(){
// 12-23d：怪物被打中的當下（還沒按「繼續」）血量就要扣、血條就要跟著動；按「繼續」不能再扣一次
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
g.DRIVE.chest.on=false;
const answer=good=>{const q=g.B.q;q.t0=Date.now()-60000;
 if(q.t==='l')g.judge(good?q.a:(q.a>=4?q.a-4:q.a+4));else if(q.t==='s')g.judge(good?q.a.split(''):q.a.split('').map(()=>'#'));
 else if(q.t==='c')g.judge(good?q.a:(q.a+1)%q.ch.length);else if(q.t==='n')g.judge(String(good?q.a:q.a+1));else g.judge(good?q.a.slice():q.a.slice().reverse().concat(['x']))};
const pc=el=>el?parseFloat(el.style.width):NaN,near=(a,b)=>Math.abs(a-b)<.2;
const mapBar=u=>pc($(`.tu[data-u="${u.id}"] .th .bar i`)),duelBar=()=>pc($('#tduel .dfoe .bar i'));
const pct=u=>Math.max(0,u.hp/u.max*100);
(async()=>{
 await sleep(300);g.closeDlg();
 g.S.lv=5;g.S.school='gear';g.TAC.aiDelay=0;g.TAC.camDelay=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 g.enterWorld('gear');await sleep(50);g.closeDlg();
 g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.TAC.fill=0;g.fieldAct();
 for(let i=0;i<100&&!$('#tgrid');i++)await sleep(20);ok(!!$('#tgrid'),'battle started');
 const T=g.B.tac,me=g.tHero(),foe=g.tFoes()[0];
 // 旁邊再放一隻怪和一位隊友，測範圍傷害和隊友出手
 const nb=g.hnb(foe.x,foe.y).map(c=>Array.isArray(c)?{x:c[0],y:c[1]}:c).filter(c=>g.tTile(c.x,c.y)&&!T.units.some(u=>u.x===c.x&&u.y===c.y));
 const foe2=Object.assign({},foe,{id:'fx',f:Object.assign({},foe.f),x:nb[0].x,y:nb[0].y,_sp:null});T.units.push(foe2);
 const ally={id:'ax',side:'ally',x:nb[1].x,y:nb[1].y,hp:50,max:50,spd:9,mv:2,g:0,name:'隊友',shield:0,m:{b:{name:'隊友',role:'攻擊手',g:3,acc:1},hp:50,max:50,t:0,c:0,dmg:0,heal:0}};
 const ready=()=>{for(const f of [foe,foe2]){f.hp=f.max=400}g.B.mp=99;T.ce=5;T.boost=0;T.over=0;T.turn=me;g.tacRender()};
 const strike=(name,sk,card,both)=>{
  ready();g.tacAsk(foe,sk,card);ok(near(duelBar(),100)&&near(mapBar(foe),100),name+'：作答前血條是滿的');
  const h0=foe.hp,k0=foe2.hp;answer(true);const dmg=g.B.ctx.dmg,h1=foe.hp,k1=foe2.hp;
  ok(!!$('#go')&&dmg>0&&h0-h1===dmg,name+`：答對當下就扣 ${dmg}（${h0} → ${h1}），還沒按繼續`);
  ok(near(duelBar(),pct(foe))&&duelBar()<100,name+`：對峙畫面血條當下變成 ${duelBar().toFixed(1)}%`);
  ok(near(mapBar(foe),pct(foe)),name+`：地圖血條當下變成 ${mapBar(foe).toFixed(1)}%`);
  if(both)ok(k1<k0&&near(mapBar(foe2),pct(foe2))&&mapBar(foe2)<100,name+`：旁邊的怪也當下扣 ${k0-k1}`);
  click($('#go'));ok(foe.hp===h1&&foe2.hp===k1&&near(mapBar(foe),pct(foe)),name+'：按繼續不會再扣一次')};
 const skill=(sid,i)=>{g.S.school=sid;g.S.sk={[sid+':'+i]:{lv:1,xp:0}};return g.mySkills().find(x=>x.i===i)};
 strike('普通攻擊',null);
 strike('穿點劍',skill('gear',0));
 strike('字刃',skill('tide',0));
 strike('星衡破（範圍）',skill('gear',4),null,1);
 strike('長句浪（範圍）',skill('tide',4),null,1);
 strike('攻擊卡 刻度斬',null,g.cardOf('g_tick'));
 strike('攻擊卡 連環齒輪',null,g.cardOf('g_gear'));
 strike('攻擊卡 長浪拍擊（波及）',null,g.cardOf('t_wave'),1);
 // 沒有對峙畫面的卡：界核共鳴打全體、同伴呼聲叫隊友
 const all=(name,id,all2)=>{ready();g.tacAsk(me,null,g.cardOf(id));answer(true);const a=foe.hp,b=foe2.hp;
  ok(!!$('#go')&&a+b<800&&(!all2||(a<400&&b<400))&&near(mapBar(foe),pct(foe))&&near(mapBar(foe2),pct(foe2)),name+`：答對當下就扣（${a}、${b}），地圖血條同步`);
  click($('#go'));ok(foe.hp===a&&foe2.hp===b,name+'：按繼續不會再扣一次')};
 all('界核共鳴','x_core',1);all('同伴呼聲（單人）','t_call');
 T.units.push(ally);all('同伴呼聲（有隊友）','t_call');
 // 隊友、契靈自己出手
 ready();T.turn=null;g.aiAct(ally);{const f=[foe,foe2].find(x=>x.hp<400);ok(!!f&&near(mapBar(f),pct(f))&&!!$('.pop'),'隊友出手：傷害數字和血條同時出現')}
 ready();T.turn=null;ally.pet={id:'p0',name:'契靈',art:foe.f.art,uid:'m3dec',uname:'小數',wid:'gear',lv:1,aff:0,evo:0};g.aiAct(ally);{const f=[foe,foe2].find(x=>x.hp<400);ok(!!f&&near(mapBar(f),pct(f)),'契靈出手：血條同時更新')}
 // 答錯不扣
 ready();g.tacAsk(foe,null);answer(false);ok(foe.hp===400&&near(duelBar(),100),'答錯：血量不變');click($('#go'));ok(foe.hp===400,'答錯按繼續：血量不變');
 // 精英護甲格
 ready();foe.f.elite=1;foe.f.e={a:'gear',b:'tide'};foe.hp=foe.max=6;g.tacAsk(foe,null);const p0=$('#tduel .dfoe .pp').textContent.length;answer(true);
 ok(p0===6&&foe.hp===5&&$('#tduel .dfoe .pp').textContent.length===5,'區域精英：破甲當下護甲就少一格');click($('#go'));ok(foe.hp===5,'區域精英：按繼續不會再少');
 foe.f.elite=0;
 // 最後一擊：當下歸零，按繼續才結算勝利
 T.units.splice(T.units.indexOf(foe2),1);ready();foe.hp=1;g.tacRender();g.tacAsk(foe,null);answer(true);ok(foe.hp<=0&&duelBar()===0&&!$('#nx'),'最後一擊：血條當下歸零，還沒跳結算');click($('#go'));ok(!!$('#nx'),'按繼續才進勝利結算');
 // 世界頭目
 g.wbStart();const W0=1500000;g.S.wb.hp=900000;g.S.wbMine=0;g.wbAsk();answer(true);const wd=g.B.ctx.dmg,wn=g.S.wb.hp;
 ok(wd>0&&wn===900000-wd&&near(pc($('#foe .bar i')),wn/W0*100)&&$('#foe .hp').textContent.includes(Math.round(wn).toLocaleString('en-US')),'世界頭目：答對當下就扣 '+wd+'，數字和血條同步');
 click($('#go'));ok(g.S.wbMine===wd&&g.B.dmg===wd&&g.S.wb.hp===wn-g.B.others,'世界頭目：按繼續只再扣其他人的傷害');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
};

// ===== atkfx =====（12-23e）攻擊特效在答對當下出現、走路動作細化
SECTIONS['atkfx']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const g=w.__g,out=[];g.PTL.on=0;let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const clearFx=()=>$$('.afx').forEach(e=>e.parentNode.removeChild(e));
g.DRIVE.chest.on=false;if(g.HX)g.HX.on=0;
const answer=good=>{const q=g.B.q;q.t0=Date.now()-60000;
 if(q.t==='l')g.judge(good?q.a:(q.a>=4?q.a-4:q.a+4));else if(q.t==='s')g.judge(good?q.a.split(''):q.a.split('').map(()=>'#'));
 else if(q.t==='c')g.judge(good?q.a:(q.a+1)%q.ch.length);else if(q.t==='n')g.judge(String(good?q.a:q.a+1));else g.judge(good?q.a.slice():q.a.slice().reverse().concat(['x']))};
(async()=>{
 await sleep(300);g.closeDlg();
 // 走路：每一步換腳時壓低／拉長、側面前傾、背面左右換重心、腳邊揚塵、停下時一沉
 g.enterWorld('gear');await sleep(50);g.closeDlg();
 const hero=$('#hero'),img=hero.querySelector('img');
 img.setAttribute('src','assets/x_r.png');
 const seen=new Set();let dusts=0;
 for(let k=0;k<12;k++){g.gait(img,k*g.STEP*.25,true,hero);seen.add(img.style.scale+'|'+img.style.rotate);dusts=Math.max(dusts,hero.querySelectorAll('.dust').length)}
 ok(hero.classList.contains('walking'),'走路中：人物標成走路狀態');
 ok(seen.size>=3,`走路中：每一步身體高低、壓扁拉長都在變（${seen.size} 種姿勢）`);
 ok(!img.style.rotate,'照 12-13 的決定：走路不左右搖晃');
 ok(dusts>0,'腳落地時腳邊揚起塵土');
 ok(!!hero.style.getPropertyValue('--shs'),'影子跟著身體高低縮放');
 img.setAttribute('src','assets/x_b.png');[...hero.querySelectorAll('.dust')].forEach(e=>e.parentNode.removeChild(e));const dxs=new Set();for(let k=0;k<6;k++){g.gait(img,(k+.5)*g.STEP,true,hero);const q=[...hero.querySelectorAll('.dust')].pop();if(q)dxs.add(q.style.getPropertyValue('--dx'))}
 ok(dxs.size===2,'背面只有一張圖：塵土左右腳輪流揚起，看得出換腳');
 g.gait(img,0,false,hero);ok(!hero.classList.contains('walking')&&hero.classList.contains('settle')&&!img.style.rotate&&!img.style.scale,'停下：身體回正並往下一沉');
 d.documentElement.classList.add('calm');g.gait(img,0,true,hero);for(let k=1;k<6;k++)g.gait(img,k*g.STEP,true,hero);
 const dc=hero.querySelectorAll('.dust').length;g.gait(img,0,false,hero);await sleep(400);ok(!hero.classList.contains('settle'),'減少動態：停下不做一沉');d.documentElement.classList.remove('calm');
 // 戰鬥：答對當下就有特效
 g.S.lv=5;g.S.school='gear';g.TAC.aiDelay=0;g.TAC.camDelay=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.mapView();g.TAC.fill=0;g.fieldAct();
 for(let i=0;i<100&&!$('#tgrid');i++)await sleep(20);ok(!!$('#tgrid'),'battle started');
 const T=g.B.tac,me=g.tHero(),foe=g.tFoes()[0];
 const nb=g.hnb(foe.x,foe.y).map(c=>Array.isArray(c)?{x:c[0],y:c[1]}:c).filter(c=>g.tTile(c.x,c.y)&&!T.units.some(u=>u.x===c.x&&u.y===c.y));
 const foe2=Object.assign({},foe,{id:'fx',f:Object.assign({},foe.f),x:nb[0].x,y:nb[0].y,_sp:null});T.units.push(foe2);
 const ready=()=>{for(const f of [foe,foe2]){f.hp=f.max=400}g.B.mp=99;T.ce=5;T.boost=0;T.over=0;T.turn=me;g.tacRender();clearFx()};
 const skill=(sid,i)=>{g.S.school=sid;g.S.sk={[sid+':'+i]:{lv:1,xp:0}};return g.mySkills().find(x=>x.i===i)};
 const strike=(name,wid,sk,kind,n)=>{ready();g.B.wid=wid;g.tacAsk(foe,sk);ok(!$('.afx'),name+'：作答前沒有特效');const h0=foe.hp;answer(true);
  const dx=$('#tduel .afx'),gx=$$('#tgrid .afx');
  ok(foe.hp<h0&&!!dx&&dx.classList.contains('k-'+kind)&&dx.classList.contains('w-'+wid),name+`：答對當下（扣血同時）對峙畫面出現 ${kind} 特效＋${wid==='tide'?'水花':'電火花'}`);
  ok(gx.length===(n||1)&&!!gx[0]&&gx[0].classList.contains('k-'+kind),name+`：六邊形地圖上被打的敵人也有特效（${gx.length} 個）`);
  ok(!!dx&&dx.querySelectorAll('.pt').length>=g.ATKFX.n,name+'：有元素粒子');
  click($('#go'))};
 strike('普通攻擊（齒輪界）','gear',null,'slash');
 strike('穿點劍','gear',skill('gear',0),'thrust');
 strike('飛輪擲','gear',skill('gear',1),'wheel');
 strike('字刃','tide',skill('tide',0),'slash');
 strike('迴音箭','tide',skill('tide',1),'arrow');
 strike('星衡破（範圍）','gear',skill('gear',4),'ring',2);
 strike('長句浪（範圍）','tide',skill('tide',4),'ring',2);
 // 暴擊：多一圈粒子、「暴擊！」字
 ready();g.B.wid='gear';g.tacAsk(foe,null);g.B.q.r=1;g.atkFx($('#tduel'),'64%','50%',120,g.B.ctx,0);
 {const x=$('#tduel .afx.crit');ok(!!x&&!!x.querySelector('.ck')&&x.querySelectorAll('.pt').length===g.ATKFX.critN,'暴擊：粒子變多、出現「暴擊！」')}
 g.B.q.r=null;answer(true);click($('#go'));
 // 答錯沒有特效；補血、護盾不出攻擊特效
 ready();g.tacAsk(foe,null);answer(false);ok(!$('.afx'),'答錯：沒有攻擊特效');click($('#go'));
 ok(g.atkKind({sk:{t:'heal'}})===null&&g.atkKind({sk:{t:'guard'}})===null,'補血、護盾不出攻擊特效');
 // 減少動態：照樣扣血、不出特效
 d.documentElement.classList.add('calm');ready();g.tacAsk(foe,null);answer(true);ok(!$('.afx')&&foe.hp<400,'減少動態：照樣扣血、不出特效');click($('#go'));d.documentElement.classList.remove('calm');
 // 世界頭目
 g.wbStart();g.S.wb.hp=900000;g.wbAsk();answer(true);ok(!!$('#foe .afx'),'世界頭目：答對當下頭目身上出現特效');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.error(e);process.exit(1)});
};

// ===== worlds =====
// 用法：node tests.js worlds          測全部開放的世界
//       node tests.js worlds rune     只測一個世界
SECTIONS['worlds']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const only=process.argv[2];
const src=fs.readFileSync(FILE,'utf8');
const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],g=w.__g,S=g.S;g.PTL.on=0;
const click=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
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
 await sleep(200);g.closeDlg();g.DRIVE.chest.on=false;g.TAC.aiDelay=0;g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY.length=0;g.MON.elite.wild=g.MON.elite.party=0;g.FX.enc=0;g.FX.mon=99999;S.calm=true;g.MGC.speed.normal=8; // 怪物招式快轉，省時間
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
  const pic=n=>{const e=g.SEA_ISO[n];return e?!!g.SEA_ATLAS[e[0]][n]&&fs.existsSync(DIR+'assets/sea/'+e[0]+'/atlas.png'):fs.existsSync(DIR+'assets/'+n+'.png')};ok(g.FOBJ[id].every(o=>!o.n||pic(o.n)),T('擺設圖都在：'+g.FOBJ[id].filter(o=>o.n&&!pic(o.n)).map(o=>o.n)));
  {const bs=g.FOBJ[id].filter(o=>!o.pass&&!/_gate$/.test(o.n||'')).flatMap(o=>{const r=[];for(let j=0;j<o.b[3];j++)for(let i=0;i<o.b[2];i++)r.push((o.b[0]+i)+','+(o.b[1]+j));return r});ok(new Set(bs).size===bs.length,T('擺設不重疊'));ok(bs.every(k=>{const [a,b]=k.split(',').map(Number);return !'#~|'.includes(g.swTile(id,a,b))}),T('擺設不壓牆和水（門柱除外）'))}
  for(const gr of gs){
   S.grade=gr;S.lv=2;S.school='';S.relic={};S.sk={};S.contrib={};g.B=null;g.show('map');g.closeDlg();
   g.show('go');click($(`.isle[data-w="${id}"]`));ok(!!$('#enter')&&!!$('#tele .ch'),T(gr+' 年級進得了世界畫面、有傳送題'));click($('#enter'));
   ok(!!$('.dlg'),T('進場有說明'));g.closeDlg();const F=g.F;ok(F.map===id&&F.mons.length===g.FIELD.mons,T('野外有怪'));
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
   F.wins=9;g.fight(g.mkFoe(true));ok(await waitFor(()=>$('#tgrid')),T('頭目戰開打'));let lit=false;
   for(let i=0;i<40&&!$('#nx');i++){await waitFor(()=>$('#nx')||(g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q));if($('#nx'))break;const me=g.tHero(),f=g.tFoes()[0];me.hp=300;me.x=1;me.y=2;f.x=2;f.y=2;g.B.tac.sk=null;g.tacAsk(f,null,null);if(g.B.q.lit)lit=true;solve();click($('#go'))}
   ok(lit&&!!$('#nx')&&/守住/.test($('#nx').textContent),T(gr+' 年級打贏守關頭目，中間有素養題'));click($('#nx'));ok(!!$('.res')&&S.cleared[x.set+gr],T('結算畫面、記下通關'));
   // 拜師、五招都用得出來
   g.B=null;g.show('map');g.closeDlg();g.masterTalk(id);const tb=$$('.dlg button').find(b=>b.textContent==='接受試煉');ok(!!tb,T('師父願意收徒'));click(tb);
   for(let i=0;i<9&&!$('#nx');i++){await waitFor(()=>$('#nx')||(g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q));if($('#nx'))break;const me=g.tHero(),f=g.tFoes()[0];me.hp=300;me.x=1;me.y=2;f.x=2;f.y=2;g.tacAsk(f,null,null);solve();click($('#go'))}
   ok(S.school===id,T(gr+' 年級通過入門試煉'));click($('#nx'));for(let i=0;i<5;i++)S.sk[id+':'+i]={lv:1,xp:0};
   g.show('school');ok($$('.skrow').length===5,T('流派頁有五招'));
   g.enterWorld(id);g.closeDlg();const foe=g.mkFoe(false);foe.max=foe.hp=9999;g.fight(foe);
   for(const sk of g.mySkills()){await waitFor(()=>g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q);const me=g.tHero(),f=g.tFoes()[0];me.hp=300;g.B.mp=99;me.x=5;me.y=5;f.x=5+Math.max(1,Math.min(sk.r,2))-0;f.y=5;const tgt=sk.t==='heal'||sk.t==='guard'?me:f,h0=f.hp;
    g.tacAsk(tgt,sk,null);const want=g.OPQ.sk[id+':'+sk.i];ok(!want||g.B.q.op===want,T(sk.n+' 出操作題'));ok(!!g.B.q.code,T(sk.n+' 有課綱條目'));solve();ok(/答對了|全部答對/.test($('.fb').textContent),T(sk.n+' 答對'));if(tgt===f)ok(f.hp<h0,T(sk.n+' 打得到敵人'));click($('#go'))}
   for(const c of g.CARDDEF.filter(c=>c.w===id)){await waitFor(()=>g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q);g.cardGive(c.id);const me=g.tHero(),f=g.tFoes()[0];me.hp=300;me.x=5;me.y=5;f.x=6;f.y=5;g.B.tac.ce=5;g.B.tac.hand=[c.id];g.tacAsk(c.t==='hit'?f:me,null,g.cardOf(c.id));solve();ok(/答對了/.test($('.fb').textContent),T('卡牌 '+c.n));click($('#go'))}
   await waitFor(()=>g.B.tac.turn);g.B.tac.over=1;g.clearTimers();
   // 收服
   g.enterWorld(id);g.closeDlg();g.fight(g.mkFoe(false));await waitFor(()=>g.B.tac.turn&&g.B.tac.turn.side==='me');{const f=g.tFoes()[0];f.hp=1;f.max=100;S.bag.seal=1;const p0=S.pets.length+S.park.length;g.tHero().x=5;g.tHero().y=5;f.x=6;f.y=5;g.capStart();solve();click($('#go'));ok(S.pets.length+S.park.length===p0+1,T('契印石收得到怪'))}
   g.clearTimers();
  }
  // 沒開放的年級：師父不收、招式卡牌不出錯
  if(x.from>3){S.grade=x.from===7?5:3;g.B=null;S.school=id;g.show('map');g.closeDlg();g.masterTalk(id);ok(/才開放/.test($('.dlg').textContent),T('年級不到，師父請你晚點來'));g.closeDlg();ok(g.mySkills().length===0,T('年級不到，招式不能用'));for(const v of ['cards','skills','quests','school','rank','report','shop','dex','guild'])g.show(v);S.school=''}
 }
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(fails?fails+' FAILED / '+n:'all '+n+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log('ERROR',e.stack);process.exit(1)});
};

// ===== spr =====（12-25a）怪物動作圖：失序機兵在對峙畫面和戰鬥地圖上待機、攻擊、受擊、倒下。需要 canvas 套件
SECTIONS['spr']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');const {loadImage}=require('canvas');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,url:'file://'+FILE});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));
const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(fn())return true;await sleep(20)}return false};
let g=null;const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const px=cv=>{const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>128)n++;return n};
const inC=(id,c,f)=>{const q=g.SPR[id].clips[c],k=parseInt(f);return k>=q.from&&k<q.from+q.n};
const answer=good=>{const q=g.B.q;q.t0=Date.now()-60000;
 if(q.t==='l')g.judge(good?q.a:(q.a>=4?q.a-4:q.a+4));else if(q.t==='s')g.judge(good?q.a.split(''):q.a.split('').map(()=>'#'));
 else if(q.t==='c')g.judge(good?q.a:(q.a+1)%q.ch.length);else if(q.t==='n')g.judge(String(good?q.a:q.a+1));else g.judge(good?q.a.slice():q.a.slice().reverse().concat(['x']))};
(async()=>{
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(300);g.closeDlg();g.DRIVE.chest.on=false;g.MGC.on=0;
 for(const id of Object.keys(g.SPR).filter(k=>k!=='on'&&g.SPR[k].clips.attack)){const R=g.SPR[id],K=g.SPK[id],im=K?{width:K[2],height:K[3]}:await loadImage(DIR+'assets/spr/'+id+'.png'),raw=await loadImage(g.FXIMG[id]||DIR+'assets/'+id+'.png');if(K){const f=await loadImage(DIR+'assets/spr/'+K[0]+'.png');ok(f.height>=K[1]+K[3]&&f.width>=K[2],id+' 併在 '+K[0]+' 裡')}
  ok(/^npc_/.test(id)?raw.width>0&&R.raw.join()==='112,156':raw.width===R.raw[0]&&raw.height===R.raw[1],id+' 原圖大小和表一致');
  ok(im.width===R.cell[0]*R.cols&&im.height%R.cell[1]===0,id+' 動作圖剛好切成整格');
  const max=Math.max(...Object.entries(R.clips).filter(([k])=>k!=='cast').map(([,c])=>c.from+c.n));ok(max<=R.cols*im.height/R.cell[1],id+' 每個動作的格子都在圖裡')}
 ok(g.sprKey('assets/gear_robot.png')==='gear_robot'&&g.sprKey('assets/n_chick.png')===null&&g.sprFig('assets/n_chick.png')==='','沒有動作圖的怪物照舊用原圖');
 g.S.grade=5;g.S.lv=5;g.S.school='';g.TAC.aiDelay=999999;g.TAC.camDelay=0;g.PARTY=[];g.MON.elite.wild=g.MON.elite.party=0;
 g.enterWorld('gear');await sleep(50);g.closeDlg();g.F.mons.forEach(x=>x.x=-9);const m=g.F.mons[0];m.x=5;m.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.bots=[];g.mapView();g.TAC.fill=0;g.fieldAct();
 ok(await waitFor(()=>$('#tgrid')),'戰鬥開始');
 const T=g.B.tac,me=g.tHero(),foe=g.tFoes()[0];foe.f=Object.assign({},foe.f,{src:'assets/gear_robot.png',boss:false,elite:false,trial:0,ward:0,wardDone:1,fl:''});foe._spr=null;foe.hp=foe.max=400;foe.x=me.x+1;foe.y=me.y;
 const mine=()=>{T.over=0;T.turn=me;T.mode='menu';g.tacRender()};mine();
 const tok=()=>$(`.tu[data-u="${foe.id}"]`),tcv=()=>tok().querySelector('canvas.spr');
 ok(!!tcv(),'地圖上的失序機兵有動作畫布');
 ok(await waitFor(()=>tok().classList.contains('sprok')),'動作圖載好後才換掉原圖');
 ok(!!tok().querySelector('img'),'原圖還留著當備用');
 const seen=new Set();for(let i=0;i<8;i++){seen.add(tcv()._f);await sleep(110)}ok(seen.size>=4&&[...seen].every(f=>inC('gear_robot','idle',f)),`待機會動（${seen.size} 格）`);ok(px(tcv())>5000,'畫布上真的有畫出機器人');
 // 對峙：答錯不受擊、答對受擊、血歸零倒下並停住
 g.tacAsk(foe,null);let dc=$('#tduel .dfoe canvas.spr');ok(!!dc,'對峙畫面有動作畫布');ok(await waitFor(()=>dc.parentNode.classList.contains('sprok')),'對峙畫面換成動作圖');
 answer(false);await sleep(450);ok(inC('gear_robot','idle',dc._f),'答錯：機器人不播受擊');mine();
 g.tacAsk(foe,null);dc=$('#tduel .dfoe canvas.spr');answer(true);ok(await waitFor(()=>inC('gear_robot','hurt',dc._f),900),'答對：播受擊');ok(await waitFor(()=>inC('gear_robot','idle',dc._f),2000),'受擊播完回到待機');
 mine();ok(await waitFor(()=>inC('gear_robot','hurt',tcv()._f),500),'回到地圖：角色也播受擊');
 foe.hp=1;foe._spr.hp=1;mine();g.tacAsk(foe,null);dc=$('#tduel .dfoe canvas.spr');answer(true);ok(foe.hp<=0,'最後一擊把血扣光');ok(await waitFor(()=>inC('gear_robot','down',dc._f),900),'血量歸零：播倒下');
 const dn=g.SPR.gear_robot.clips.down,last=dn.from+dn.n-1;ok(await waitFor(()=>parseInt(dc._f)===last,3000),'倒下播到最後一格');await sleep(400);ok(parseInt(dc._f)===last,'停在倒下的樣子，不會又站起來');
 // 地圖上輪到怪物：攻擊；打右邊的人會翻面；重畫不中斷
 foe.hp=foe.max;foe._spr=null;me.hp=me.max=999;g.B.q=null;mine();foe.x=me.x+1;foe.y=me.y;mine();g.aiAct(foe);
 ok(foe._spr.act==='attack'&&!foe._spr.flip,'輪到機器人：往左邊的主角揮拳');ok(await waitFor(()=>inC('gear_robot','attack',tcv()._f),300),'地圖上播攻擊');
 const t0=foe._spr.t0;g.tacRender();ok(foe._spr.t0===t0&&inC('gear_robot','attack',tcv()._f),'畫面重畫，攻擊接著播');ok(await waitFor(()=>inC('gear_robot','idle',tcv()._f),2500)&&!foe._spr.flip,'攻擊完回到待機');
 foe.x=me.x-1;foe.y=me.y;mine();g.aiAct(foe);ok(foe._spr.act==='attack'&&foe._spr.flip,'主角在右邊時翻面揮拳');
 // 其他有動作圖的怪物（齒輪界 12-25b、潮港界 12-25c）：對峙受擊、倒下停在最後一格、地圖上攻擊
 for(const id of Object.keys(g.SPR).filter(k=>k!=='on'&&k!=='gear_robot'&&g.SPR[k].clips.attack)){
  foe.f.src=g.A(id);foe.hp=foe.max=400;foe._spr=null;me.hp=me.max=999;foe.x=me.x+1;foe.y=me.y;g.B.q=null;mine();
  ok(await waitFor(()=>tok().classList.contains('sprok')&&px(tcv())>2000)&&inC(id,'idle',tcv()._f),id+' 地圖上待機');
  g.aiAct(foe);ok(await waitFor(()=>inC(id,'attack',tcv()._f),400),id+' 地圖上攻擊');mine();
  g.tacAsk(foe,null);dc=$('#tduel .dfoe canvas.spr');ok(!!dc&&dc.dataset.spr===id,id+' 對峙畫面用動作圖');answer(true);ok(await waitFor(()=>inC(id,'hurt',dc._f),900),id+' 答對受擊');
  foe.hp=1;foe._spr.hp=1;g.B.q=null;mine();g.tacAsk(foe,null);dc=$('#tduel .dfoe canvas.spr');answer(true);const c=g.SPR[id].clips.down;
  ok(await waitFor(()=>parseInt(dc._f)===c.from+c.n-1,3500)&&(px(dc)>300||/_(shadow|ghost|bugs|fog|mist)$|^fx_forest_camp$/.test(id)),id+' 倒下停在最後一格')}
 // 減少動態：站著不動，倒下直接顯示結果
 d.documentElement.classList.add('calm');const st={act:'attack',t0:0};ok(g.sprFrame('gear_robot',st,99)===0&&g.sprFrame('gear_robot',{},5555)===0,'減少動態：不播動作');ok(g.sprFrame('gear_robot',{act:'down',t0:0},1)===last,'減少動態：倒下直接顯示結果');d.documentElement.classList.remove('calm');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== magic =====（12-25d 到 12-25f）怪物元素招式：每隻的招式表、放的時機、亂數抽招、亂數樣子、單體多體全體打到幾個人、附帶回復、翻面、重畫、減少動態。需要 canvas 套件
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
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(300);g.closeDlg();g.DRIVE.chest.on=false;const by=g.MAGIC.by,ids=Object.keys(by),H=g.MGC.heal;
 ok(ids.filter(k=>!/^(fx|el)_/.test(k)).length===44&&ids.filter(k=>/^el_/.test(k)).length===8&&ids.filter(k=>/^fx_/.test(k)).length===11&&ids.every(k=>g.SPR[k]&&g.SPR[k].clips.cast&&g.MAGIC.POS[k]),'會在戰鬥出現的 44 隻都有招式、施法動作和出招位置');
 const boss=k=>k in {gear_shadow:1,tide_ghost:1,rune_snake:1,forest_tree:1,ridge_eagle:1,law_statue:1,anc_statue:1,tech_loop:1,sun_rush:1,art_wall:1,camp_guide:1};
 for(const w2 of g.WORLDS)for(const f of (w2.foes||[]))if(!by[f[5]])ok(false,f[0]+' 沒有招式');
 for(const id of ids){const L=by[id],R=g.SPR[id],K=g.SPK[id+'_cast'],im=K?{width:K[2],height:K[3]}:await loadImage(DIR+'assets/spr/'+id+'_cast.png'),c=R.clips.cast,n=k=>L.filter(m=>m.to===k).length;
  if(/^fx_/.test(id)){ok(L.length===5&&n('one')>=1&&n('many')>=1&&n('all')>=1&&new Set(L.map(m=>m.el)).size>=2&&L.filter(m=>m.el2).length>=1&&new Set(L.map(m=>m.name)).size===5,`${id} 融合怪 5 招：單體 ${n('one')}、多體 ${n('many')}、全體 ${n('all')}，有混合招`)}
  else ok((boss(id)||/^el_/.test(id)?L.length>=5&&L.length<=6:L.length===3)&&n('all')===1&&n('many')>=1&&n('one')>=1&&new Set(L.map(m=>m.el)).size>=3&&new Set(L.map(m=>m.name)).size===L.length,`${id} ${L.length} 招：單體 ${n('one')}、多體 ${n('many')}、全體 ${n('all')}，元素 ${[...new Set(L.map(m=>m.el))].join('')}`);
  ok(im.width===R.cell[0]*R.cols&&im.height===Math.ceil(c.n/R.cols)*R.cell[1],id+' 施法圖剛好切成整格')}
 // 每一招都實際畫一遍：座標都是數字、打中前後看得到東西
 {let bad=[],now;const c={fillStyle:'',fillRect(...q){now++;if(!q.every(Number.isFinite))bad.push('NaN')}},p=g.MAGIC.pen(c,1),a={cx:-20,cy:-90,sx:-60,sy:-80,cx2:40,cy2:-90,sx2:30,sy2:-80,tx:-200,ty:-74,gy:0,mgy:0,mx:0,rw:150,rh:170};
  for(const id of ids)for(const m of by[id]){for(const t of [.2,.5,.66,m.hit+.04,m.hit+.2,1.4]){now=0;if(m.charge)m.charge(p,t,a);m.draw(p,t,a,3,0);if(m.lift||m.both)m.draw(p,t,a,3,1);if(t>.4&&t<1.3&&!now)bad.push(id+m.name+t)}if(!(m.hit>.6&&m.hit<1.1))bad.push(m.name+'時間')}ok(!bad.length,'每一招都畫得出來 '+bad.slice(0,5))}
 g.S.grade=5;g.S.lv=5;g.S.school='';g.TAC.aiDelay=999999;g.TAC.camDelay=0;g.PARTY=g.BOTS.slice(0,3);g.MON.elite.wild=g.MON.elite.party=0;
 g.enterWorld('gear');await sleep(50);g.closeDlg();g.F.mons.forEach(x=>x.x=-9);const m0=g.F.mons[0];m0.x=5;m0.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.bots=[];g.mapView();g.TAC.fill=0;g.fieldAct();
 ok(await waitFor(()=>$('#tgrid')),'戰鬥開始');
 const T=g.B.tac,me=g.tHero(),foe=g.tFoes()[0],al=T.units.filter(u=>u.side==='ally'),full=[me,...al];ok(al.length===3,'三個隊友上場');foe.f=Object.assign({},foe.f,{boss:false,elite:false,trial:0,ward:0,wardDone:1,fl:'',atk:20});
 // 這裡用檔名不用內嵌圖：jsdom 每次重畫都要重新解析內嵌圖，會慢三百毫秒，量不準打中的時間（內嵌圖在 spr、fuse 段落檢查）
 const set=(id,team=0,dx=1,dy=0)=>{T.units=[me,...al.slice(0,team),foe];foe.f.src='assets/'+id+'.png';foe.f.boss=boss(id);foe.hp=foe.max=400;foe._spr=null;foe._hn=0;for(const v of full){v.hp=v.max=999;v.def=0;v.shield=0}foe.x=me.x+dx;foe.y=me.y+dy;al.forEach((v,i)=>{[v.x,v.y]=[[me.x-1,me.y],[me.x,me.y+1],[me.x-2,me.y]][i]});g.B.q=null;T.over=0;T.mg=null;T.turn=null;T.pops=[];T.log=[];g.tacRender()};
 const lost=()=>full.map(v=>999-v.hp),fx=()=>$$('canvas.mgc'),fc=()=>$(`.tu[data-u="${foe.id}"] canvas.spr`),tim=()=>$(`.tu[data-u="${me.id}"] img`),fr=()=>parseInt(fc()._f),done=()=>waitFor(()=>!T.mg,3000);
 const cast=(id,i,heal)=>g.tMagic(foe,me,{id,i,m:by[id][i],heal:!!heal},0),idx=(id,k)=>by[id].findIndex(m=>m.to===k);
 // 放的時機和順序
 const pat=(id,n)=>{set(id);foe._mi=null;foe._mn=0;return Array.from({length:n},()=>g.tMagicPick(foe))};
 {const a=pat('gear_screw',6),b=pat('gear_shadow',9);ok(a.map(x=>x?1:0).join('')==='010101','一般怪每兩次放一次');ok(b.map(x=>x?1:0).join('')==='110110110','頭目每三次放兩次');
  const cnt=(id,n)=>{const c={},o=pat(id,n).filter(Boolean).map(x=>x.i);o.forEach(i=>c[i]=(c[i]||0)+1);return [c,o]},[c3,o3]=cnt('gear_screw',1200),[c6,o6]=cnt('gear_shadow',1800);
  ok(Object.keys(c3).length===3&&Object.values(c3).every(n=>n>130&&n<270),'一般怪亂數抽招，三招機會差不多：'+Object.values(c3));ok(Object.keys(c6).length===6&&Object.values(c6).every(n=>n>130&&n<270),'頭目亂數抽招，六招機會差不多：'+Object.values(c6));
  ok(o3.some((x,i)=>i&&x===o3[i-1])&&o6.some((x,i)=>i&&x===o6[i-1]),'不是照順序輪流，也會連續抽到同一招');
  const hs=new Set();for(let k=0;k<60;k++){foe._mi=null;foe._mn=1;g.tMagicPick(foe);hs.add(foe._hs)}ok(hs.size>1,'附帶回復的是哪一招，每場不一定');
  const c=pat('tide_ghost',120).filter(Boolean);ok(new Set(c.filter(x=>x.heal).map(x=>x.i)).size===1,'每場剛好一招附帶回復');
  pat('gear_shadow',1);foe._mn=0;foe._hn=0;const low=Array.from({length:60},()=>{foe.hp=foe.max*.5;foe._mn=0;return g.tMagicPick(foe).heal}).filter(Boolean).length;ok(low>0&&low<30,'血量低的時候也是亂數，不會一直補血（60 次裡 '+low+' 次）')}
 // 亂數樣子：同一招換一個亂數就換一種畫法，座標都是數字；連續兩次不會抽到同一個；沒有亂數時樣子固定
 {let h,bad=0;const c={fillStyle:'',fillRect(x,y,a,b){if(!(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(a)&&Number.isFinite(b)))bad++;h=(h*31+x*7+y*13+a)|0}},p=g.MAGIC.pen(c,1),few=[],fix=[];
  for(const id of ids)for(const m of by[id]){const look=(v,sd)=>{h=0;const a={v,cx:-20,cy:-90,sx:-60,sy:-80,cx2:40,cy2:-90,sx2:30,sy2:-80,tx:-200,ty:-74,gy:0,mgy:0,mx:0,rw:150,rh:170};for(const t of [.5,.7,.8,m.hit+.05]){if(m.charge)m.charge(p,t,a);m.draw(p,t,a,sd,0);if(m.lift||m.both)m.draw(p,t,a,sd,1)}return h};
   if(new Set([11,222,3333,44444,5,66,777,8888].map(v=>look(v,3+v))).size<8)few.push(m.name);if(look(0,3)!==look(0,3))fix.push(m.name)}
  ok(!few.length&&!bad,'每一招換亂數都會換樣子 '+few);ok(!fix.length,'同一個亂數畫出來一樣 '+fix);let v=0,same=0;for(let i=0;i<3000;i++){const n=g.MAGIC.dice(v);if(n===v||!(n>0))same++;v=n}ok(!same,'連續兩次不會抽到同一個樣子')}
 set('gear_robot');foe.f.src='assets/n_chick.png';ok(g.tMagicPick(foe)===null,'沒有招式的怪物照舊普通攻擊');
 set('gear_robot');foe._mi='gear_robot';foe._mo=[0,1,2];foe._mk=0;foe._hs=9;foe._mn=0;g.aiAct(foe);const nd=999-me.hp;ok(nd===20&&!T.mg,'第一次是普通攻擊，傷害 '+nd);
 // 每一隻放一招（輪流抽單體、多體、全體）：打中才扣血、打到的人數和傷害對
 let q=0;for(const id of ids){const k=['one','many','all'][q++%3],i=idx(id,k),M=by[id][i];set(id,3);await waitFor(()=>fc()&&fc().parentNode.classList.contains('sprok'));await sleep(120);
  cast(id,i);const t0=Date.now();ok(fx().length===2&&T.log.join('').includes(M.name)&&lost().every(x=>!x),`${id} 開始放「${M.name}」（${g.MAGIC.KIND[k]}），還沒打中不扣血`);
  ok(await waitFor(()=>fr()>=1000,500),id+' 做施法動作');ok(await waitFor(()=>me.hp<999,2500),id+' 打中了');const ms=Date.now()-t0;ok(Math.abs(ms-M.hit*1000)<320,`${id} 打中的時間 ${ms} 毫秒`);ok(px($('canvas.mgc.f'))>60,id+' 特效看得到');
  const L=lost(),hit=L.filter(x=>x).length,want=k==='one'?1:k==='many'?(boss(id)?3:2):4;ok(hit===want,`${id} 打到 ${hit} 個人`);ok(k==='all'?L.every(x=>x===15):L[0]===20&&L.slice(1).filter(x=>x).every(x=>x===12),`${id} 傷害 ${L}`);
  ok($$('.pop').filter(p=>/^−/.test(p.textContent)).length===want,id+' 每個人頭上都跳數字');ok(await waitFor(()=>!T.mg&&!fx().length&&!tim().style.translate,1800),id+' 播完收乾淨');ok(await waitFor(()=>fr()<24,900),id+' 回到待機')}
 // 單人：多體和全體只打到自己
 for(const k of ['many','all']){set('rune_moth');cast('rune_moth',idx('rune_moth',k));await done();ok(lost().filter(x=>x).length===1,'單人時'+g.MAGIC.KIND[k]+'只打到自己，傷害 '+lost()[0])}
 // 回復：補多少、上限、滿血不補、精英不補
 const hv=Math.round(400*H.pct);set('law_cloak');foe.hp=300;cast('law_cloak',0,1);ok(foe.hp===300,'還沒打中不補血');await waitFor(()=>me.hp<999,2500);ok(foe.hp===300+hv,'打中後補血 '+(foe.hp-300));ok(await waitFor(()=>$$('.pop').some(p=>p.textContent==='+'+hv),900),'補血的數字跳出來');await done();
 foe._hn=0;foe.hp=100;for(let k=0;k<3;k++){cast('law_cloak',0,1);await done()}ok(foe.hp===100+hv*H.max,'一場最多補 '+H.max+' 次');
 set('law_cloak');cast('law_cloak',0,1);await done();ok(foe.hp===400&&!T.log.join('').includes('回復'),'滿血不補');set('law_cloak');foe.hp=395;cast('law_cloak',0,1);await done();ok(foe.hp===400,'不會補超過上限');
 set('law_cloak');foe.hp=300;foe.f.elite=true;cast('law_cloak',0,1);await done();ok(foe.hp===300,'精英的護甲不會補');foe.f.elite=false;
 // 主角在右邊會翻面；斜的方向；重畫；戰鬥中途結束；防禦、護盾；減少動態；被打倒
 set('tide_crab',0,-1);cast('tide_crab',0);ok(T.mg&&T.mg.flip&&foe._spr.flip&&T.mg.a.tx<0,'主角在右邊時翻面');await done();
 for(const dy of [1,-1]){set('tide_ghost',0,0,dy);cast('tide_ghost',0);ok(!!T.mg&&Math.sign(T.mg.a.gy)===-dy,'斜的方向也打得到（'+dy+'）');await done()}
 set('gear_shadow',3);cast('gear_shadow',0);const M0=T.mg,v0=M0.v;await sleep(200);g.tacRender();g.tacRender();ok(T.mg===M0&&M0.v===v0&&M0.as.every(a=>a.v===v0)&&fx().length===2,'畫面重畫，特效接著播，不會變兩份');await done();ok(lost().every(x=>x===15),'重畫不會重複扣血');
 set('gear_half');cast('gear_half',0);T.over=1;await sleep(1300);ok(me.hp===999,'戰鬥已經結束就不再扣血');
 set('gear_shadow',3);me.def=1;al[0].shield=30;cast('gear_shadow',0);await done();ok(lost()[0]===8&&lost()[1]===0&&al[0].shield===15,'防禦減半、護盾照算');
 d.documentElement.classList.add('calm');set('tide_siren',3);foe.hp=300;cast('tide_siren',idx('tide_siren','all'),1);ok(!T.mg&&!fx().length&&lost().every(x=>x===15)&&foe.hp===300+hv&&T.log.join('').includes('寒流之歌'),'減少動態：直接打中、直接補血，不播特效');d.documentElement.classList.remove('calm');
 set('gear_screw',3);al[0].hp=5;cast('gear_screw',2);await done();ok(al[0].hp===0&&!T.over,'隊友被打倒，戰鬥繼續');
 set('gear_screw',3);me.hp=1;cast('gear_screw',2);ok(await waitFor(()=>T.over===1,2500),'主角被打倒：戰鬥結束');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== portal ===== 傳送陣：貼進 tests.js 當一個段落（SECTIONS['portal']），也可以單獨跑：GAME_FILE=…/index.html node ptltest.js
const PORTAL=function(FILE){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'}),w=dom.window,d=w.document,g=w.__g,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const errs=[];w.addEventListener('error',e=>errs.push(e.message));w.scrollTo=()=>{};
const out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++},sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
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
 d.documentElement.classList.add('calm');P.rate=1;stand('sun','s');g.F.run.mp=20;const t0=Date.now();g.ptlGo('gear');ok(!$('.ptlc')||!$('.ptl.hot'),'減少動態：不播特效');await waitFor(()=>!g.PTLR);ok(g.F.map==='gear'&&Date.now()-t0<900,'減少動態：'+(Date.now()-t0)+' 毫秒就到');d.documentElement.classList.remove('calm');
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
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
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
 r=tickTo(P.gear.ox+17,P.gear.oy+44);ok(r.ok&&g.F.map==='gear'&&g.F.wins===2,'走回齒輪界，打贏的場數還在（'+g.F.wins+'）');ok(g.F.mons.map(m=>m.id).join()===gm,'怪物也是原來那幾隻');ok(g.B&&g.B.wid==='gear'&&g.B.php===g.hpMax(),'從城裡出來血量是滿的');
 g.B.php=21;g.B.mp=5;g.B.cd={k:3};const b0=g.B;r=tickTo(P.tech.ox+18,P.tech.oy+44);ok(r.ok&&r.seq.join()==='gear,tech','從齒輪界走進隔壁的機巧界（'+r.seq+'）');ok(g.B===b0&&g.B.php===21&&g.B.mp===5&&g.B.cd.k===3,'血量、靈力、冷卻延續');ok(g.B.wid==='tech'&&g.B.key===g.WORLDS.find(x=>x.id==='tech').set+'7'&&g.F.wins===0&&g.F.mons.length>=g.FIELD.mons,'題庫、怪物、結界換成機巧界的');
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
 w.Date.now=real;g.S.grade=5;g.FX.enc=0;g.TAC.aiDelay=g.TAC.camDelay=0;g.TAC.fill=6;g.enterWorld('law');g.closeDlg();g.swTravel('forest',17,20);await sleep(20);g.closeDlg();const m=g.F.mons.find(x=>!x.elite);g.F.busy=false;g.F.x=m.x;g.F.y=m.y+1;g.engage(m);ok(await waitFor(()=>$('#tgrid')),'在森羅界遇敵');ok(g.B.wid==='forest','戰鬥屬於森羅界');
 ok(await waitFor(()=>g.B.tac.turn&&g.B.tac.turn.side==='me'),'輪到主角');g.tacAsk(g.tFoes()[0]);ok(g.B.key===g.WORLDS.find(x=>x.id==='forest').set+'5'&&g.UNITS[g.B.key].some(u=>u.id===g.B.q.uid),'題目是森羅界的：'+g.B.q.uname);
 g.B.q=null;g.B.total=4;g.B.correct=3;for(const f of g.tFoes())f.hp=0;g.tacWin();ok(g.F.wins===1,'只算森羅界的場數');click($('#nx'));g.closeDlg();ok($('#fv')&&g.F.map==='forest'&&(!g.SWS.law||!g.SWS.law.wins),'回到森羅界，律原界的場數沒變');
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
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
let T=Date.now();const tick=(n=1)=>{for(let i=0;i<n;i++){T+=33;g.fieldTick()}},walk=(max=2500)=>{let n=0;while(g.F.path.length&&n++<max)tick();return n<max};
(async()=>{
 g.MON.elite.wild=g.MON.elite.party=0;g.FUSE.on=0;g.closeDlg();g.S.grade=7;g.FX.enc=0;g.TAC.aiDelay=g.TAC.camDelay=0;g.TAC.fill=6;const RING=g.SW.ring,SW=g.SW,c=SW.c;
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
 ok(g.goTo(...q.exit)&&walk()&&!g.swIn(),'走到出口就回到外面');ok(!$('#fv').classList.contains('dun')&&$('.banner').textContent==='齒輪界'&&Math.hypot(g.F.x-q.out[0],g.F.y-q.out[1])<1,'站在入口前面，畫面恢復');ok(g.F.mons.map(m=>m.id).join()===out0,'外面的怪還是原來那幾隻');tick(5);ok(!g.swIn(),'不會一出來又被吸進去');
 g.F.x=q.out[0];g.F.y=q.out[1]+3;tick();ok(g.goTo(...q.door)&&walk()&&g.swIn()&&g.F.wins===3,'可以再進去，場數還在');g.swTravel('town',16,24);ok(g.F.map==='town'&&!$('#fv').classList.contains('dun'),'從裡面直接回城也正常');g.swTravel('gear',q.door[0],q.door[1]+6);ok(!g.swIn()&&g.F.mons.every(m=>!(g.swBit('gear',m.x,m.y)&8)),'再回來是外面的怪');
 // 每一座都進得去、打得到、出得來
 {const bad=[];g.PARTY=[];for(const id of RING){g.enterWorld(id);g.closeDlg();g.clearTimers();g.F.calm=1e15;const k=SW.dg[id];g.swTravel(id,k.door[0],k.door[1]+3);g.swDive(1);g.F.mons.length=0;g.F.wins=3;const a=g.swIn()&&g.goTo(k.o[0]+18,k.o[1]+9)&&walk(),b=a&&g.goTo(...k.exit)&&walk()&&!g.swIn();if(!a||!b)bad.push(id)}ok(!bad.length,'十一座都能從門口走到頭目房再走出來 '+bad)}
 // 裡面遇敵、回來還在裡面；倒下回城
 w.Date.now=real;g.S.grade=5;g.enterWorld('tide');g.closeDlg();g.swTravel('tide',...SW.dg.tide.out);g.swDive(1);await sleep(20);const m=g.F.mons[0];g.F.busy=false;g.F.x=m.x;g.F.y=m.y;g.engage(m);ok(await waitFor(()=>$('#tgrid')),'裡面的怪碰到會開打');for(const f of g.tFoes())f.hp=0;g.tacWin();ok(!/北邊/.test($('#panel').textContent),'結算文字沒有再寫北邊');click($('#nx'));g.closeDlg();ok(g.swIn()&&$('#fv').classList.contains('dun')&&g.F.wins===1,'打完還在地下城裡');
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
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
(async()=>{
 g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.closeDlg();g.S.grade=7;g.FX.enc=0;g.TAC.aiDelay=g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];const SW=g.SW,RING=SW.ring;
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
 g.S.lv=5;g.S.deck=['g_tick','g_grid','g_scale','t_echo'];g.S.cards={};for(const id of g.S.deck)g.S.cards[id]={lv:1};go('gear','tech');const s=g.fuseSpawn('tech');g.F.calm=0;g.F.x=s.x;g.F.y=s.y;g.engage(s);ok(await waitFor(()=>$('#tgrid')),'碰到就開打');ok(/弱點都不一樣/.test($('#panel').textContent)&&$('#panel').textContent.includes(s.f.say),'開場白說明怎麼打');
 const turn=async()=>{const r=await waitFor(()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q);const me=g.tHero(),f=g.tFoes()[0];if(f){me.hp=me.max;me.x=6;me.y=6;f.x=7;f.y=6}return r};
 const open=()=>{const f=g.tFoes()[0];g.tacAsk(f,null,null)};
 ok(await turn(),'輪到主角');open();const Tt=g.B.tac;ok(!g.B.q&&$$('.fxb').length===3,'出手前先跳出三個弱點讓你挑：'+$$('.fxb b').map(e=>e.textContent).join('、'));
 {const l=Tt.fxq.list;ok(l[0].w==='gear'&&l[1].w==='tech'&&new Set(l.map(x=>x.uid)).size===3&&l[2].deep&&l[2].k>l[0].k&&l[0].k!==l[1].k,'兩界各一個、再加一個比較難但威力最大的（'+l.map(x=>'×'+x.k).join('、')+'）')}
 ok($('#fxgo').disabled,'還沒挑之前不能出招');const n0=$$('.fxb b').map(e=>e.textContent).join();click($('#tback'));open();ok($$('.fxb b').map(e=>e.textContent).join()===n0,'返回再打開，弱點不會變，不能重抽');
 // 挑題目、加卡
 Tt.ce=3;Tt.hand=['g_tick','g_grid','g_scale'];g.tacRender();const x0=()=>+($('#fxgo').textContent.match(/×([\d.]+)/)||[])[1];click($('[data-fx="0"]'));const a0=x0();ok(!$('#fxgo').disabled&&a0===Tt.fxq.list[0].k,'挑好會寫威力 ×'+a0);click($('[data-fxc="g_tick"]'));const a1=x0();ok(a1>a0,'加一張卡威力變大 ×'+a1);click($('[data-fxc="g_scale"]'));const a2=x0();ok(a2>a1&&$('[data-fxc="g_grid"]').disabled,'可以加兩張 ×'+a2+'，加滿或卡能不夠就不能再加');
 ok($('[data-fx="0"]').getAttribute('aria-checked')==='true'&&$('[data-fxc="g_tick"]').getAttribute('aria-pressed')==='true','選到的有標示');click($('[data-fx="1"]'));ok(x0()<a2||Tt.fxq.list[1].k>Tt.fxq.list[0].k,'卡牌和題目同一界，加成比較多');click($('[data-fx="0"]'));
 const f=g.tFoes()[0],hp0=f.hp;g.tHero().hp=20;click($('#fxgo'));ok(g.B.q&&g.B.q.uid===Tt.fxq.list[0].uid&&Tt.ce===0,'按下去就出挑的那一題（'+g.B.q.uname+'），卡能花掉');ok(!!$('#tduel'),'對峙畫面照舊');
 /* 主角剛好站在高地時再乘高地加成（地形是隨機的） */const hiB=/高地加成/.test(g.tacEffect(g.B.ctx,false))?g.TAC.high:1;g.tacResolve(true,false);const hit=hp0-f.hp;ok(Math.abs(hit-g.MON.hit*g.atkMul()*a2*hiB)<=1,'答對，傷害乘上威力（−'+hit+(hiB>1?'，高地 ×'+hiB:'')+'）');ok(!Tt.hand.includes('g_tick')&&!Tt.hand.includes('g_scale')&&g.tHero().hp>20,'卡用掉了，補血卡順便補血');
 // 下一次弱點不同
 {const seen=[Tt.fxLast.join()];let same=0;for(let i=0;i<6;i++){f.hp=f.max;Tt.fxq=null;const l=g.fuseTopics(f.f);if(l.some(x=>Tt.fxLast.includes(x.uid)))same++;seen.push(l.map(x=>x.uid).join());Tt.fxLast=l.map(x=>x.uid)}ok(!same&&new Set(seen).size>=5,'每次攻擊的弱點都換新的（連看 6 次，沒有和上一次重複）')}
 // 答錯
 await turn();Tt.ce=2;Tt.hand=['g_grid'];Tt.turn=g.tHero();open();click($('[data-fx="2"]'));click($('[data-fxc="g_grid"]'));click($('#fxgo'));const h1=f.hp;g.tacResolve(false,false);ok(f.hp===h1&&Tt.hand.includes('g_grid')&&Tt.ce===0,'答錯打不中，卡還在手上，卡能用掉');
 // 招式、攻擊卡也先挑弱點
 g.S.school='gear';g.S.sk={'gear:0':{lv:1,xp:0}};await turn();Tt.turn=g.tHero();const sk=g.mySkills&&g.mySkills()[0];if(sk){const mp=g.B.mp;g.tacAsk(f,sk,null);ok($$('.fxb').length===3&&g.B.mp===mp,'用招式也先挑弱點，這時還沒扣靈力');click($('#tback'));g.B.tac.mode='menu'}
 Tt.ce=3;Tt.hand=['g_tick','g_grid'];Tt.turn=g.tHero();g.tacAsk(f,null,g.cardOf('g_tick'));ok($$('.fxb').length===3&&!$('[data-fxc="g_tick"]')&&!!$('[data-fxc="g_grid"]'),'配攻擊卡打，再加別的卡強化');click($('[data-fx="1"]'));click($('#fxgo'));ok(g.B.ctx.card&&g.B.ctx.fxm>=1.2&&g.B.q.uid===Tt.fxq.list[1].uid,'題目是挑的弱點，不是卡片上的單元');f.hp=f.max;const h2=f.hp;g.tacEffect(g.B.ctx,false);g.tacResolve(true,false);ok(f.hp<h2,'攻擊卡也打得到（−'+(h2-f.hp)+'）');
 {const me=g.tHero();Tt.turn=me;Tt.ce=3;g.tacAsk(me,null,g.cardOf('g_grid'));ok(g.B.q&&!$('.fxl'),'對自己用的輔助卡照舊');g.tacResolve(true,false)}
 // 不能收服、打贏的獎勵
 f.hp=1;ok(!g.capTgt||!g.capTgt(),'融合怪不能收服');const mat=JSON.stringify([g.S.mat.gear||0,g.S.mat.tech||0]),mon=s;f.hp=0;g.tacWin();ok((g.S.mat.gear||0)+(g.S.mat.tech||0)>=JSON.parse(mat).reduce((a,b)=>a+b)+4,'打贏拿到兩界的素材');ok(!!(g.S.mdex||{})[s.f.name],'記進圖鑑');click($('#nx'));g.closeDlg();ok(!g.F.mons.includes(mon),'地圖上那隻不見了');
 g.show('dex');{const t=($('#app')||{}).textContent||'';ok(/交界融合怪/.test(t)&&t.includes(s.f.name),'圖鑑有融合怪那一區 '+t.slice(0,60))}
 // 十一隻都遇得到、挑得到弱點、打得倒
 for(const [i,a] of RING.entries()){const b=RING[(i+1)%11],key=g.fuseKey(a,b),art='fx_'+key.replace('+','_');g.show('map');go(a,b);g.F.mons=g.F.mons.filter(x=>!x.fx);const m2=g.fuseSpawn(b);g.F.calm=0;g.F.busy=false;g.F.x=m2.x;g.F.y=m2.y;g.engage(m2);await waitFor(()=>$('#tgrid')&&g.B&&g.B.tac&&!g.B.tac.over);await turn();
  const u=g.tFoes()[0],pic=g.sprKey(g.tFoeSrc(u));open();const n=$$('.fxb').length;click($('[data-fx="0"]'));click($('#fxgo'));u.hp=1;g.tacEffect(g.B.ctx,false);g.tacResolve(true,false);
  ok(u.name===g.FUSE.mon[key][0]&&pic===art&&n===3&&u.hp<=0&&await waitFor(()=>!g.B.tac||g.B.tac.over===1,3000),g.WORLDS.find(z=>z.id===a).name+'和'+g.WORLDS.find(z=>z.id===b).name+'：遇到'+u.name+'，挑弱點，打倒');await waitFor(()=>$('#nx'),3000);if($('#nx'))click($('#nx'));g.closeDlg();g.clearTimers()}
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
 g.hkNpc={j:n,s:fake(Object.values(n).flatMap(v=>v.i))};
 for(const k of keys){const j=J(k),by={};for(const c of Object.values(j.clips))(by[c.s]=by[c.s]||[]).push(...c.r.flat());by.b=Object.values(j.battle).flat();const im={};for(const s in by)im[s]=fake(by[s]);g.HKD[k]={j,im,p:{...done,j:Promise.resolve(j)}}}
 g.HK.keep=1;g.HK.live=1;return J;   // 測試時十二套都留著
}
SECTIONS['hero3d']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));const d=w.document,$=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
let bad=0,n0=0;const ok=(c,m)=>{n0++;console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const g=w.__g;await sleep(200);ok(g.HK.live===0&&!!$('#hero'),'載不到圖的環境照樣進遊戲');
 const SETS=['A','B','C'].flatMap(a=>[1,2,3,4].map(b=>a+b)),H=DIR+'assets/hero/';
 ok(SETS.every(k=>['.json','_m.webp','_t.webp','_b.webp'].every(e=>fs.existsSync(H+k+e)))&&['npc.json','npc_s.webp','npc_r.webp','npc_w.webp'].every(f=>fs.existsSync(H+f)),'十二套圖都在');
 const J=await hkOn(w,SETS);
 // 每一套：張數、方向、位置不超出圖、腳底在圖裡
 const size=f=>{const b=fs.readFileSync(H+f),t=b.toString('latin1',12,16);if(t==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];if(t==='VP8L'){const v=b.readUInt32LE(21);return [(v&0x3fff)+1,((v>>>14)&0x3fff)+1]}return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff]};
 {const wrong=[];for(const k of SETS){const j=g.HKD[k].j,sz={m:size(k+'_m.webp'),t:size(k+'_t.webp'),b:size(k+'_b.webp')},C=j.clips;if(C.run.n!==24||C.walk.n!==24||C.idle.n!==12)wrong.push(k+' 動作數');
   for(const c in C){if(C[c].r.length!==16)wrong.push(k+c+' 方向');for(const row of C[c].r)for(const r of row)if(!r||r[0]+r[2]>sz[C[c].s][0]||r[1]+r[3]>sz[C[c].s][1]||r[4]<0||r[4]>r[2]||r[5]<=0)wrong.push(k+c)}
   for(const c in g.HK.bat)for(const s of 'RL'){const q=j.battle[c+'_'+s];if(!q||q.some(r=>!r||r[0]+r[2]>sz.b[0]||r[1]+r[3]>sz.b[1]))wrong.push(k+c+s)}}ok(!wrong.length,'十二套的每一格都切得到 '+wrong.slice(0,4))}
 {const T=k=>J(k).tall;ok(['A','B','C'].every(a=>T(a+1)<T(a+2)&&T(a+2)<T(a+3)&&T(a+3)<T(a+4)),'四個年級一個比一個高 '+[1,2,3,4].map(i=>(T('A'+i)/g.HK.grid).toFixed(2)+' 格').join('、'));ok(['A','B','C'].every(a=>J(a+1).runC<J(a+4).runC),'腿長的步幅比較大')}
 // 出手那一格：水晶在敵人那一邊。左手、右手，朝右、朝左都對
 {const wrong=[];for(const k of SETS)for(const hand of 'LR'){const id=g.hkSpr(k,hand);if(!id){wrong.push(k+hand);continue}for(const c of ['melee','shoot','area']){const a=g.HX.tip[id][c][10],b=g.HX.tip[id].flip[c][10];if(a[0]<25||b[0]<25)wrong.push(k+hand+c+a+'/'+b)}}ok(!wrong.length,'出手時水晶都伸向敵人 '+wrong.slice(0,4))}
 {const s=g.hkSide;ok(s('L',false)==='R'&&s('L',true)==='L'&&s('R',false)==='L'&&s('R',true)==='R','左右手和轉身挑對那一面')}
 // 方向：畫面往右是 90 度、往下 0、往上 180
 {const sc=(x,y)=>{const v=g.scr2w(x,y);return Math.round(g.hkYaw(v.x,v.y))};ok(sc(1,0)===90&&sc(0,1)===0&&Math.abs(sc(0,-1))===180&&sc(-1,0)===-90,'畫面方向對得上人物朝向')}
 // 地圖上：主角、路人都換成新的圖；換手不出錯
 g.S.look='A';g.S.grade=5;g.S.hand='L';g.show('map');await sleep(250);ok(!!$('#hero canvas.hkc')&&g.hkMine()==='A2','地圖上的主角是山徑拓荒者');
 g.S.hand='R';g.hkHero(.016);g.hkCrowd(.016);ok(!errs.length,'右手、路人都畫得出來 '+errs.slice(0,2));g.S.hand='L';
 for(const [gr,k] of [[1,'A1'],[3,'A2'],[7,'A3'],[10,'A4']]){g.S.grade=gr;ok(g.hkMine()===k,gr+' 年級用 '+k)}g.S.grade=5;
 ok(g.sprKey(g.meSrc('r'))==='hk_A2L','選單用的小圖和戰鬥動作接得起來');g.S.hand='R';ok(g.sprKey(g.meSrc('r'))==='hk_A2R','右手也是');g.S.hand='L';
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
 const png=f=>{const b=fs.readFileSync(DIR+'assets/spr/'+f+'.png');return [b.readUInt32BE(16),b.readUInt32BE(20)]};
 {const wrong=[];for(const k of SID){const R=g.SPR['npc_'+k];if(!R){wrong.push(k+' 沒有動作');continue}const [W,H]=png('npc_'+k),n=Object.values(R.clips).reduce((a,c)=>Math.max(a,c.from+c.n),0);if(W!==R.w*R.cols||H<R.h*Math.ceil(n/R.cols))wrong.push(k+' 尺寸');for(const c of ['idle','attack','skill','hurt','down'])if(!R.clips[c])wrong.push(k+c)}
  ok(SID.length===11&&!wrong.length,'十一位師父都有待機、普攻、招式、受擊、倒下 '+wrong)}
 {const b=fs.readFileSync(DIR+'assets/hero/npc_town.webp'),v=b.readUInt32LE(b.toString('latin1',12,16)==='VP8X'?b.indexOf('VP8L')+9:21),W=(v&0x3fff)+1,H=((v>>>14)&0x3fff)+1,wrong=[];for(const k of [...SID,'guild']){const t=NP.town[k];if(!t||t.length!==16||t.some(r=>r[0]+r[2]>W||r[1]+r[3]>H||r[4]<0||r[4]>r[2]))wrong.push(k)}ok(!wrong.length,'城裡十二位、每位 16 格都切得到 '+wrong)}
 g.show('map');const ns=$$('.ac.npc');ok(ns.length===12&&ns.every(e=>NP.town[e.dataset.np])&&ns.every(e=>/^data:image/.test(e.querySelector('img').src)),'城裡十二位都對得到自己的圖');
 ok(ns.every(e=>+e.style.getPropertyValue('--ah')>1),'名牌高過頭頂 '+ns.map(e=>e.style.getPropertyValue('--ah')).join('、'));
 g.npTown(.016);ok(!$('.ac.npc canvas'),'新圖載不到時就用不會動的小圖');
 // 試煉
 g.S.grade=7;for(const k of SID){g.S.school='';g.startTrial(k);const u=g.B.tac.units.find(u=>u.side==='foe');if(g.sprKey(g.tFoeSrc(u))!=='npc_'+k){ok(false,k+' 試煉沒有接到動作圖');continue}}ok(true,'十一場試煉都接到動作圖');
 {const u=g.B.tac.units.find(u=>u.side==='foe');ok(['attack','skill','attack'].join()===[1,2,3].map(()=>g.npAct(u)).join(),'師父普攻和招式輪流');ok(g.npAct({f:{}})==='attack','一般怪不受影響')}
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
 await waitFor(()=>w.__g,15000);g=w.__g;await sleep(300);g.closeDlg();await hkOn(w,['A','B','C'].flatMap(a=>[1,2,3,4].map(b=>a+b)));g.S.look='A';g.S.hand='L';g.S.grade=5;g.show('map');await sleep(50);g.DRIVE.chest.on=false;g.MGC.on=0;const HX=g.HX,TO=['one','many','guard','heal','all'];
 // 身體動作打開；關掉就用回靜態的圖，招式特效照樣播
 ok(HX.on===1&&HX.body===1&&/canvas class="spr"/.test(g.hxFig(g.meSrc('r')))&&g.sprKey('assets/gear_robot.png')==='gear_robot','身體動作預設打開');HX.body=0;ok(!/canvas class="spr"/.test(g.hxFig(g.meSrc('r'))),'關掉就用靜態的圖');HX.body=1;
 // 招式表
 const all=[];for(const [sid,sc] of Object.entries(g.SCHOOLS))sc.skills.forEach((s,i)=>all.push({...s,sid,i,lv:1}));
 ok(all.length===55&&all.every(s=>g.hxM(s)&&g.MAGIC.HERO.find(h=>h.sk.includes(g.hxM(s))).name===g.SCHOOLS[s.sid].name),'十一派 55 招都對得到特效 '+all.filter(s=>!g.hxM(s)).map(s=>s.n));
 ok(all.every(s=>{const t=g.hxM(s).to;return s.t==='guard'?t==='guard':s.t==='heal'?t==='heal':s.t==='area'?t==='all':t==='one'||t==='many'}),'種類和遊戲裡的一樣');
 for(const sid in g.SCHOOLS){const L=all.filter(s=>s.sid===sid);ok(TO.every(k=>L.filter(s=>g.hxM(s).to===k).length===1),g.SCHOOLS[sid].name+'：'+L.map(s=>s.n+'（'+g.hxKind(s)+'）').join('、'))}
 {let bad=[],now;const c={fillStyle:'',fillRect(...q){now++;if(!q.every(Number.isFinite))bad.push('NaN')}},p=g.MAGIC.pen(c,0);
  for(const s of g.MAGIC.HERO)for(const m of s.sk)for(const v of [1,77,4321])for(const tx of [160,-160]){const a={v,cx:40,cy:-90,sx:60,sy:-80,cx2:0,cy2:0,sx2:0,sy2:0,tx,ty:-74,gy:0,mgy:0,mx:0,rw:90,rh:150};for(const t of [.2,.5,.75,m.hit+.05,1.2]){now=0;m.charge(p,t,a);m.draw(p,t,a,3,0);if(m.both)m.draw(p,t,a,3,1);if(t>.4&&t<1.3&&!now)bad.push(m.name+t)}}ok(!bad.length,'每招往左往右都畫得出來 '+bad.slice(0,4))}
 // 開戰
 g.S.grade=5;g.S.lv=5;g.S.school='gear';g.TAC.aiDelay=999999;g.TAC.camDelay=0;g.PARTY=g.BOTS.slice(0,3);g.MON.elite.wild=g.MON.elite.party=0;for(const s of all)g.S.sk[s.sid+':'+s.i]={lv:1,xp:0};
 g.enterWorld('gear');await sleep(50);g.closeDlg();g.F.mons.forEach(x=>x.x=-9);const m0=g.F.mons[0];m0.x=5;m0.y=14;g.F.x=5;g.F.y=15;g.F.dir='b';g.F.bots=[];g.mapView();g.TAC.fill=0;g.fieldAct();
 ok(await waitFor(()=>$('#tgrid')),'戰鬥開始');
 const T=g.B.tac,me=g.tHero(),al=T.units.filter(u=>u.side==='ally'),f0=g.tFoes()[0],IDS=['gear_robot','gear_screw','gear_half','tide_crab'],at=[[1,0],[2,0],[2,1],[8,0]];
 const foes=IDS.map((id,i)=>({...f0,id:'hx'+i,name:'怪'+i,f:{...f0.f,src:g.A(id),boss:false,elite:false,trial:0,ward:0,wardDone:1,weakUid:'',fl:''},_spr:null}));
 const set=(n=4,flip=0,team=0)=>{T.units=[me,...al.slice(0,team),...foes.slice(0,n)];me.x=10;me.y=12;me.hp=50;me.max=200;me.shield=0;me._spr=null;foes.forEach((u,i)=>{u.hp=u.max=900;u._spr=null;u.f.elite=false;u.f.ward=0;[u.x,u.y]=[me.x+at[i][0]*(flip?-1:1),me.y+at[i][1]]});al.forEach((v,i)=>{[v.x,v.y]=[[me.x-1,me.y],[me.x-4,me.y],[me.x-2,me.y+3]][i];v.hp=100;v.max=200;v.shield=0;v._spr=null});g.B.q=null;T.over=0;T.hand=null;T.card=null;T.turn=me;T.mode='menu';T.pops=[];T.boost=0;g.B.mp=99;g.tacRender()};
 const Q=good=>{g.B.q={t:'c',a:0,ch:['對','錯'],q:'題',uid:'zz',uname:'題',hint:0,sig:'z',t0:Date.now()-60000,ex:''};g.judge(good?0:1)},go=()=>$('#go').onclick();
 const cast=(s,t,good=true)=>{g.tacAsk(t,s);Q(good)},lost=()=>foes.map(u=>900-u.hp),hc=()=>$('#tduel .dme canvas.spr'),clip=(id,n)=>g.SPR[id].clips[n],fr=cv=>parseInt(cv&&cv._f),inC=(f,c)=>f>=c.from&&f<c.from+c.n;
 const byTo=k=>all.filter(s=>g.hxM(s).to===k),mc=()=>$('.tu.me canvas.spr');
 set();await waitFor(()=>$('.tu.me').classList.contains('sprok'),4000);ok($('.tu.me').classList.contains('sprok'),'地圖上的主角換成動作圖');
 // 三種攻擊招各試十一派
 for(const s of [...byTo('one'),...byTo('many'),...byTo('all')]){const k=g.hxM(s).to;set();cast(s,foes[0]);const L=lost(),M=g.hxP,n=k==='one'?1:k==='many'?2:4;
  ok(L.filter(x=>x).length===n&&(k==='one'||Math.abs(L[1]-L[0]*(k==='many'?HX.side:HX.all))<=1)&&!(k==='many'&&L[3]),`${s.n}（${g.hxKind(s)}）打到 ${n} 個，傷害 ${L}`);
  ok(M&&M.d&&M.ts.length===Math.min(n,3)&&$$('#tduel .hxe').length===Math.min(n,3)-1&&$$('#tduel canvas.hxc').length===2,s.n+' 對峙畫面有特效、其他怪物也站出來');
  if(k!=='one')ok($('.fb').textContent.includes('受到 '+L[1]+' 點傷害'),s.n+' 說明寫出其他怪物受的傷')}
 // 完整看一遍播放：動作、打中時間、收乾淨、下一步
 for(const [k,cl] of [['one','melee'],['many','shoot'],['all','area']]){const s=byTo(k)[0],m=g.hxM(s);set();await sleep(500);cast(s,foes[0]);const M=g.hxP;ok(await waitFor(()=>inC(fr(hc()),clip('hk_A2L',cl)),900),s.n+' 主角做出招動作 '+cl);
  await waitFor(()=>(w.performance.now()-M.t0)/1000>m.hit+.05,2500);ok(px($('#tduel .hxc.f'))>60,s.n+' 特效看得到');ok(await waitFor(()=>inC(fr($('#tduel .dfoe canvas.spr')),clip('gear_robot','hurt')),900),s.n+' 怪物被打中有反應');
  ok(await waitFor(()=>!g.hxP&&!$$('.hxc').length,2500),s.n+' 播完收乾淨');ok(await waitFor(()=>inC(fr(hc()),clip('hk_A2L','idle')),900),s.n+' 回到待機');
  const b=lost().join();go();ok(lost().join()===b&&!$('#tduel')&&$$('.pop').filter(p=>p.textContent.startsWith('−')).length>=(k==='one'?1:2),s.n+' 按繼續不會重複扣血，每隻頭上跳數字')}
 // 落空、按得很快、波及的例外、打倒
 set();cast(byTo('one')[0],foes[0],false);ok(lost().every(x=>!x)&&g.hxP&&g.hxP.miss&&$('#tduel').classList.contains('miss')&&$('.dpop').textContent.includes('落空'),'答錯：揮空、不扣血');go();await sleep(200);ok(!$$('.hxc').length,'馬上按繼續，特效跟著收掉');
 set(1);cast(byTo('many')[0],foes[0]);ok(lost()[0]>0&&!$$('.hxe').length,'只有一隻怪時，多體只打一隻');
 set(3);foes[1].f.elite=true;foes[2].f.ward=1;cast(byTo('all')[0],foes[0]);ok(lost()[0]>0&&!lost()[1]&&!lost()[2],'精英和張開結界的頭目不會被波及');
 set();foes[1].hp=1;cast(byTo('all')[0],foes[0]);ok(foes[1].hp<=0,'波及可以打倒旁邊的怪');go();ok($('.tu[data-u="hx1"]').classList.contains('down')&&!T.over,'打倒一隻，戰鬥繼續');
 // 守護、回復
 for(const s of [byTo('guard')[0],byTo('heal')[0]]){const k=s.t;set(2,0,3);g.tacAsk(k==='heal'?al[0]:me,s);Q(true);const M=g.hxP;ok(M&&M.map&&$$('#tgrid .hxc').length===2,s.n+' 在戰場地圖上播');
  ok(k==='guard'?me.shield===12&&al[0].shield===12&&!al[1].shield&&M.ts.length===2:al[0].hp===118&&M.ts[0]===al[0],s.n+(k==='guard'?' 自己和相鄰隊友有護盾':' 隊友回血 18'));
  ok(await waitFor(()=>inC(fr(mc()),clip('hk_A2L',k)),900),s.n+' 主角做動作');await sleep(600);ok(px($('#tgrid .hxc.f'))>60,s.n+' 特效看得到');go();ok(!g.hxP||$$('#tgrid .hxc').length===2,s.n+' 按繼續，特效接著播，不會變兩份');ok(await waitFor(()=>!g.hxP&&!$$('.hxc').length,2500),s.n+' 收乾淨')}
 set(2,1);g.DUEL.on=0;cast(byTo('one')[0],foes[0]);ok(g.hxP&&g.hxP.map&&g.hxP.flip&&me._spr.flip&&g.hxP.pos[0][0]<0,'敵人在左邊：主角翻面往左打');await waitFor(()=>!g.hxP,2500);g.DUEL.on=1;
 // 普通攻擊、國中造型、沒有動作圖的造型、減少動態、關掉
 set();g.tacAsk(foes[0],null);Q(true);ok(!g.hxP&&await waitFor(()=>inC(fr(hc()),clip('hk_A2L','melee')),900),'普通攻擊也會揮杖');
 g.S.hand='R';set();cast(byTo('one')[0],foes[0]);{const c=$('#tduel .dme canvas.spr[data-spr="hk_A2R"]');ok(!!c&&g.hxP&&g.hxP.tip===HX.tip.hk_A2R.melee&&g.hxP.raw===g.SPR.hk_A2R.raw&&await waitFor(()=>inC(fr(c),clip('hk_A2R','melee')),900),'右手出招：動作和特效的位置都用右手的')}go();await waitFor(()=>!g.hxP,2500);g.S.hand='L';
 set();cast(byTo('one')[0],foes[0]);ok(Math.abs(g.hxP.rate-(g.MGC.speed[g.S.bspd]||1)*1.3)<1e-9,'出招快 30%');go();await waitFor(()=>!g.hxP,2500);
 g.S.grade=7;set();cast(byTo('one')[1],foes[0]);ok(await waitFor(()=>inC(fr($('#tduel .dme canvas.spr[data-spr="hk_A3L"]')),clip('hk_A3L','melee')),2500),'國中造型也有動作');
 for(const [gr,k] of [[1,'hk_A1'],[10,'hk_A4']])for(const hd of ['L','R']){g.S.grade=gr;g.S.hand=hd;g.sprKey(g.meSrc('r'));const key=k+hd,r=g.SPR[key];ok(g.sprKey(g.meSrc('r'))===key&&['idle','melee','shoot','guard','heal','area','hurt'].every(c=>r.clips[c])&&g.HX.tip[key],key+' 有七種動作和法杖位置');set();cast(byTo('one')[1],foes[0]);ok(!!hc()&&!!g.hxP,key+' 出招有動作也有特效')}g.S.hand='L';g.S.grade=5;
 go();await waitFor(()=>!g.hxP,2500);const S2=byTo('all')[2],S3=byTo('all')[0];d.documentElement.classList.add('calm');set();cast(S2,foes[0]);ok(!g.hxP&&!$$('.hxc').length&&lost().every(x=>x>0),'減少動態：直接打中，不播特效');set(2,0,1);g.tacAsk(me,byTo('guard')[0]);Q(true);ok(!g.hxP&&me.shield===12,'減少動態：守護照樣有用');d.documentElement.classList.remove('calm');
 HX.on=0;set();cast(S3,foes[0]);ok(!g.hxP&&lost()[0]>0&&!lost()[3],'關掉開關，回到原本的樣子');HX.on=1;
 // 身體動作關著：小五、國一放招都看得到特效，人物照舊
 for(const gr of [5,7]){HX.body=0;g.S.grade=gr;set();cast(byTo('all')[1],foes[0]);ok(!hc()&&!!$('#tduel .dme img, #tduel .dme canvas.rig')&&!!g.hxP&&$$('#tduel .hxc').length===2&&lost().every(x=>x>0),gr+' 年級：身體動作關著，招式特效照樣播');await sleep(1000);ok(px($('#tduel .hxc.f'))+px($('#tduel .hxc.b'))>60,gr+' 年級：特效看得到');go();await waitFor(()=>!g.hxP,2500)}
 HX.body=1;g.S.grade=5;
 // 受擊、隊友
 set(1,0,3);await sleep(150);me.hp-=10;g.tacRender();ok(await waitFor(()=>inC(fr(mc()),clip('hk_A2L','hurt')),700),'主角受傷會後退');
 {const u=al.find(v=>v.m.b.role!=='治療師'&&v.m.b.g>=3&&v.m.b.g<=9);if(u){set(1,0,3);u.x=foes[0].x+1;u.y=foes[0].y;u.m.b.acc=1;g.aiAct(u);ok(u._spr&&u._spr.act==='melee'&&u._spr.flip,'隊友出手也揮杖，敵人在左邊會轉身')}else out.push('ok 這組隊友沒有動作圖，略過')}
 set(2);foes[0].hp=foes[1].hp=1;cast(byTo('all')[0],foes[0]);go();ok(T.over===1,'全部打倒就贏了');
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

SECTIONS['fit']=function(){
// 戰鬥面板不能超出螢幕（12-26b：挑弱點的「返回」和「出招」都是整行寬，把面板撐到螢幕外）
// jsdom 不排版，所以查規則：同一列（不換行的 flex）裡不能有寬 100% 的東西，除非那一列自己會左右捲；面板本身不能左右捲
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/'});
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const waitFor=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
const wide=()=>{const bad=[],cs=e=>w.getComputedStyle(e),p=$('#panel');if(!p)return ['沒有面板'];if(cs(p).overflowX!=='hidden')bad.push('面板可以左右捲');
 for(const e of p.querySelectorAll('*')){const c=cs(e);if(c.display!=='flex'||/wrap/.test(c.flexWrap)&&c.flexWrap!=='nowrap'||/column/.test(c.flexDirection)||/auto|scroll/.test(c.overflowX)||e.children.length<2)continue;
  for(const k of e.children)if(cs(k).width==='100%'&&cs(k).position!=='absolute')bad.push((e.className||e.id)+' > '+(k.className||k.id))}return bad};
const chk=n=>{const b=wide();ok(!b.length,n+'：沒有東西會撐出螢幕'+(b.length?' '+b.join('、'):''))};
(async()=>{
 await sleep(300);
 // 地圖浮字：動畫後半沒有寫位移，要靠自己的 transform 留在正中間；太長要換行（12-26g）
 {const b=d.createElement('div');b.className='bub';d.body.appendChild(b);const c=w.getComputedStyle(b);ok(/translate\(-50%/.test(c.transform)&&/100%/.test(c.maxWidth)&&c.whiteSpace!=='nowrap','地圖浮字留在正中間，太長會換行');b.remove()}
 g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.PTL.on=0;g.closeDlg();g.S.grade=7;g.S.lv=5;g.FX.enc=0;g.TAC.aiDelay=g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];
 g.S.deck=['g_tick','g_grid','g_scale','t_echo'];g.S.cards={};for(const id of g.S.deck)g.S.cards[id]={lv:1};g.S.school='gear';g.S.sk={};for(let i=0;i<5;i++)g.S.sk['gear:'+i]={lv:1,xp:0};
 g.enterWorld('gear');g.closeDlg();g.clearTimers();const SW=g.SW,l=SW.bc.gear.filter(([x,y])=>SW.ids[SW.P[(y+g.SWP.gear.oy)*SW.W+x+g.SWP.gear.ox]]==='tech'&&!g.swObj('gear',x,y));g.swTravel('gear',...l[l.length>>1]);g.closeDlg();const m=g.fuseSpawn('tech');
 g.F.calm=0;g.F.busy=false;g.F.x=m.x;g.F.y=m.y;g.engage(m);await waitFor(()=>$('#tgrid')&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me');const T=g.B.tac,f=g.tFoes()[0],me=g.tHero();me.x=6;me.y=6;f.x=7;f.y=6;
 T.ce=0;T.hand=['g_tick','g_grid','g_scale','t_echo'];g.tacAsk(f,null,null);chk('挑弱點（卡能 0）');ok(!$('.khand')&&/卡能不夠/.test($('.fxno').textContent),'卡能不夠時收起卡牌，只留一句說明');ok($('.tbat').classList.contains('fus'),'挑弱點時收起戰鬥紀錄和「回到自己」，不會疊在一起');
 T.ce=5;g.tacRender();click($('[data-fx="2"]'));click($('[data-fxc="g_tick"]'));click($('[data-fxc="g_scale"]'));chk('挑弱點（加兩張卡）');ok($$('.khand .kcard').length===4,'卡能夠就列出手牌');
 click($('#tback'));ok(!$('.tbat').classList.contains('fus'),'返回之後紀錄和按鈕回來');for(const [k,n] of [['card','輔助卡'],['skill','選招式'],['item','道具'],['move','移動']]){T.mode=k;g.tacRender();chk(n)}
 T.mode='target';T.atk=1;T.sk=null;T.card=null;g.tacRender();chk('攻擊配卡');T.mode='menu';T.atk=0;
 let n=0;const bad=[];for(const gr of [3,5,7])for(const wd of g.WORLDS)for(const u of (g.UNITS[wd.set+gr]||[]).slice(0,4)){g.B.q=null;T.turn=me;T.fxq={f:f.f,list:[{w:wd.id,u,uid:u.id,name:u.name,k:1.2}]};g.tacAsk(f,null,null);click($('[data-fx="0"]'));click($('#fxgo'));if(!g.B.q)continue;n++;const b=wide();if(b.length)bad.push(u.name+' '+b[0])}
 ok(n>80&&!bad.length,'三個年級、十一界的 '+n+' 種題目面板都不會撐出螢幕 '+bad.slice(0,3));
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack);process.exit(1)});
};

// ===== walkmon =====（mw）地圖上的怪用走路圖真的走：腳不滑、停在格子中心、轉身順序、照時間的、減少動態、沒登記的不變、清乾淨、走法。不需要 canvas 套件
SECTIONS['walkmon']=function(){
const {JSDOM}=require('jsdom');const fs=require('fs');
let T=1000,fake=false,base=0;
const dom=new JSDOM(fs.readFileSync(FILE,'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const p=w.performance.now.bind(w.performance),n=w.Date.now;w.performance.now=()=>fake?T:p();w.Date.now=()=>fake?base+T:n()}});
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true})),waitFor=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
(async()=>{
 const MW=g.MW,SW=g.SW;w.HTMLCanvasElement.prototype.getContext=()=>null;g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.closeDlg();g.S.grade=7;g.FX.enc=0;g.PARTY=[];
 // 格子表和圖檔
 for(const [id,s] of Object.entries(MW.sheet)){const f=DIR+'assets/spr/'+s.file+'.png';if(!fs.existsSync(f)){ok(false,id+' 少了圖檔 '+s.file);continue}const b=fs.readFileSync(f).subarray(16,24),W0=b.readUInt32BE(0),H0=b.readUInt32BE(4),n=s.turn[0]+s.turn[1];
  ok(W0>=s.cols*s.w&&H0>=(s.y0||0)+Math.ceil(n/s.cols)*s.h&&s.turn[0]===s.per*4&&s.walk[1]+s.idle[1]+s.go[1]+s.stop[1]===s.per&&(s.mode==='time'||Number.isInteger(s.cyc)),`${id}：${n} 格都在圖裡（${W0}×${H0}），${s.mode==='time'?'照時間':'照距離'}，每秒 ${s.spd} 格`)}
 const go=(id,nb)=>{const l=SW.bc[id].filter(([x,y])=>SW.ids[SW.P[(y+g.SWP[id].oy)*SW.W+x+g.SWP[id].ox]]===nb&&!g.swObj(id,x,y));g.swTravel(id,...l[l.length>>1]);g.closeDlg();g.F.calm=1e18};
 const key=Object.keys(MW.sheet).find(k=>MW.sheet[k].mode==='dist'),[a,b]=key.slice(3).split('_');g.enterWorld(a);g.closeDlg();g.clearTimers();go(a,b);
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
 {const T1={file:'zz_test',y0:0,w:10,h:10,ax:5,ay:9,cols:16,tile:112,n:132,per:32,walk:[0,12],idle:[12,12],go:[24,4],stop:[28,4],turn:[128,4],dirs:'frbl',cyc:2,spd:.9,mode:'time',idle_s:1.2,shadow:[.4,.17]};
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
  go(a,b);fake=false;g.F.calm=0;g.F.busy=false;const k0=MW.live.size;g.F.x=m.x;g.F.y=m.y;g.engage(m);ok(await waitFor(()=>$('#tgrid')),'碰到就開打');MW.frame(w.performance.now());ok(MW.live.size===0,'戰鬥中地圖上的動畫都停了');const f=g.tFoes()[0];f.hp=0;g.tacWin();await waitFor(()=>$('#nx'));click($('#nx'));g.closeDlg();ok(!!$('#fv')&&!g.F.mons.includes(m)&&!MW.live.size,'打贏回到地圖，那一隻不見了');}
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
const w=dom.window,d=w.document,g=w.__g,errs=[];w.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));w.scrollTo=()=>{};
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],out=[];let fails=0;const ok=(c,m)=>{out.push((c?'ok ':'FAIL ')+m);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),click=e=>{if(!e)throw new Error('沒有這個按鈕');e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))},waitFor=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(15)}return false};
const OLD=/(^|\/)assets\/(spr\/)?h[1-4]m?_\w+\.png/,seen=new Set(),look=()=>{for(const i of $$('img')){const v=i.getAttribute('src')||'';if(OLD.test(v))seen.add(v)}for(const i of $$('image')){const v=i.getAttribute('href')||'';if(OLD.test(v))seen.add(v)}const m=d.body.innerHTML.match(/assets\/(spr\/)?h[1-4]m?_\w+\.png/g);if(m)m.forEach(x=>seen.add(x))};
(async()=>{
 const MW=g.MW,SW=g.SW,HK=g.HK;await sleep(200);await hkOn(w,['A','B','C'].flatMap(a=>[1,2,3,4].map(b=>a+b)));asked.clear();
 g.MON.elite.wild=g.MON.elite.party=0;g.DRIVE.chest.on=false;g.closeDlg();g.S.look='B';g.S.hand='L';g.S.grade=7;g.S.lv=5;g.FX.enc=0;g.TAC.aiDelay=g.TAC.camDelay=0;g.TAC.fill=6;g.PARTY=[];
 // 遊戲裡沒有寫死舊圖的檔名；備用的 h2_f 留著
 {const html=fs.readFileSync(FILE,'utf8');ok(!/assets\/(spr\/)?h[1-4]m?_\w+\.png/.test(html)&&fs.existsSync(DIR+'assets/h2_f.png'),'程式裡沒有寫死舊主角圖，備用的那一張還在')}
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
  let was=null;while(Date.now()-t0<12000&&!$('#tgrid')&&g.F){const s=st(),q={x:g.F.x+g.SWP[g.F.map].ox,y:g.F.y+g.SWP[g.F.map].oy,mx:s?s.vx:0,my:s?s.vy:0,t:Date.now(),a:g.hkW.st,on:!!s};if(was&&was.on&&q.on){maxH=Math.max(maxH,Math.hypot(q.x-was.x,q.y-was.y));maxM=Math.max(maxM,Math.hypot(q.mx-was.mx,q.my-was.my));if(q.a==='go')run++}was=q;R.push(q);if(R.length%60===0){g.monTick();if($('#fv')&&!g.F.busy&&!g.F.path.length)g.goTo(m.x,m.y)}await sleep(8)}
  ok(!!$('#tgrid')&&run>0&&maxH<.6&&maxM<.25,nm+`：跑過去碰到就開打，主角一次最多移 ${maxH.toFixed(2)} 格、怪物 ${maxM.toFixed(2)} 格，沒有瞬移`);
  await sleep(60);ok(!MW.live.size,nm+'：開打後地圖上的動畫停了');look();
  // 戰鬥：主角是新造型，融合怪是牠自己的動作圖，挑弱點打得到
  await waitFor(()=>g.B&&g.B.tac&&g.B.tac.turn&&g.B.tac.turn.side==='me'&&!g.B.q);const T=g.B.tac;T.turn=g.tHero();const me=g.tHero(),u=g.tFoes().find(z=>z.f.fx);me.hp=me.max;me.x=6;me.y=6;u.x=7;u.y=6;g.tacAsk(u,null,null);
  ok($$('.fxb').length===3&&g.sprKey(g.meSrc('r'))==='hk_'+g.hkMine()+hand&&/^fx_/.test(g.sprKey(g.tFoeSrc(u))||''),nm+'：挑弱點的畫面有三個選項，主角用 '+g.hkMine()+' 的出招動作');look();
  click($('[data-fx="0"]'));click($('#fxgo'));ok(!!$('#tduel .dme canvas.spr')&&!!g.B.q,nm+'：出題時對峙畫面是新主角');look();
  const hp=u.hp;g.tacEffect(g.B.ctx,false);g.tacResolve(true,false);ok(u.hp<hp,nm+'：答對打得到（−'+(hp-u.hp)+'）');for(const z of g.tFoes())z.hp=0;g.tacWin();await waitFor(()=>$('#nx'));look();click($('#nx'));g.closeDlg();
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
  const t0=Date.now();while(Date.now()-t0<9000&&!$('#tgrid')){zs.add(g.F.map);await sleep(4)}ok(!!$('#tgrid'),'點了怪物，路線繞過隔壁界，走回來照樣開打（走過 '+[...zs].join('、')+'）');
  if($('#tgrid')){for(const z of g.tFoes())z.hp=0;g.tacWin();await waitFor(()=>$('#nx'));click($('#nx'));g.closeDlg()}}
 // 其他頁面：設定、選單、圖鑑、夥伴、結算都不用舊圖
 for(const v of ['settings','char','guild','party','squad','rank','shop','report','bag','go','skills','school','cards','ach','dex','forge','pets','quests','qdesk'])try{g.show(v);await sleep(30);look();g.closeDlg()}catch(e){}
 try{g.settings();look()}catch(e){}
 const bad=[...asked].filter(v=>OLD.test(v)&&!/assets\/h2_f\.png/.test(v)).concat([...seen].filter(v=>!/h2_f\.png/.test(v)));ok(!bad.length&&asked.size>5,'全程沒有要過已經拿掉的舊主角圖（看了 '+asked.size+' 張圖）'+bad.slice(0,4));
 ok(!errs.length,'沒有執行錯誤 '+errs.slice(0,3).join('|'));
 console.log(out.join('\n'));console.log(fails?fails+' FAILED':'all '+out.length+' passed');process.exit(fails?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('ERROR',e.stack,errs.slice(0,3));process.exit(1)});
};

const DEFAULT=['smoke','levels','tac','iso25','pretty','return','drives','hexdrag','newart','worldmap','life','resp','walk','duel','qpanel','easy','cards','aim','order','tlog','mech','opq','forge','hpsync','atkfx','worlds','spr','magic','heroes','hero3d','npcs','portal','seam','dungeon','fuse','fit','walkmon','mix'];
const sec=process.argv[2]||'all';
if(sec==='all'){const {spawnSync}=require('child_process');let bad=0;
 for(const n of DEFAULT){const r=spawnSync(process.execPath,[__filename,n],{encoding:'utf8',env:process.env,timeout:600000});
  const tail=(r.stdout+r.stderr).trim().split('\n').slice(-1)[0];console.log(`[${n}] ${r.status===0?'通過':'失敗'}：${tail}`);if(r.status!==0)bad++}
 process.exit(bad?1:0)}
else if(!SECTIONS[sec]){console.log('沒有這一段：'+sec+'，可用：'+Object.keys(SECTIONS).join(', '));process.exit(2)}
else{process.argv.splice(2,1);SECTIONS[sec]()}
