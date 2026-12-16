'use strict';{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ADM=document.documentElement.dataset.mode=='admin',REPO='juphak9-maker/transfer',FILE='data.json',canW=ADM;
const link=s=>esc(s).replace(/https:\/\/[^\s<>&]+(?:&#38;[^\s<>&]+)*/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
// [id, 업무명, 자료 폴더 이름, 단계 이름 초안, 개요]
const SEED=[
['retire-edu','정년퇴직예정자 퇴직준비교육','★1. 정년퇴직예정자 퇴직준비교육 실시',['대상자 파악','교육 신청과 안내','교육비 처리','복무 처리']],
['intern','실무수습 및 우수인재','★2. 실무수습 및 우수인재',['배치와 임용','평가','보수와 복무 처리','정규 임용']],
['study-group','연구학습조직','★연구학습조직',['공모와 선정','운영비 교부','중간 점검','결과보고와 정산']],
['hr','인사업무','★인사업무',['정기인사 준비','수시인사 처리','인사기록 정리','발령 후 후속 처리']],
['reward-leave','포상휴가','★포상휴가',['대상과 부여 기준 확인','신청과 승인','사용 기한과 잔여일 관리']],
['chief-meeting','행정실장회의','★행정실장회의',['개최 계획 수립','안건 취합','장소와 준비물 챙기기','참석 안내','결과 정리']],
['salary-step','호봉','★호봉',['정기승급','초임호봉 획정','호봉 재획정','승급 제한 확인']],
['edu-check','교육훈련 실적 자체점검','1. 교육훈련 실적 자체점검(분기별, 연말)',['실적 추출','미달자 안내','분기 점검','연말 점검과 결과 보고'],'분기별·연말 교육훈련 실적 자체점검'],
['edu-apply','교육훈련(연수) 신청','2. (교육훈련)연수 신청',['공문과 수요 확인','신청 접수와 선정','교육기관에 신청','수료 후 실적 처리']],
['honor-pay','명예퇴직수당 및 특별수당','3. 명예퇴직수당 및 특별수당',['신청 접수','대상 요건 확인','수당 산정과 예산 확보','심사 결과에 따라 지급']],
['award','상훈','4. 상훈',['추천 대상자 파악','공적조서와 구비서류','공적심사','전수식 준비']]];
const blank=(id,o)=>{const t={id,title:'',star:false,over:'',sched:[],plan:'',issue:'',open:[],ref:'',contact:'',files:[],ops:[{y:'2025',t:''}],memo:{},att:{},del:false,pid:'',ord:0,u:0,...o};
 if(!Array.isArray(t.steps))t.steps=(t.how||'').split('\n').map(s=>s.replace(/^\s*(·|\d+\.)\s*/,'').trim()).filter(Boolean).map(s=>{const i=s.indexOf(': ');return i>0?{t:s.slice(0,i),d:s.slice(i+2)}:{t:s.replace(/:$/,''),d:''}});return t};
const S={tasks:Object.fromEntries(SEED.map(([id,title,dir,st,over],i)=>[id,blank(id,{title,ref:'폴더: '+dir,over:over||'',ord:i+1,steps:st.map(t=>({t,d:''}))})])),info:{gn:'',tel:'',date:'2027-01-01',etc:'',u:0}};
const KEY='handover-v1',J=x=>JSON.parse(JSON.stringify(x));let cur=null,tab='steps',stepAt=0,edit=false;
const get=(s,k)=>{try{return s.getItem(k)}catch{return null}},put=(s,k,v)=>{try{v==null?s.removeItem(k):s.setItem(k,v);return true}catch{return false}};
// 업무마다 나중에 고친 쪽을 남긴다
const merge=o=>{for(const t of Object.values(o?.tasks||{})){const c=S.tasks[t.id];if(!c||(t.u||0)>c.u)S.tasks[t.id]=blank(t.id,J(t))}if(o?.info&&(o.info.u||0)>S.info.u)Object.assign(S.info,J(o.info))};
const par=t=>{const p=S.tasks[t.pid];return p&&!p.del&&!p.pid&&p!=t?p:null},all=()=>Object.values(S.tasks).filter(t=>!t.del).sort((a,b)=>a.ord-b.ord),tops=()=>all().filter(t=>!par(t)),kids=p=>all().filter(t=>par(t)==p);
const live=()=>tops().flatMap(p=>[p,...kids(p)]),sibs=t=>par(t)?kids(par(t)):tops();
// 같은 단계의 업무를 arr 순서로 놓고 전체 번호를 다시 매긴다. 하위 업무는 상위 업무를 따라간다
const arrange=arr=>{const p=arr.length&&par(arr[0]),top=p||!arr.length?tops():arr;top.flatMap(x=>[x,...(x==p?arr:kids(x))]).forEach((x,n)=>{if(x.ord!=n+1){x.ord=n+1;touch(x)}})};
const nm=t=>t.title||'이름 없는 업무',T=()=>S.tasks[cur];

/* 암호화: 저장소가 공개라서 내용은 열람 비밀번호로 잠가 올린다 */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)),enc=new TextEncoder,dec=new TextDecoder;
const keyOf=async(pw,salt,it)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:it},await crypto.subtle.importKey('raw',enc.encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
async function lock(o,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),it=600000;return JSON.stringify({v:1,it,salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(pw,salt,it),enc.encode(JSON.stringify(o)))))})}
async function unlock(txt,pw){const x=JSON.parse(txt);try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(x.iv)},await keyOf(pw,un64(x.salt),x.it),un64(x.data))))}catch{throw Error('pw')}}

/* 깃허브 저장 */
let token='',pass='',sha=null,pub=null,box=localStorage,busy=false;
const say=(t,w)=>{$('#save').textContent=t;$('#save').className=w?'wait':''},changed=()=>JSON.stringify(S)!=pub;
async function api(path,o={}){let r;try{r=await fetch('https://api.github.com/repos/'+REPO+path,{...o,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'}})}catch{throw Error('net')}if(!r.ok)throw Object.assign(Error('api'),{status:r.status});return r.json()}
async function pull(){try{const r=await api('/contents/'+FILE);sha=r.sha;return dec.decode(un64(r.content))}catch(e){if(e.status==404){sha=null;return null}throw e}}
const keyUrl=(q='')=>new URL('./',location.href).href+q+'#k='+b64(enc.encode(pass)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const copy=async(t,m)=>{try{await navigator.clipboard.writeText(t);toast(m)}catch{prompt('아래 내용을 복사하세요.',t)}};
const why=e=>e.message=='pw'?'열람 비밀번호가 맞지 않습니다.':e.message=='net'?'깃허브에 연결하지 못했습니다. 인터넷 연결을 확인하세요.':e.status==401?'연결 키가 만료되었거나 잘못되었습니다. 새로 만들어 주세요.':e.status==404?'연결 키를 만들 때 transfer 저장소를 선택하지 않은 것 같습니다.':e.status==403?'연결 키에 저장 권한이 없습니다. Contents 권한이 Read and write인지 확인하세요.':'깃허브 오류로 처리하지 못했습니다. 잠시 뒤 다시 시도하세요.';
function status(){$('#see').href=keyUrl();if(!busy)changed()?say('아직 반영하지 않은 수정이 있습니다',1):say('모두 반영됨')}
function touch(o){o.u=Math.max(Date.now(),o.u+1);put(box,KEY,JSON.stringify(S));status()}
let chain=Promise.resolve();const seq=f=>chain=chain.then(f,f);
async function publish(){if(busy)return false;busy=true;$('#pub').disabled=true;say(up.length?'첨부파일을 먼저 올리는 중':'깃허브에 저장하는 중');return seq(save)}
async function save(){let ok=false;say('깃허브에 저장하는 중');
 try{for(let n=0;;n++){const snap=JSON.stringify(S),body=await lock(S,pass);
   try{const r=await api('/contents/'+FILE,{method:'PUT',body:JSON.stringify({message:'인수인계 내용 수정',content:b64(enc.encode(body)),...(sha?{sha}:{})})});sha=r.content.sha;pub=snap;ok=true;break}
   catch(e){if(n||![409,422].includes(e.status))throw e;const t=await pull();if(t)merge(await unlock(t,pass))}}
  toast('저장했습니다. 후임자 창에는 1~2분 뒤에 보입니다.')}catch(e){toast(why(e)+' 수정한 내용은 이 브라우저에 남아 있습니다.')}
 busy=false;$('#pub').disabled=false;status();if(ok)sweep();return ok}

/* 첨부파일: 파일마다 새 열쇠로 암호화해 files/에 올리고, 열쇠와 이름은 암호화된 본문에만 둔다 */
const MAX=25*1048576,up=[],gone=new Set,hex=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join(''),rnd=n=>crypto.getRandomValues(new Uint8Array(n)),FP=id=>'files/'+id+'.bin';
const size=n=>n<1024?n+'B':n<1048576?Math.round(n/1024)+'KB':(n/1048576).toFixed(1)+'MB',aes=(k,u)=>crypto.subtle.importKey('raw',k,'AES-GCM',false,[u]);
const box_=(t,k,mk)=>k=='t'?t:k[0]!='@'?t.steps[k]:mk?((t.att||={})[k.slice(1)]||={files:[]}):t.att?.[k.slice(1)],holders=t=>[t,...t.steps,...Object.values(t.att||{})];
const allFiles=()=>Object.values(S.tasks).filter(t=>!t.del).flatMap(t=>holders(t).flatMap(o=>o.files||[]));
const chips=(a,ed,o)=>(a||[]).map(f=>`<span class="fl"><button data-dl="${esc(f.id)}" title="내려받기"><b>${esc(f.n)}</b> <small>${size(f.s)}</small></button>${ed?`<button class="sq" data-fx="${esc(f.id)}" aria-label="${esc(f.n)} 첨부 빼기">✕</button>`:''}</span>`).join('')+(ed?up.filter(u=>u.o==o).map(u=>`<span class="fl wait">${esc(u.n)} 올리는 중</span>`).join(''):'');
const paint=()=>document.querySelectorAll('#form_ [data-fl]').forEach(x=>{const t=T(),o=t&&box_(t,x.dataset.fl);if(o)x.innerHTML=chips(o.files,true,o)});
function attach(list,o,t){for(const f of list){
  if(f.size>MAX){toast(`‘${f.name}’은(는) ${size(f.size)}라서 올릴 수 없습니다. 파일 하나에 25MB까지 됩니다.`);continue}
  const u={o,n:f.name};up.push(u);seq(async()=>{try{
    let raw;try{raw=await f.arrayBuffer()}catch{throw Error('dir')}
    const id=hex(rnd(16)),k=rnd(32),iv=rnd(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(k,'encrypt'),raw)),all=new Uint8Array(12+c.length);all.set(iv);all.set(c,12);
    const body=JSON.stringify({message:'첨부파일 추가',content:b64(all)});for(let n=0;;n++)try{await api('/contents/'+FP(id),{method:'PUT',body});break}catch(e){if(n||e.status!=409)throw e}
    (o.files||=[]).push({id,n:f.name,s:f.size,k:b64(k)});touch(t);toast(`‘${f.name}’을(를) 첨부했습니다. ‘저장하고 반영’을 눌러야 후임자에게 보입니다.`)}
   catch(e){toast(`‘${f.name}’을(를) 올리지 못했습니다. `+(e.message=='dir'?'폴더는 압축 파일로 만들어 올려 주세요.':why(e)))}
   up.splice(up.indexOf(u),1);if(edit){paint();pre()}})}
 paint()}
async function download(id,b){const f=allFiles().find(x=>x.id==id);if(!f||!/^[0-9a-f]{32}$/.test(id))return;b.disabled=true;
 try{const r=ADM?await fetch('https://api.github.com/repos/'+REPO+'/contents/'+FP(id),{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+token}}):await fetch(FP(id));if(!r.ok)throw 0;
  const a=new Uint8Array(await r.arrayBuffer()),p=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.subarray(0,12)},await aes(un64(f.k),'decrypt'),a.subarray(12)),l=document.createElement('a');
  l.href=URL.createObjectURL(new Blob([p],{type:'application/octet-stream'}));l.download=f.n;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),60000)}
 catch{toast('파일을 받지 못했습니다. 방금 올린 파일이면 1~2분 뒤에 다시 누르세요.')}b.disabled=false}
// 이번에 뺀 첨부파일은 반영이 끝난 뒤 저장소에서도 지운다
const sweep=()=>{for(const id of gone){gone.delete(id);seq(async()=>{if(allFiles().some(f=>f.id==id))return;try{const r=await api('/contents/'+FP(id));await api('/contents/'+FP(id),{method:'DELETE',body:JSON.stringify({message:'첨부파일 삭제',sha:r.sha})})}catch{}})}};
const ed=()=>touch(T());

const pd=s=>/^(\d+)-(\d+)-(\d+)$/.exec(s||''),kd=s=>{const m=pd(s);return m?`${m[1]}. ${+m[2]}. ${+m[3]}.`:'기한 없음'};
const opens=()=>live().flatMap(t=>t.open.filter(r=>r.t.trim()).map(r=>({...r,k:t}))).sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1);

const sub=t=>par(t)?'<span class="sub" aria-hidden="true">└</span> ':'',trail=t=>(par(t)?esc(nm(par(t)))+' &gt; ':'')+esc(nm(t));
const sn=t=>(t.star?'<span class="star">★</span> ':'')+esc(nm(t));
const todo=o=>o.map(r=>`<button data-go="${esc(r.k.id)}" data-tab="open"><b class="due">${kd(r.d)}</b><span>${esc(r.t)}<small>${esc(nm(r.k))}</small></span></button>`).join('')||`<p class="mut">등록된 일이 없습니다.</p>`;
function home(){const l=live(),o=opens(),mo=new Date().getMonth()+1+'월',ms=l.flatMap(t=>t.sched.filter(r=>r.m==mo&&r.t.trim()).map(r=>[t,r.t]));
 return `<div class="head"><div><p class="path">담당 업무</p><h2>담당 업무 목록</h2></div>${canW?'<button id="add">업무 추가</button>':''}</div>
 <div class="cols"><div class="ca"><table class="lst"><thead><tr><th class="h">번호</th><th>업무명</th><th class="h">절차</th><th class="h">일정</th><th>남은 일</th>${ADM?'<th>작성한 설명</th>':''}</tr></thead><tbody>${l.map(t=>`<tr data-go="${esc(t.id)}"><td class="h">${par(t)?'':tops().indexOf(t)+1}</td><td class="l">${sub(t)}<button class="lk" data-go="${esc(t.id)}">${sn(t)}</button></td><td class="h">${t.steps.length}단계</td><td class="h">${t.sched.length||'-'}</td><td>${t.open.length?`<span class="due">${t.open.length}건</span>`:'-'}</td>${ADM?`<td>${t.steps.filter(s=>s.d.trim()).length} / ${t.steps.length}</td>`:''}</tr>`).join('')}</tbody></table>
 <p class="mut" style="margin:8px 0 0"><span class="star">★</span> 중요 업무 · 전체 ${l.length}건</p>
 </div><aside class="cb duo"><section><h3>먼저 챙길 일</h3><div class="pl">${todo(o.slice(0,5))}</div></section><section><h3>${mo} 일정</h3><div class="pl">${ms.map(([t,x])=>`<button data-go="${esc(t.id)}" data-tab="sched"><b>${mo}</b><span>${esc(x)}<small>${esc(nm(t))}</small></span></button>`).join('')||'<p class="mut">등록된 일정이 없습니다.</p>'}</div></section></aside></div>`}
const todos=()=>`<div class="head"><div><p class="path">남은 일</p><h2>남은 일 목록</h2></div></div><div class="pl">${todo(opens())}</div>${canW?'<p class="mut" style="margin-top:8px">업무를 열고 ‘수정’에서 남은 일을 적으면 기한이 빠른 순서로 모입니다.</p>':''}`;
function about(){const I=S.info,m=pd(I.date),f=(k,l,ty,ph='')=>`<tr><th><label for="i-${k}">${l}</label></th><td>${canW?ty=='area'?`<textarea id="i-${k}" data-g="${k}">${esc(I[k])}</textarea>`:`<input id="i-${k}" data-g="${k}" type="${ty}" value="${esc(I[k])}" placeholder="${ph}">`:`<div class="txt">${ty=='date'?m?kd(I[k]):'-':link(I[k])||'-'}</div>`}</td></tr>`;
 return `<div class="head"><div><p class="path">인계 정보</p><h2>인계 정보</h2></div></div><table class="kv" id="info">${f('gn','전임자','text')}${f('tel','연락처','text','내선번호 등')}${f('date','업무 변경일','date')}${f('etc','남기는 말','area')}</table>${ADM?`<h3 style="margin-top:34px">관리자 설정</h3><table class="kv"><tr><th><label for="npw">열람 비밀번호 변경</label></th><td><div class="acts"><input id="npw" type="password" autocomplete="new-password" placeholder="새 비밀번호(8자 이상)" style="max-width:280px"><button id="setpw">변경하고 반영</button></div></td></tr><tr><th>후임자 링크</th><td><button id="lk">코드 없이 열리는 링크 복사</button><p class="mut" style="margin-top:6px">이 링크로 열면 코드를 묻지 않습니다. 링크를 가진 사람은 누구나 볼 수 있으니 후임자에게만 보내세요. 비밀번호를 바꾸면 링크도 새로 보내야 합니다.</p></td></tr><tr><th>깃허브 연결</th><td><button id="out">이 컴퓨터에서 연결 해제</button></td></tr></table>`:''}`}

const opn=r=>(/^\d{4}$/.test(r.y.trim())?r.y.trim()+'년도':r.y.trim())+' 운영 현황';
// 엑셀에서 붙여 넣은 칸(탭으로 나뉜 줄)은 표로 보여 준다
const grid=g=>{g=g.map(r=>r.map(c=>c.trim())).filter(r=>r.some(Boolean));if(!g.length)return'';
 const w=Math.max(...g.map(r=>r.length)),keep=[...Array(w).keys()].filter(c=>g.some(r=>r[c]));g=g.map(r=>keep.map(c=>r[c]||''));
 // 첫 줄에 빈 칸이 있으면 엑셀에서 합친 제목으로 보고, 아래 줄에 글이 있는 만큼 옆으로 합친다
 const n=keep.length,top=g[0],two=g.length>2&&!!top[0]&&top.some(c=>!c)&&top.every((c,k)=>c||g[1][k]),tag=(t,c,a='')=>`<${t}${a}${c.length<=10?' class="sh"':''}>${link(c)}</${t}>`;let h='',down=new Set;
 if(two){for(let k=0;k<n;){let e=k+1;while(e<n&&!top[e])e++;const v=e==k+1&&!g[1][k];if(v)down.add(k);h+=tag('th',top[k],(e>k+1?` colspan="${e-k}"`:'')+(v?' rowspan="2"':''));k=e}h=`<tr>${h}</tr><tr>${g[1].map((c,k)=>down.has(k)?'':tag('th',c)).join('')}</tr>`}else h=`<tr>${top.map(c=>tag('th',c)).join('')}</tr>`;
 const mid=top.map((_,k)=>g.slice(two?2:1).every(r=>r[k].length<=10));
 return `<div class="pst"><table><thead>${h}</thead><tbody>${g.slice(two?2:1).map(r=>`<tr>${r.map((c,k)=>tag('td',c,mid[k]?' align="center"':'')).join('')}</tr>`).join('')}</tbody></table></div>`};
const sheet=x=>{let h='',b=[],g=[];const f1=()=>{if(b.join('').trim())h+=`<p class="txt">${link(b.join('\n').trim())}</p>`;b=[]},f2=()=>{h+=grid(g);g=[]};
 for(const l of x.replace(/\r/g,'').split('\n'))if(l.includes('\t')){f1();g.push(l.split('\t'))}else{f2();b.push(l)}f1();f2();return h};
const TABS=[['steps','처리 절차',t=>t.steps.length],['ops',t=>t.ops.length==1?opn(t.ops[0]):'운영 현황',()=>0],['sched','일정',t=>t.sched.length],['open','남은 일',t=>t.open.length],['plan','진행 상황과 계획',()=>0],['issue','주의할 점',()=>0]];
const none=()=>`<p class="mut">등록된 내용이 없습니다.${canW?' ‘수정’을 눌러 적어 주세요.':''}</p>`;
const two=(h,r)=>r.length?`<table class="kv"><thead><tr><th>${h}</th><th>내용</th></tr></thead><tbody>${r.map(([a,b])=>`<tr><td>${a}</td><td>${link(b)}</td></tr>`).join('')}</tbody></table>`:none();
const memo=t=>(t.memo?.[tab]||'').trim();
function pane(t){const m=memo(t),b=body(t),f=t.att?.[tab]?.files,w=f?.length?`<div class="tabf"><h3>첨부파일</h3><div class="fls">${chips(f)}</div></div>`:'';return (m?`<div class="memo"><b>메모</b><div class="txt">${link(m)}</div></div>`:'')+((m||w)&&b==none()?'':b)+w}
function body(t){
 if(tab=='steps')return t.steps.length?`<div class="stp">${t.steps.map((s,i)=>`<details name="st"${i==stepAt?' open':''}><summary><u>${i+1}</u><span>${esc(s.t||'이름 없는 단계')}</span></summary><div class="txt">${s.d.trim()?link(s.d):`<span class="mut">${canW?'아직 설명이 없습니다. ‘수정’을 눌러 적어 주세요.':'설명이 없습니다.'}</span>`}${s.files?.length?`<div class="fls">${chips(s.files)}</div>`:''}</div></details>`).join('')}</div>`:none();
 if(tab=='ops'){const a=t.ops.filter(r=>r.t.trim());return a.length?a.map(r=>`<section class="opv"><h3>${esc(opn(r))}</h3>${sheet(r.t)}</section>`).join(''):none()}
 if(tab=='sched')return two('시기',t.sched.filter(r=>r.t.trim()).sort((a,b)=>MON.indexOf(a.m)-MON.indexOf(b.m)).map(r=>[esc(r.m),r.t]));
 if(tab=='open')return two('기한',t.open.filter(r=>r.t.trim()).map(r=>[`<span class="due">${kd(r.d)}</span>`,r.t]));
 return t[tab].trim()?`<p class="txt">${link(t[tab])}</p>`:none()}
function task(pv){const t=T(),kv=(h,x,k)=>`<tr><th>${h}</th><td>${ADM&&!pv?`<button class="mini ed" data-ed="${k}" aria-label="${h} 수정">수정</button>`:''}<div class="txt">${x.trim()?link(x):'<span class="mut">-</span>'}</div></td></tr>`;
 return `<div class="head"><div><p class="path">담당 업무 &gt; ${trail(t)}</p><h2>${sn(t)}</h2></div>${pv?'':'<button data-a="all">목록</button>'}${canW&&!pv?'<button data-a="edit" class="main">수정</button>':''}</div>
 <div class="cols task"><aside class="cb"><table class="kv">${kv('업무 소개',t.over,'over')}${kv('자료 위치',t.ref,'ref')}${kv('경기도교육청 담당부서',t.contact,'contact')}</table>
 ${t.files?.length?`<h3 style="margin-top:24px">첨부파일</h3><div class="fls">${chips(t.files)}</div>`:''}${kids(t).length?`<h3 style="margin-top:24px">하위 업무</h3><div class="pl">${kids(t).map((k,i)=>`<button data-go="${esc(k.id)}"><b>${i+1}</b><span>${sn(k)}${k.over.trim()?`<small>${esc(k.over)}</small>`:''}</span></button>`).join('')}</div>`:''}</aside>
 <div class="ca"><div class="tabs" role="tablist">${TABS.map(([k,n,c])=>`<button role="tab" data-t="${k}" aria-selected="${k==tab}">${typeof n=='function'?esc(n(t)):n}${c(t)?` (${c(t)})`:''}</button>`).join('')}</div><div role="tabpanel">${pane(t)}</div></div></div>`}
// 수정 화면 탭: 기본 정보 + 보는 화면과 같은 순서
let etab='base';const ETABS=()=>[['base','기본 정보'],...TABS.map(([k,n,c])=>[k,(typeof n=='function'?n(T()):n)+(c(T())?` (${c(T())})`:'')])];
const etabs=()=>{const b=$('#etabs');if(!b)return;const L=ETABS(),i=L.findIndex(x=>x[0]==etab),f=b.contains(document.activeElement),g=$('#efoot').contains(document.activeElement);
 b.innerHTML=L.map(([k,n])=>`<button role="tab" data-e="${k}" aria-selected="${k==etab}">${esc(n)}</button>`).join('');
 $('#efoot').innerHTML=(i?`<button data-e="${L[i-1][0]}">이전: ${esc(L[i-1][1])}</button>`:'<span></span>')+(i<L.length-1?`<button class="main" data-e="${L[i+1][0]}">다음: ${esc(L[i+1][1])}</button>`:'<button class="main" data-a="view">수정 마치기</button>');
 document.querySelectorAll('#form_ [data-p]').forEach(x=>x.hidden=x.dataset.p!=etab);if(f||g)b.children[i].focus({preventScroll:true})};
const pre=()=>{etabs();const p=$('#prev');if(p)p.innerHTML='<p>후임자에게 보이는 화면</p>'+task(true)};

const MON=['매월','분기별','수시',...Array.from({length:12},(_,i)=>i+1+'월')];
const area=(k,t,d,ph)=>`<div class="sec"><div><label class="t" for="f-${k}">${t}</label><p class="mut">${d}</p></div><div><textarea id="f-${k}" data-k="${k}" placeholder="${ph}">${esc(T()[k])}</textarea></div></div>`;
const rows=k=>T()[k].map((r,i)=>k=='ops'?`<div class="opr"><label><input data-r="ops" data-i="${i}" data-f="y" value="${esc(r.y)}" inputmode="numeric" aria-label="연도"> 년도</label><button class="sq" data-x="ops" data-i="${i}" aria-label="${esc(r.y)}년도 삭제">✕</button><textarea id="r-ops-${i}" data-r="ops" data-i="${i}" data-f="t" aria-label="${esc(opn(r))}" placeholder="예: 운영 횟수, 참여 인원, 집행 예산, 추진 결과">${esc(r.t)}</textarea></div>`:k=='steps'?`<div class="st"><b>${i+1}</b><input id="r-steps-${i}" data-r="steps" data-i="${i}" data-f="t" value="${esc(r.t)}" placeholder="단계 이름" aria-label="${i+1}단계 이름"><button class="sq" data-up="${i}" aria-label="위로" ${i?'':'disabled'}>↑</button><button class="sq" data-x="steps" data-i="${i}" aria-label="단계 삭제">✕</button><textarea data-r="steps" data-i="${i}" data-f="d" aria-label="${i+1}단계 설명" placeholder="언제, 어디서, 어떻게 하는지 적어 주세요">${esc(r.d)}</textarea><div class="fbar"><div class="fls" data-fl="${i}">${chips(r.files,true,r)}</div><button class="mini" data-pick="${i}">이 단계에 파일 추가</button></div></div>`
 :`<div class="row">${k=='sched'?`<select data-r="sched" data-i="${i}" data-f="m" aria-label="시기">${MON.map(m=>`<option${m==r.m?' selected':''}>${m}</option>`).join('')}</select>`:`<input type="date" data-r="open" data-i="${i}" data-f="d" value="${esc(r.d)}" aria-label="기한">`}<input id="r-${k}-${i}" data-r="${k}" data-i="${i}" data-f="t" value="${esc(r.t)}" placeholder="${k=='sched'?'할 일':'남은 일과 다음 단계'}" aria-label="내용"><button class="sq" data-x="${k}" data-i="${i}" aria-label="줄 삭제">✕</button></div>`).join('');
const block=(k,t,d,b)=>`<div class="sec"><div><span class="t">${t}</span><p class="mut">${d}</p></div><div><div id="rows-${k}">${rows(k)}</div><button data-n="${k}">${b}</button></div></div>`;
const files=k=>{const o=box_(T(),k);return `<div class="sec"><div><span class="t">첨부파일</span><p class="mut">파일 하나에 25MB까지 됩니다.</p></div><div><div class="fls" data-fl="${k}">${o?chips(o.files,true,o):''}</div><button class="dropz" data-pick="${k}"><b>파일을 여기로 끌어 놓거나 눌러서 고르세요</b><small>${k=='@steps'?'단계 위에 놓으면 그 단계에 붙습니다. ':''}개인정보가 든 파일은 올리지 마세요.</small></button></div></div>`};
const note=k=>`<div class="sec"><div><label class="t" for="m-${k}">메모</label><p class="mut">적으면 이 탭의 맨 위에 보입니다.</p></div><div><textarea id="m-${k}" data-m="${k}" placeholder="후임자에게 따로 알려 줄 내용">${esc(T().memo?.[k])}</textarea></div></div>`;
function form(){const t=T(),l=sibs(t),i=l.indexOf(t),k=kids(t).length;
 return `<div class="split"><div id="form_"><div class="head"><div><p class="path">담당 업무 &gt; ${trail(t)} &gt; 수정</p><h2>업무 내용 수정</h2></div><button class="main" data-a="view">수정 마치기</button></div>
 <div class="acts" style="margin-bottom:12px"><button data-a="star" aria-pressed="${t.star}">${t.star?'★ 중요':'☆ 중요 표시'}</button><button data-mv="-1" ${i?'':'disabled'}>위로 옮기기</button><button data-mv="1" ${i<l.length-1?'':'disabled'}>아래로 옮기기</button>${par(t)?'':'<button data-a="sub">하위 업무 추가</button>'}<button data-a="rm">업무 삭제</button></div>
 <div class="tabs" id="etabs" role="tablist" aria-label="수정할 항목"></div>
 <div class="frm" data-p="base"><div class="sec"><div><label class="t" for="f-title">업무명</label></div><div><input id="f-title" data-k="title" value="${esc(t.title)}" placeholder="업무명"></div></div>
 <div class="sec"><div><label class="t" for="f-pid">상위 업무</label><p class="mut">고르면 그 업무 아래로 들어갑니다.</p></div><div><select id="f-pid" ${k?'disabled':''}><option value="">없음 (맨 위 단계)</option>${tops().filter(x=>x!=t).map(x=>`<option value="${esc(x.id)}"${par(t)==x?' selected':''}>${esc(nm(x))}</option>`).join('')}</select>${k?'<p class="mut">하위 업무가 있는 업무는 다른 업무 아래로 넣을 수 없습니다.</p>':''}</div></div>`
 +area('over','업무 소개','무슨 업무인지, 누구를 대상으로 하는지 한두 줄로 적습니다.','예: 관내 일반직 공무원을 대상으로 하는 ○○ 업무')
 +area('ref','자료 위치','https://로 시작하는 주소는 누르면 열립니다.','폴더: …')
 +area('contact','경기도교육청 담당부서','부서 이름과 담당자, 전화번호를 적습니다.','예: ○○과 ○○담당, 031-000-0000')
 +files('t')
 +'</div><div class="frm" data-p="steps">'
 +block('steps','처리 절차','처음에 들어 있는 단계 이름은 초안이니 실제 업무에 맞게 고치세요.','단계 추가')+note('steps')+files('@steps')
 +'</div><div class="frm" data-p="ops">'
 +block('ops','운영 현황','그해에 실제로 어떻게 운영했는지 적습니다. 엑셀 표를 복사해 붙여 넣으면 표로 보입니다.','다른 연도 추가')+note('ops')+files('@ops')
 +'</div><div class="frm" data-p="sched">'
 +block('sched','일정','연간 일정 화면에도 함께 모입니다.','일정 추가')+note('sched')+files('@sched')
 +'</div><div class="frm" data-p="open">'
 +block('open','남은 일','업무가 바뀌는 날까지 끝나지 않는 일입니다.','남은 일 추가')+note('open')+files('@open')
 +'</div><div class="frm" data-p="plan">'
 +area('plan','진행 상황과 계획','올해 어디까지 했고 앞으로 무엇을 해야 하는지 적습니다.','예: 2027년 계획은 1월 중 수립 예정')+files('@plan')
 +'</div><div class="frm" data-p="issue">'
 +area('issue','주의할 점','실수하기 쉬운 부분이나 자주 받는 질문을 적습니다.','예: 마감 직전에 문의가 몰리므로 …')+files('@issue')
 +'</div><div class="foot" id="efoot"></div></div><aside class="prev" id="prev"></aside></div>'}
function year(){const now=new Date().getMonth()+1+'월',l=live();return `<div class="head"><div><p class="path">연간 일정</p><h2>연간 업무 일정</h2></div></div><table class="mon">${[...MON.slice(3),...MON.slice(0,3)].map(m=>`<tr class="${m==now?'now':''}"><th>${m}</th><td><ul>${l.flatMap(t=>t.sched.filter(r=>r.m==m&&r.t.trim()).map(r=>`<li><button class="lk" data-go="${esc(t.id)}" data-tab="sched">${esc(r.t)} <small>${esc(nm(t))}</small></button></li>`)).join('')||'<li class="mut">-</li>'}</ul></td></tr>`).join('')}</table>`}
function found(q){const r=[],has=s=>s.toLowerCase().includes(q.toLowerCase());
 for(const t of live()){const p=(k,w,s)=>has(s)&&r.push([t,k,w,s]);p('steps','업무',t.title+' '+t.over);t.steps.forEach(s=>p('steps','절차',s.t+(s.d?': '+s.d:'')));t.sched.forEach(s=>p('sched','일정',s.m+' '+s.t));t.open.forEach(s=>p('open','남은 일',s.t));t.ops.forEach(r=>r.t.trim()&&p('ops','운영 현황',opn(r)+' '+r.t.replace(/\t/g,' ')));Object.entries(t.att||{}).forEach(([k,o])=>o.files.forEach(f=>p(k,'첨부',f.n)));Object.entries(t.memo||{}).forEach(([k,x])=>p(k,'메모',x));p('plan','진행 상황',t.plan);p('issue','주의할 점',t.issue);[...(t.files||[]),...t.steps.flatMap(s=>s.files||[])].forEach(f=>p('steps','첨부',f.n));p('steps','자료',t.ref);p('steps','담당부서',t.contact)}
 return `<div class="head"><div><p class="path">검색</p><h2>‘${esc(q)}’ 검색 결과 ${r.length}건</h2></div></div><div class="pl">${r.map(([t,k,w,s])=>{const i=Math.max(0,s.toLowerCase().indexOf(q.toLowerCase())-20);return `<button data-go="${esc(t.id)}" data-tab="${k}"><b>${w}</b><span>${esc((i?'…':'')+s.slice(i,i+90).trim())}<small>${esc(nm(t))}</small></span></button>`}).join('')||'<p class="mut">다른 낱말로 찾아보세요.</p>'}</div>`}

let shown=null;function draw(){const q=$('#q').value.trim(),h=location.hash.slice(1);shown=h;cur=S.tasks[h]&&!S.tasks[h].del?h:null;if(!cur||!canW)edit=false;
 lnb();$('#v').innerHTML=q?found(q):cur?(edit?form():task()):h=='year'?year():h=='todo'?todos():h=='about'?about():home();if(edit)pre()}
const lnb=()=>{const a=live(),h=location.hash.slice(1);const row=t=>`<button data-go="${esc(t.id)}" aria-current="${t.id==cur}"${par(t)?' class="kid"':''}><span>${sub(t)}${sn(t)}</span>${ADM?'<i class="grip" aria-hidden="true"></i>':''}</button>`;
 $('#lnb').innerHTML='<h2>담당 업무</h2>'+(ADM?'<p class="mut tip">끌어서 순서를 바꿀 수 있습니다.</p>':'')+`<div class="grps">${tops().map(p=>`<div class="grp" data-id="${esc(p.id)}">${row(p)}<div class="kids">${kids(p).map(k=>`<div data-id="${esc(k.id)}">${row(k)}</div>`).join('')}</div></div>`).join('')}</div>`;$('#pick').innerHTML='<option value="">업무 바로 가기</option>'+a.map(t=>`<option value="${esc(t.id)}"${t.id==cur?' selected':''}>${par(t)?'└ ':''}${esc(nm(t))}</option>`).join('');document.querySelectorAll('#gnb button').forEach(b=>b.setAttribute('aria-current',b.dataset.v==(cur?'':h)?'page':'false'))};
function nav(h,k='steps',e=false){$('#q').value='';tab=k||'steps';stepAt=0;edit=e;if(location.hash.slice(1)!=h)location.hash=h;draw();scrollTo(0,0)}
addEventListener('hashchange',()=>{if(document.body.classList.contains('lock'))return;const h=location.hash.slice(1);if(h!=shown){if(S.tasks[h]){tab='steps';edit=false}draw();scrollTo(0,0)}});
let tt;function toast(m,act,fn){const e=$('#toast');e.textContent=m;if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{e.hidden=true;fn()};e.append(b)}e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,7000)}

$('#home').onclick=()=>{if(!document.body.classList.contains('lock'))nav('')};$('#gnb').onclick=e=>{const b=e.target.closest('button');if(b)nav(b.dataset.v)};$('#lnb').onclick=e=>{const b=e.target.closest('button');if(dragged){dragged=false;return}if(b)nav(b.dataset.go)};$('#pick').onchange=e=>nav(e.target.value);$('#q').oninput=()=>{edit=false;draw()};
$('#v').oninput=e=>{const d=e.target.dataset,t=T();if(e.target.id=='f-pid'){t.pid=e.target.value;t.ord=1e6;touch(t);arrange(sibs(t));return draw()}if(d.m){(t.memo||={})[d.m]=e.target.value;ed()}else if(d.g){S.info[d.g]=e.target.value;touch(S.info)}else if(d.k){t[d.k]=e.target.value;ed();if(d.k=='title')lnb()}else if(d.r){t[d.r][d.i][d.f]=e.target.value;ed()}if(edit){focusTab(d);pre()}};
let dragged=false;
if(ADM){const L=$('#lnb');let g=null;
 const end=ok=>{if(!g)return;const {el,box,on}=g;g=null;document.body.classList.remove('drag');if(!on)return;el.classList.remove('lift');
  if(ok)arrange([...box.children].map(x=>S.tasks[x.dataset.id]));dragged=true;setTimeout(()=>dragged=false);const y=scrollY;if(edit)lnb();else draw();scrollTo(0,y)};
 L.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||e.button||(e.pointerType!='mouse'&&!e.target.closest('.grip')))return;const el=b.closest('[data-id]');g={el,box:el.parentElement,y:e.clientY,on:false,id:e.pointerId}});
 addEventListener('pointermove',e=>{if(!g||e.pointerId!=g.id)return;if(!g.on){if(Math.abs(e.clientY-g.y)<6)return;g.on=true;g.el.classList.add('lift');document.body.classList.add('drag')}
  e.preventDefault();const o=[...g.box.children].filter(x=>x!=g.el),n=o.find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2})||null;if(g.el.nextElementSibling!=n)g.box.insertBefore(g.el,n);
  if(e.clientY<50)scrollBy(0,-12);else if(e.clientY>innerHeight-50)scrollBy(0,12)});
 addEventListener('pointerup',()=>end(true));addEventListener('pointercancel',()=>end(false));addEventListener('keydown',e=>{if(e.key=='Escape')end(false)})}
if(ADM){const has=e=>e.dataTransfer?.types.includes('Files'),spot=e=>edit?e.target.closest?.('.st')||e.target.closest?.('#form_'):null;let on=null;const lit=x=>{if(on!=x){on?.classList.remove('over');on=x;x?.classList.add('over')}};
 addEventListener('dragover',e=>{if(!has(e))return;e.preventDefault();const x=spot(e);lit(x);e.dataTransfer.dropEffect=x?'copy':'none'});
 addEventListener('dragleave',e=>{if(!e.relatedTarget)lit(null)});
 addEventListener('drop',e=>{if(!has(e))return;e.preventDefault();const x=spot(e);lit(null);if(!x){if(!edit)toast('업무를 열고 ‘수정’을 누른 뒤 파일을 끌어 놓으세요.');return}const t=T(),i=x.classList.contains('st')?[...x.parentElement.children].indexOf(x):-1;attach([...e.dataTransfer.files],box_(t,i<0?(etab=='base'?'t':'@'+etab):String(i),true),t)})}
const focusTab=d=>{const k=d.r||d.k||d.m;if(TABS.some(x=>x[0]==k))tab=k;if(k=='steps')stepAt=+d.i};
$('#v').addEventListener('focusin',e=>{if(edit&&e.target.matches('#v input,#v textarea,#v select')){focusTab(e.target.dataset);pre()}});
$('#v').onclick=e=>{const b=e.target.closest('button,tr[data-go]');if(!b)return;const d=b.dataset,t=T();
 if(d.go)return nav(d.go,d.tab);
 if(d.t){tab=d.t;if(edit)etab=tab;return edit?pre():draw()}
 if(d.e){etab=d.e;if(etab!='base')tab=etab;pre();const y=$('#etabs').getBoundingClientRect().top;if(y<0)scrollBy(0,y-16);return}
 if(d.ed){edit=true;etab='base';draw();const x=$('#f-'+d.ed);x.scrollIntoView({block:'center'});x.focus({preventScroll:true});return x.setSelectionRange(x.value.length,x.value.length)}
 if(d.dl)return download(d.dl,b);
 if(d.pick){const o=box_(t,d.pick,true),i=document.createElement('input');i.type='file';i.multiple=true;i.onchange=()=>attach(i.files,o,t);return i.click()}
 if(d.fx){const o=holders(t).find(x=>x.files?.some(f=>f.id==d.fx)),i=o.files.findIndex(f=>f.id==d.fx),f=o.files.splice(i,1)[0];gone.add(f.id);ed();paint();pre();return toast(`‘${f.n}’ 첨부를 뺐습니다.`,'되돌리기',()=>{gone.delete(f.id);o.files.splice(i,0,f);touch(t);if(edit){paint();pre()}else draw()})}
 if(b.id=='setpw'){const p=$('#npw').value.trim();if(p.length<8)return toast('비밀번호는 8자 이상으로 정해 주세요.');if(busy)return;const old=pass;b.disabled=true;(async()=>{try{const x=await pull();if(x)merge(await unlock(x,old))}catch(e){toast(why(e));return null}pass=p;return publish()})().then(ok=>{b.disabled=false;return ok}).then(ok=>{if(!ok){pass=old;return}if(get(box,'handover-pass'))put(box,'handover-pass',p);$('#npw')&&($('#npw').value='')});return}
 if(b.id=='lk')return copy(keyUrl(),'링크를 복사했습니다. 후임자에게 보내세요.');
 if(b.id=='out'){for(const s of [localStorage,sessionStorage])for(const k of ['handover-token','handover-pass',KEY])put(s,k,null);pub=JSON.stringify(S);return location.reload()}
 if(b.id=='add'||d.a=='sub'){const id='t'+Date.now().toString(36);S.tasks[id]=blank(id,{steps:[],pid:d.a=='sub'?cur:'',ord:1e6});touch(S.tasks[id]);arrange(sibs(S.tasks[id]));etab='base';nav(id,'steps',true);return $('#f-title').focus()}
 if(d.n){t[d.n].push(d.n=='sched'?{m:t.sched.at(-1)?.m||'1월',t:''}:d.n=='ops'?{y:String((Math.max(...t.ops.map(r=>+r.y||0),0)||2024)+1),t:''}:{d:'',t:''});ed();$('#rows-'+d.n).innerHTML=rows(d.n);pre();return $(`#r-${d.n}-${t[d.n].length-1}`).focus()}
 if(d.x){const r=t[d.x].splice(d.i,1)[0];ed();$('#rows-'+d.x).innerHTML=rows(d.x);pre();if(r.t||r.d)toast('한 줄을 지웠습니다.','되돌리기',()=>{t[d.x].splice(d.i,0,r);touch(t);draw()});return}
 if(d.up){const a=t.steps,i=+d.up;[a[i-1],a[i]]=[a[i],a[i-1]];ed();$('#rows-steps').innerHTML=rows('steps');return pre()}
 if(d.mv){const l=sibs(t),i=l.indexOf(t);l.splice(i,1);l.splice(i+ +d.mv,0,t);arrange(l);return draw()}
 const l=live(),A={edit(){edit=true;etab=tab;draw();scrollTo(0,0)},view(){edit=false;draw();scrollTo(0,0)},all(){nav('')},star(){t.star=!t.star;ed();draw()},
  rm(){const g=[t,...kids(t)];g.forEach(x=>{x.del=true;touch(x)});nav('');toast(`‘${nm(t)}’ 업무를 삭제했습니다.${g.length>1?` 하위 업무 ${g.length-1}개도 함께 삭제했습니다.`:''}`,'되돌리기',()=>{g.forEach(x=>{x.del=false;touch(x)});draw()})}};A[d.a]?.()};

/* 들어가기 */
const open_=()=>{document.body.classList.remove('lock');draw()};
const TOK='https://github.com/settings/personal-access-tokens/new?name=transfer-admin&description=%EC%97%85%EB%AC%B4+%EC%9D%B8%EC%88%98%EC%9D%B8%EA%B3%84+%EA%B4%80%EB%A6%AC%EC%9E%90+%EC%B0%BD&target_name=juphak9-maker&expires_in=90&contents=write';
async function admin(){
 const ts=[localStorage,sessionStorage].find(s=>get(s,'handover-token'));
 const enter=async(tk,pw,keep)=>{token=tk;pass=pw;box=keep?localStorage:sessionStorage;
  await api('/git/blobs',{method:'POST',body:JSON.stringify({content:'ok',encoding:'utf-8'})});
  const x=await pull();if(x)merge(await unlock(x,pw));else if(pw.length<8)throw Error('short');
  pub=x?JSON.stringify(S):null;for(const s of [localStorage,sessionStorage])try{merge(JSON.parse(get(s,KEY)))}catch{}
  put(box,'handover-token',tk);put(box,'handover-pass',pw);open_();status();if(!x)toast('연결했습니다. ‘저장하고 반영’을 누르면 후임자 창에 처음으로 공개됩니다.')};
 const gate=(m='',tk='')=>{$('#v').innerHTML=`<form class="gate" id="gate"><h2>관리자 창 연결</h2><p class="mut">깃허브 연결 키가 있는 사람만 수정할 수 있습니다.</p>
 <label for="tk">깃허브 연결 키</label><input id="tk" type="password" autocomplete="off" placeholder="github_pat_…" value="${esc(tk)}" required>
 <label for="pw">열람 비밀번호</label><input id="pw" type="password" autocomplete="off" required><p class="mut">처음이면 지금 정하세요(8자 이상). 후임자가 이 비밀번호로 내용을 봅니다.</p>
 <label class="ck"><input id="keep" type="checkbox" checked>이 컴퓨터에서 기억하기 (여럿이 쓰는 컴퓨터에서는 끄세요)</label>
 <p class="err" id="err" role="alert">${esc(m)}</p><button class="main">연결하기</button>
 <h3 style="margin-top:26px">연결 키 만드는 법</h3><ol><li><a href="${esc(TOK)}" target="_blank" rel="noopener">깃허브 연결 키 만들기</a>를 엽니다.</li><li>Repository access에서 <b>Only select repositories</b>를 고르고 <b>transfer</b>를 선택합니다.</li><li>Permissions에서 <b>Contents</b>가 <b>Read and write</b>인지 확인합니다.</li><li>맨 아래 <b>Generate token</b>을 누르고, 나온 키를 복사해 위 칸에 붙여 넣습니다.</li></ol></form>`;
  $('#gate').onsubmit=async e=>{e.preventDefault();const b=$('#gate button'),tk=$('#tk').value.trim(),pw=$('#pw').value.trim();b.disabled=true;b.textContent='연결하는 중';try{await enter(tk,pw,$('#keep').checked)}catch(x){$('#err').textContent=x.message=='short'?'열람 비밀번호를 8자 이상으로 정해 주세요.':why(x);b.disabled=false;b.textContent='연결하기'}}};
 if(ts&&get(ts,'handover-pass'))try{return await enter(get(ts,'handover-token'),get(ts,'handover-pass'),ts==localStorage)}catch(e){return gate(why(e),get(ts,'handover-token'))}
 gate()}
async function viewer(){let x;
 try{const r=await fetch(FILE+'?t='+Date.now(),{cache:'no-store'});if(r.status==404)return $('#v').innerHTML='<div class="gate"><h2>아직 공개된 내용이 없습니다</h2><p>전임자가 관리자 창에서 저장하면 여기에 보입니다. 방금 저장했다면 1~2분 뒤에 새로고침하세요.</p></div>';if(!r.ok)throw 0;x=await r.text()}
 catch{return $('#v').innerHTML='<div class="gate"><h2>내용을 불러오지 못했습니다</h2><p>인터넷 연결을 확인하고 새로고침하세요.</p></div>'}
 const go=async pw=>{const o=await unlock(x,pw);S.tasks={};S.info.u=-1;merge(o);pass=pw;$('#mk').hidden=matchMedia('(display-mode:standalone)').matches;open_()};let msg='';
 const m=/^#k=([\w-]+)$/.exec(location.hash);
 if(m){history.replaceState(null,'',location.pathname+location.search);try{const pw=dec.decode(un64(m[1].replace(/-/g,'+').replace(/_/g,'/')));await go(pw);put(localStorage,'handover-view',pw);return}catch{msg='이 링크는 더 이상 쓸 수 없습니다. 전임자에게 새 링크를 받으세요.'}}
 const old=get(localStorage,'handover-view');
 if(old)try{return await go(old)}catch{put(localStorage,'handover-view',null)}
 $('#v').innerHTML='<form class="gate" id="gate"><h2>업무 인수인계</h2><p class="mut">전임자에게 받은 열람 비밀번호를 입력하세요.</p><label for="pw">열람 비밀번호</label><input id="pw" type="password" autocomplete="off" required><label class="ck"><input id="keep" type="checkbox">이 컴퓨터에서 기억하기</label><p class="err" id="err" role="alert">'+msg+'</p><button class="main">들어가기</button></form>';
 $('#gate').onsubmit=async e=>{e.preventDefault();const b=$('#gate button'),p=$('#pw').value.trim(),k=$('#keep').checked;b.disabled=true;try{await go(p);if(k)put(localStorage,'handover-view',p)}catch{$('#err').textContent='비밀번호가 맞지 않습니다.';b.disabled=false}};$('#pw').focus()}
/* 바로가기: 설치(브라우저가 지원할 때) 또는 바탕화면 바로가기 명령 */
if(!ADM){let ask=null,br='edge';const D=$('#sc'),EXE={edge:'"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"',chrome:'"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"'};
 const cmd=()=>{$('#cmd').value=`${EXE[br]} --app=${keyUrl('?w=2')} --start-maximized`;D.querySelectorAll('[data-br]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.br==br))};
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('#inst').hidden=false});addEventListener('appinstalled',()=>{ask=null;$('#inst').hidden=true;D.close();toast('바로가기를 만들었습니다.')});
 $('#mk').onclick=()=>{cmd();D.showModal()};$('#scx').onclick=()=>D.close();
 $('#insb').onclick=async()=>{if(!ask)return;const a=ask;ask=null;$('#inst').hidden=true;await a.prompt()};
 $('#pop').onclick=()=>{const w=open(keyUrl(),'handover',`popup,left=${screen.availLeft||0},top=${screen.availTop||0},width=${screen.availWidth},height=${screen.availHeight}`);if(w)D.close();else toast('새 창이 막혔습니다. 주소창 오른쪽에서 팝업을 허용해 주세요.')};
 D.onclick=e=>{const b=e.target.closest('[data-br]');if(b){br=b.dataset.br;cmd()}};
 $('#cpy').onclick=()=>{$('#cmd').select();navigator.clipboard.writeText($('#cmd').value).then(()=>$('#cpy').textContent='복사됨',()=>$('#cpy').textContent='Ctrl+C로 복사하세요')};
 // 브라우저가 이미 켜져 있으면 --start-maximized가 무시되므로, 바로가기 창은 열리자마자 스스로 화면 크기로 커진다
 if(new URLSearchParams(location.search).get('w')||matchMedia('(display-mode:standalone)').matches){const f=()=>{if(outerWidth<screen.availWidth-20||outerHeight<screen.availHeight-20)try{moveTo(screen.availLeft||0,screen.availTop||0);resizeTo(screen.availWidth,screen.availHeight)}catch{}};for(const n of [0,150,500,1200])setTimeout(f,n)}}
if(ADM){$('#pub').onclick=publish;addEventListener('beforeunload',e=>{if(!document.body.classList.contains('lock')&&(changed()||up.length))e.preventDefault()});admin()}else viewer();
}
