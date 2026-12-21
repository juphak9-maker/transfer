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
const blank=(id,o)=>{const t={id,title:'',star:false,over:'',sched:[],plan:'',issue:'',open:[],ref:'',contact:'',files:[],ops:[{y:'2025~26',t:''}],memo:{},att:{},del:false,pid:'',ord:0,u:0,...o};
 if(!Array.isArray(t.steps))t.steps=(t.how||'').split('\n').map(s=>s.replace(/^\s*(·|\d+\.)\s*/,'').trim()).filter(Boolean).map(s=>{const i=s.indexOf(': ');return i>0?{t:s.slice(0,i),d:s.slice(i+2)}:{t:s.replace(/:$/,''),d:''}});if(!(t.yv>1)){for(const r of t.ops)if(r.y.trim()=='2024~25'||(!t.yv&&r.y.trim()=='2025'))r.y='2025~26';t.yv=2}return t};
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
async function save(){let ok=false;for(const t of Object.values(S.tasks))if(t.pics?.length){const u=allRich(t);t.pics=t.pics.filter(p=>u.includes(p.id)||(gone.add(p.id),false))};say('깃허브에 저장하는 중');
 try{for(let n=0;;n++){const snap=JSON.stringify(S),body=await lock(S,pass);
   try{const r=await api('/contents/'+FILE,{method:'PUT',body:JSON.stringify({message:'인수인계 내용 수정',content:b64(enc.encode(body)),...(sha?{sha}:{})})});sha=r.content.sha;pub=snap;ok=true;break}
   catch(e){if(n||![409,422].includes(e.status))throw e;const t=await pull();if(t)merge(await unlock(t,pass))}}
  toast('저장했습니다. 후임자 창에는 1~2분 뒤에 보입니다.')}catch(e){toast(why(e)+' 수정한 내용은 이 브라우저에 남아 있습니다.')}
 busy=false;$('#pub').disabled=false;status();if(ok)sweep();return ok}

/* 첨부파일: 파일마다 새 열쇠로 암호화해 files/에 올리고, 열쇠와 이름은 암호화된 본문에만 둔다 */
const MAX=25*1048576,up=[],gone=new Set,hex=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join(''),rnd=n=>crypto.getRandomValues(new Uint8Array(n)),FP=id=>'files/'+id+'.bin';
const size=n=>n<1024?n+'B':n<1048576?Math.round(n/1024)+'KB':(n/1048576).toFixed(1)+'MB',aes=(k,u)=>crypto.subtle.importKey('raw',k,'AES-GCM',false,[u]);
const box_=(t,k,mk)=>k=='t'?t:k[0]!='@'?t.steps[k]:mk?((t.att||={})[k.slice(1)]||={files:[]}):t.att?.[k.slice(1)],holders=t=>[t,...t.steps,...Object.values(t.att||{})];
const allFiles=()=>Object.values(S.tasks).filter(t=>!t.del).flatMap(t=>[...holders(t).flatMap(o=>o.files||[]),...(t.pics||[])]);
const CLIP='<svg class="clip" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M10.5 4.5v6a2.5 2.5 0 0 1-5 0v-7a1.7 1.7 0 0 1 3.4 0v6.6a.9.9 0 0 1-1.8 0V4.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const chips=(a,ed,o)=>(a||[]).map(f=>`<div class="fl"><button data-dl="${esc(f.id)}" title="내려받기">${CLIP}<b>${esc(f.n)}</b> <small>${size(f.s)}</small></button>${ed?`<input id="fd-${esc(f.id)}" data-fd="${esc(f.id)}" value="${esc(f.m)}" placeholder="이 파일에 대한 설명" aria-label="${esc(f.n)} 설명"><button class="sq" data-fx="${esc(f.id)}" aria-label="${esc(f.n)} 첨부 빼기">✕</button>`:(f.m||'').trim()?`<p>${link(f.m)}</p>`:''}</div>`).join('')+(ed?up.filter(u=>u.o==o).map(u=>`<div class="fl wait">${esc(u.n)} 올리는 중</div>`).join(''):'');
const paint=()=>{const a=document.activeElement,id=a?.dataset?.fd&&a.id,p=id&&a.selectionStart;document.querySelectorAll('#form_ [data-fl]').forEach(x=>{const t=T(),o=t&&box_(t,x.dataset.fl);if(o)x.innerHTML=chips(o.files,true,o)});if(id){const n=$('#'+id);if(n){n.focus();n.setSelectionRange(p,p)}}};
let picDrop=()=>false;
async function putFile(raw,id,k,message){const iv=rnd(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(k,'encrypt'),raw)),all=new Uint8Array(12+c.length);all.set(iv);all.set(c,12);const body=JSON.stringify({message,content:b64(all)});for(let n=0;;n++)try{await api('/contents/'+FP(id),{method:'PUT',body});break}catch(e){if(n||e.status!=409)throw e}}
function attach(list,o,t){for(const f of list){
  if(f.size>MAX){toast(`‘${f.name}’은(는) ${size(f.size)}라서 올릴 수 없습니다. 파일 하나에 25MB까지 됩니다.`);continue}
  const u={o,n:f.name};up.push(u);seq(async()=>{try{
    let raw;try{raw=await f.arrayBuffer()}catch{throw Error('dir')}
    const id=hex(rnd(16)),k=rnd(32);await putFile(raw,id,k,'첨부파일 추가');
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
const kdw=s=>{const m=pd(s);return kd(s)+(m?` (${'일월화수목금토'[new Date(+m[1],m[2]-1,+m[3]).getDay()]})`:'')};
const opens=()=>live().flatMap(t=>t.open.filter(r=>r.t.trim()).map(r=>({...r,k:t}))).sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1);

const sub=t=>par(t)?'<span class="sub" aria-hidden="true">└</span> ':'',trail=t=>(par(t)?esc(nm(par(t)))+' &gt; ':'')+esc(nm(t));
const sn=t=>(t.star?'<span class="star">★</span> ':'')+esc(nm(t));
const todo=o=>o.map(r=>`<button data-go="${esc(r.k.id)}" data-tab="open"><b class="due">${kdw(r.d)}</b><span>${esc(r.t)}<small>${esc(nm(r.k))}</small></span></button>`).join('')||`<p class="mut">등록된 일이 없습니다.</p>`;
function home(){const l=live(),o=opens(),mo=new Date().getMonth()+1+'월',ms=l.flatMap(t=>t.sched.filter(r=>r.m==mo&&r.t.trim()).map(r=>[t,r.t]));
 return `<div class="head"><div><p class="path">담당 업무</p><h2>담당 업무 목록</h2></div>${canW?'<button id="add">업무 추가</button>':''}</div>
 <div class="cols"><div class="ca"><table class="lst"><thead><tr><th class="h">번호</th><th>업무명</th><th class="h">절차</th><th class="h">일정</th><th>남은 일</th>${ADM?'<th>작성한 설명</th>':''}</tr></thead><tbody>${tops().map((t,n)=>{const ks=kids(t),cells=(x,c,nm)=>`<td class="h">${c}</td><td class="l">${nm}</td><td class="h">${x.steps.length}단계</td><td class="h">${x.sched.length||'-'}</td><td>${x.open.length?`<span class="due">${x.open.length}건</span>`:'-'}</td>${ADM?`<td>${x.steps.filter(q=>q.d.trim()).length} / ${x.steps.length}</td>`:''}`;
  return ks.length?`<tr class="pr" data-tg="${esc(t.id)}">${cells(t,n+1,`<button class="lk tgb" data-tg="${esc(t.id)}" aria-expanded="false" aria-label="${esc(nm(t))} 하위 업무 펼치기"><i class="cv"></i>${sn(t)}<span class="cnt"> ${ks.length}</span></button>`)}</tr>`+ks.map((k,m)=>`<tr class="kr" data-of="${esc(t.id)}" data-go="${esc(k.id)}">${cells(k,`${n+1}-${m+1}`.replace(/.*/,''),`<button class="lk" data-go="${esc(k.id)}">${sn(k)}</button>`)}</tr>`).join(''):`<tr data-go="${esc(t.id)}">${cells(t,n+1,`<button class="lk" data-go="${esc(t.id)}">${sn(t)}</button>`)}</tr>`}).join('')}</tbody></table>
 <p class="mut" style="margin:8px 0 0"><span class="star">★</span> 중요 업무 · 전체 ${tops().length}건</p>
 </div><aside class="cb duo"><section><h3>먼저 챙길 일</h3><div class="pl">${todo(o.slice(0,5))}</div></section><section><h3>${mo} 일정</h3><div class="pl mo">${ms.map(([t,x])=>`<button data-go="${esc(t.id)}" data-tab="sched"><b>${mo}</b><span>${esc(x)}<small>${esc(nm(t))}</small></span></button>`).join('')||'<p class="mut">등록된 일정이 없습니다.</p>'}</div></section></aside></div>`}
const todos=()=>`<div class="head"><div><p class="path">남은 일</p><h2>남은 일 목록</h2></div></div><div class="pl">${todo(opens())}</div>${canW?'<p class="mut" style="margin-top:8px">업무를 열고 ‘수정’에서 남은 일을 적으면 기한이 빠른 순서로 모입니다.</p>':''}`;
function about(){const I=S.info,m=pd(I.date),f=(k,l,ty,ph='')=>`<tr><th><label for="i-${k}">${l}</label></th><td>${canW?ty=='area'?`<textarea id="i-${k}" data-g="${k}">${esc(I[k])}</textarea>`:`<input id="i-${k}" data-g="${k}" type="${ty}" value="${esc(I[k])}" placeholder="${ph}">`:`<div class="txt">${ty=='date'?m?kd(I[k]):'-':link(I[k])||'-'}</div>`}</td></tr>`;
 return `<div class="head"><div><p class="path">인계 정보</p><h2>인계 정보</h2></div></div><table class="kv" id="info">${f('gn','전임자','text')}${f('tel','연락처','text','내선번호 등')}${f('date','업무 변경일','date')}${f('etc','남기는 말','area')}</table>${ADM?`<h3 style="margin-top:34px">관리자 설정</h3><table class="kv"><tr><th><label for="npw">열람 비밀번호 변경</label></th><td><div class="acts"><input id="npw" type="password" autocomplete="new-password" placeholder="새 비밀번호(8자 이상)" style="max-width:280px"><button id="setpw">변경하고 반영</button></div></td></tr><tr><th>후임자 링크</th><td><button id="lk">코드 없이 열리는 링크 복사</button><p class="mut" style="margin-top:6px">이 링크로 열면 코드를 묻지 않습니다. 링크를 가진 사람은 누구나 볼 수 있으니 후임자에게만 보내세요. 비밀번호를 바꾸면 링크도 새로 보내야 합니다.</p></td></tr><tr><th>깃허브 연결</th><td><button id="out">이 컴퓨터에서 연결 해제</button></td></tr></table>`:''}`}

const opn=r=>(/^\d{4}(\s*[~-]\s*\d{2,4})?$/.test(r.y.trim())?r.y.trim()+'년도':r.y.trim())+' 운영 현황';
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
/* 운영 현황 표: {c:[행][열]{t 글,a 정렬}, w 열너비, h 행높이, m 합친 칸{r,c,rs,cs}, hd 제목 줄 수}. 크기 단위는 px(글자 16px 기준) */
const mkT=(r,c)=>({c:Array.from({length:r},()=>Array.from({length:c},()=>({t:''}))),w:Array(c).fill(140),h:Array(r).fill(0),m:[],hd:1});
const rem=n=>(n/16).toFixed(3)+'rem',XR=300,XC=40;
const cov=tb=>{const at={},hid=new Set;for(const m of tb.m){at[m.r+','+m.c]=m;for(let r=m.r;r<m.r+m.rs;r++)for(let c=m.c;c<m.c+m.cs;c++)if(r!=m.r||c!=m.c)hid.add(r+','+c)}return{at,hid}};
const ins=(tb,ax,p)=>{const R=ax=='r',a=ax,b=R?'rs':'cs';if(R){tb.c.splice(p,0,tb.w.map(()=>({t:''})));tb.h.splice(p,0,0);if(p<tb.hd)tb.hd++}else{tb.c.forEach(r=>r.splice(p,0,{t:''}));tb.w.splice(p,0,tb.w[p?p-1:0]||140)}
 for(const m of tb.m)if(m[a]>=p)m[a]++;else if(m[a]+m[b]>p)m[b]++};
const del=(tb,ax,p)=>{const R=ax=='r',a=ax,b=R?'rs':'cs';for(const m of tb.m)if(m[a]>p)m[a]--;else if(m[a]+m[b]>p){if(m[a]==p&&m[b]>1)Object.assign(R?tb.c[p+1][m.c]:tb.c[m.r][p+1],tb.c[m.r][m.c]);m[b]--}
 if(R){tb.c.splice(p,1);tb.h.splice(p,1);if(p<tb.hd)tb.hd--}else{tb.c.forEach(r=>r.splice(p,1));tb.w.splice(p,1)}tb.m=tb.m.filter(m=>m.rs>0&&m.cs>0&&m.rs*m.cs>1)};
const fit=(tb,c)=>{const {at,hid}=cov(tb);let n=0;tb.c.forEach((r,i)=>{const k=i+','+c;if(hid.has(k)||at[k]?.cs>1)return;for(const l of r[c].t.split('\n'))n=Math.max(n,[...l].reduce((s,x)=>s+(x.charCodeAt(0)>255?13.5:7.6),0))});return Math.round(Math.min(440,Math.max(48,n+24)))};
const trimT=tb=>{const last=()=>tb.c.every(r=>!r.at(-1).t.trim());while(tb.w.length>1&&last())del(tb,'c',tb.w.length-1);while(tb.c.length>1&&tb.c.at(-1).every(x=>!x.t.trim())&&!tb.m.some(m=>m.r+m.rs==tb.c.length))del(tb,'r',tb.c.length-1);return tb};
const autoA=tb=>{tb.w.forEach((_,c)=>{if(tb.c.slice(tb.hd).every(r=>r[c].t.length<=10))tb.c.slice(tb.hd).forEach(r=>r[c].a||='center')});return tb};
// 탭으로 나뉜 글 → 표. 첫 줄의 빈 칸은 합친 제목으로 본다
const fromTabs=x=>{const g=x.replace(/\r/g,'').replace(/\n$/,'').split('\n').slice(0,XR).map(l=>l.split('\t').slice(0,XC)),n=Math.max(...g.map(r=>r.length)),tb=mkT(g.length,n);g.forEach((r,i)=>r.forEach((c,k)=>tb.c[i][k].t=c.trim()));trimT(tb);
 const a=tb.c[0],b=tb.c[1];if(tb.c.length>2&&a[0].t&&a.some(x=>!x.t)&&a.every((x,k)=>x.t||b[k].t)){tb.hd=2;for(let k=0;k<a.length;){let e=k+1;while(e<a.length&&!a[e].t)e++;if(e>k+1)tb.m.push({r:0,c:k,rs:1,cs:e-k});else if(!b[k].t)tb.m.push({r:0,c:k,rs:2,cs:1});k=e}}
 tb.w=tb.w.map((_,c)=>fit(tb,c));return autoA(tb)};
// 엑셀·한글에서 복사한 표(HTML) → 합친 칸과 열 너비까지 가져온다
const fromHTML=h=>{const d=new DOMParser().parseFromString(h,'text/html'),t=d.querySelector('table');if(!t)return null;const all=d.body.textContent.replace(/\s/g,'').length-t.textContent.replace(/\s/g,'').length;if(all>0)return null;
 const g=[],m=[],R=[...t.rows].slice(0,XR);R.forEach((tr,r)=>{g[r]||=[];let c=0;for(const x of tr.cells){while(g[r][c])c++;if(c>=XC)break;const rs=Math.min(x.rowSpan||1,R.length-r),cs=Math.min(x.colSpan||1,XC-c);x.querySelectorAll('br').forEach(b=>b.replaceWith('\u0001'));
   const o={t:x.textContent.replace(/\s+/g,' ').replace(/ ?\u0001 ?/g,'\n').trim()};for(let i=0;i<rs;i++)for(let k=0;k<cs;k++)(g[r+i]||=[])[c+k]=i||k?{t:''}:o;if(rs*cs>1)m.push({r,c,rs,cs});c+=cs}});
 const n=Math.max(0,...g.map(r=>r.length));if(!n)return null;const tb=mkT(g.length,n);g.forEach((r,i)=>{for(let k=0;k<n;k++)if(r[k])tb.c[i][k]=r[k]});tb.m=m;if(m.some(x=>x.r==0&&x.rs==1&&x.cs>1)&&g.length>2)tb.hd=2;trimT(tb);
 tb.w=tb.w.map((_,c)=>fit(tb,c));return autoA(tb)};
const fromClip=d=>{const h=d.getData('text/html'),x=d.getData('text/plain');return(h&&/<table/i.test(h)?fromHTML(h):null)||(x.includes('\t')?fromTabs(x):null)};
const CS={'1':'.6875rem','3':'1rem','4':'1.25rem'};
const BG=[['#fff3b0','노랑'],['#ffd9d6','분홍'],['#d6e6ff','하늘'],['#d8f0dc','연두'],['#ffe1c2','주황'],['#e6dcf5','보라'],['#e3e6ea','회색']];
const cst=(x,d)=>{let t='text-align:'+(x.a=='center'||x.a=='left'||x.a=='right'?x.a:d);if(x.v=='top'||x.v=='middle'||x.v=='bottom')t+=';vertical-align:'+x.v;if(x.b)t+=';font-weight:700';if(x.u||x.k)t+=';text-decoration:'+(x.u&&x.k?'underline line-through':x.u?'underline':'line-through');if(PAL.some(q=>q[0]==x.co)&&x.co!='#000000')t+=';color:'+x.co;if(BG.some(q=>q[0]==x.bg))t+=';background-color:'+x.bg;if(CS[x.s])t+=';font-size:'+CS[x.s];if(okFace(x.ff))t+=`;font-family:'${x.ff}'`;return t};
const tbs=(r,u)=>(r.tb||[]).filter(b=>filled(b)&&!!b.up==!!u).map(xlView).join('');
const filled=tb=>tb.c.some(r=>r.some(x=>x.t.trim())),sum=a=>a.reduce((x,y)=>x+y,0);
const spanA=m=>m?(m.rs>1?` rowspan="${m.rs}"`:'')+(m.cs>1?` colspan="${m.cs}"`:''):'';
const xlView=tb=>{const {at,hid}=cov(tb);return `<div class="pst${tb.al=='c'?' al-c':tb.al=='r'?' al-r':''}"><table class="xt" style="width:${rem(sum(tb.w))}"><colgroup>${tb.w.map(w=>`<col style="width:${rem(w)}">`).join('')}</colgroup><tbody>${tb.c.map((r,i)=>`<tr${tb.h[i]?` style="height:${rem(tb.h[i])}"`:''}>${r.map((x,c)=>{const k=i+','+c;if(hid.has(k))return'';const g=i<tb.hd?'th':'td';return `<${g}${spanA(at[k])} style="${cst(x,i<tb.hd?'center':'left')}">${link(x.t)}</${g}>`}).join('')}</tr>`).join('')}</tbody></table></div>`};
const ABC=c=>(c>25?ABC(Math.floor(c/26)-1):'')+String.fromCharCode(65+c%26);
const XB=[['up','위에 행 추가'],['down','아래에 행 추가'],['lt','왼쪽에 열 추가'],['rt','오른쪽에 열 추가'],['rx','행 삭제'],['cx','열 삭제'],['mg','칸 합치기'],['sp','칸 나누기'],['al','왼쪽 정렬'],['ac','가운데 정렬'],['ar','오른쪽 정렬'],['vt','위 정렬'],['vm','세로 가운데'],['vb','아래 정렬'],['hd',''],['un','되돌리기'],['rm','표 삭제']];
const XP=[['mu','▲ 표를 위로'],['md','▼ 표를 아래로'],['tl','표 왼쪽'],['tc','표 가운데'],['tr','표 오른쪽']];
const xfBar=()=>`<div class="xb xf"><span class="xlab">칸 서식</span><button class="mini" data-xf="b"><b>굵게</b></button><button class="mini" data-xf="u"><u>밑줄</u></button><button class="mini" data-xf="k"><s>취소선</s></button><span class="rg">${PAL.map(([c,n])=>`<button class="sw" data-xf="co" data-v="${c=='#000000'?'':c}" title="${n}" aria-label="글자색 ${n}"><i class="${c=='#000000'?'k':''}" style="background:${c}"></i></button>`).join('')}</span><span class="xlab">칸 색</span><span class="rg">${BG.map(([c,n])=>`<button class="sw" data-xf="bg" data-v="${c}" title="${n}" aria-label="칸 배경 ${n}"><i style="background:${c}"></i></button>`).join('')}<button class="mini" data-xf="bg" data-v="">색 없음</button></span><span class="rg">${[['1','작게'],['','보통'],['3','크게'],['4','아주 크게']].map(([v,n])=>`<button class="mini" data-xf="s" data-v="${v}">${n}</button>`).join('')}</span><select data-xf="ff" aria-label="칸 글꼴">${fontOpts()}</select><button class="mini" data-xf="clr">서식 지우기</button></div>`;
const xlEdit=(tb,i,j)=>{const {at,hid}=cov(tb);return `<div class="xl" data-oi="${i}" data-tj="${j}"><div class="xb">${XB.map(([k,n])=>`<button class="mini" data-xc="${k}">${k=='hd'?`제목 줄: ${tb.hd}줄`:n}</button>`).join('')}</div>${xfBar()}<div class="xb xp"><span class="xlab">표 위치</span>${XP.map(([k,n])=>`<button class="mini" data-xc="${k}"${k[0]=='t'?` aria-pressed="${(tb.al||'l')==({tl:'l',tc:'c',tr:'r'})[k]}"`:''}>${n}</button>`).join('')}</div>
 <div class="xs"><table class="xg" style="width:${rem(sum(tb.w)+34)}"><colgroup><col style="width:${rem(34)}">${tb.w.map(w=>`<col style="width:${rem(w)}">`).join('')}</colgroup><tr><th></th>${tb.w.map((_,c)=>`<th data-cs="${c}">${ABC(c)}<i class="cr" data-cr="${c}"></i></th>`).join('')}</tr>${tb.c.map((r,y)=>`<tr${tb.h[y]?` style="height:${rem(tb.h[y])}"`:''}><th data-rs="${y}">${y+1}<i class="rr" data-rr="${y}"></i></th>${r.map((x,c)=>{const k=y+','+c;return hid.has(k)?'':`<td data-q="${k}"${spanA(at[k])} contenteditable="plaintext-only" role="textbox" aria-label="${ABC(c)}${y+1}" class="${y<tb.hd?'hd':''}" style="${cst(x,y<tb.hd?'center':'left')}">${esc(x.t)}</td>`}).join('')}</tr>`).join('')}</table></div></div>`};
const xlUp=(r,i)=>{const a=(r.tb||[]).map((tb,j)=>tb.up?xlEdit(tb,i,j):'').join('');return a?`<div class="xls">${a}</div>`:''};
const xlAll=(r,i)=>`<div class="xls">${(r.tb||[]).map((tb,j)=>tb.up?'':xlEdit(tb,i,j)).join('')}<div class="acts"><button data-xc="new" data-oi="${i}">표 추가</button>${r.t.includes('\t')?`<button class="main" data-xc="cv" data-oi="${i}">위에 붙여 넣은 표를 편집하기</button>`:''}</div></div>`;
// 업무를 열면 설명부터 보이고, 설명이 비어 있으면 처리 절차부터 보인다
const first=id=>'over';
const TABS=[['over','업무 설명',()=>0],['steps','처리 절차',t=>t.steps.length],['ops',t=>t.ops.length==1?opn(t.ops[0]):'운영 현황',()=>0],['sched','일정',t=>t.sched.length],['open','남은 일',t=>t.open.length],['issue','주의할 점',()=>0],['form','필수 양식',()=>0]];
const allRich=t=>[t.rich,t.issueR,...Object.values(t.memoR||{}),...(t.steps||[]).map(x=>x.rich),...(t.ops||[]).map(x=>x.rich),...(t.sched||[]).map(x=>x.rich),...(t.open||[]).map(x=>x.rich)].map(x=>x||'').join('');
const rv=r=>r.rich?`<div class="rt">${clean(r.rich,1)}</div>`:link(r.t);
const hasTab=(t,k)=>{if((t.memo?.[k]||'').trim()||t.att?.[k]?.files?.length)return true;
 if(k=='over')return !!(t.over.trim()||t.rich);if(k=='steps')return t.steps.length>0;if(k=='ops')return t.ops.some(r=>r.t.trim()||(r.rich&&plain(r.rich))||r.tb?.some(filled));
 if(k=='sched')return t.sched.some(r=>r.t.trim());if(k=='open')return t.open.some(r=>r.t.trim());return !!(t[k]||'').trim()};
const vtabs=(t,pv)=>!ADM||pv?TABS.filter(x=>hasTab(t,x[0])):TABS;
const none=()=>`<p class="mut">등록된 내용이 없습니다.${canW?' ‘수정’을 눌러 적어 주세요.':''}</p>`;
const two=(h,r)=>r.length?`<table class="kv two${h=='기한'?' dt':''}"><thead><tr><th>${h}</th><th>내용</th></tr></thead><tbody>${r.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`:none();
const memo=t=>(t.memo?.[tab]||'').trim();
/* 업무 설명 서식: 허용한 태그와 값만 남긴 HTML을 t.rich에, 검색용 글자만 t.over에 둔다 */
const PAL=[['#000000','기본'],['#c9302c','빨강'],['#1b5dab','파랑'],['#1e7d3c','초록'],['#b45309','주황'],['#6b7280','회색']],FS=[['2','작게'],['3','보통'],['5','크게'],['6','아주 크게']],PW=['25','50','75','100'],pic=new Map;
const FACES=[['Malgun Gothic','맑은 고딕'],['Batang','바탕'],['Dotum','돋움'],['Gulim','굴림'],['Gungsuh','궁서'],['NanumGothic','나눔고딕'],['NanumMyeongjo','나눔명조'],['Arial','Arial'],['Times New Roman','Times New Roman'],['Courier New','Courier New']],okFace=f=>/^[A-Za-z0-9가-힣 ._-]{1,40}$/.test(f||'');let extra=[];
const fontOpts=()=>{const o=([v,n])=>`<option value="${esc(v)}" style="font-family:'${esc(v)}'">${esc(n)}</option>`;return`<option value="">글꼴</option>`+FACES.map(o).join('')+(extra.length?`<optgroup label="이 컴퓨터의 다른 글꼴">${extra.map(f=>o([f,f])).join('')}</optgroup>`:window.queryLocalFonts?`<option value="@more">이 컴퓨터 글꼴 모두 보기…</option>`:'')};
const loadFonts=async()=>{try{const l=await queryLocalFonts();extra=[...new Set(l.map(f=>f.family))].filter(okFace).sort((a,b)=>a.localeCompare(b,'ko'));if(!extra.length)throw 0}catch{toast('이 컴퓨터의 글꼴 목록을 가져오지 못했습니다. 허용 창이 뜨면 ‘허용’을 눌러 주세요.');return false}
 document.querySelectorAll('select[data-rt=fontName],select[data-xf=ff]').forEach(x=>x.innerHTML=fontOpts());toast(`글꼴 ${extra.length}개를 불러왔습니다. 후임자 컴퓨터에 없는 글꼴은 기본 글꼴로 보일 수 있습니다.`);return true};
const hexOf=c=>{c=(c||'').trim().toLowerCase();const m=/^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(c);return m?'#'+m.slice(1,4).map(x=>(+x).toString(16).padStart(2,'0')).join(''):c};
const clean=(h,view)=>{const w=n=>{if(n.nodeType==3)return view?link(n.data):esc(n.data);if(n.nodeType!=1)return'';const g=n.tagName,k=()=>[...n.childNodes].map(w).join('');
  if(/^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG|MATH)$/i.test(g))return'';if(g=='BR')return'<br>';
  if(g=='IMG'){const id=n.dataset.img||'';return/^[0-9a-f]{32}$/.test(id)?`<img data-img="${id}" data-w="${PW.includes(n.dataset.w)?n.dataset.w:'50'}" alt="업무 설명 사진"${pic.get(id)?.url?` src="${pic.get(id).url}"`:''}>`:''}
  if(/^H[1-6]$/.test(g))return`<h4>${k()||'<br>'}</h4>`;if(g=='DIV'||g=='P'){const ii=+n.dataset.i,hh=+n.dataset.h;return`<div${ii>=1&&ii<=5?` data-i="${ii}"`:''}${hh>=.4&&hh<=10?` data-h="${Math.round(hh*10)/10}"`:''}>${k()||'<br>'}</div>`}if(g=='A'){const u=(n.getAttribute('href')||'').trim();if(/^https:\/\/[^\s"'<>]{1,500}$/.test(u))return`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n.textContent)}</a>`;return esc(n.textContent)}if(g=='B'||g=='STRONG')return`<b>${k()}</b>`;if(g=='U')return`<u>${k()}</u>`;if(g=='S'||g=='STRIKE'||g=='DEL')return`<s>${k()}</s>`;
  if(g=='UL'||g=='OL')return`<ul>${k()}</ul>`;if(g=='LI')return`<li>${k()||'<br>'}</li>`;
  if(g=='TABLE'){const sp=(c,a)=>{const v=parseInt(c.getAttribute(a),10);return v>1&&v<=20?` ${a}="${v}"`:''},rows=[...n.querySelectorAll('tr')].filter(r=>r.closest('table')==n).map((r,ri)=>[...r.children].filter(c=>/^(TD|TH)$/.test(c.tagName)).map(c=>{const t=c.tagName.toLowerCase(),cw=ri==0&&+c.dataset.cw>=4&&+c.dataset.cw<=96?` data-cw="${Math.round(c.dataset.cw*10)/10}"`:'';const al=['l','c','r'].includes(c.dataset.a)?` data-a="${c.dataset.a}"`:'',fl=FL.includes(c.dataset.f)?` data-f="${c.dataset.f}"`:'',va=['t','m','b'].includes(c.dataset.v)?` data-v="${c.dataset.v}"`:'';return`<${t}${sp(c,'colspan')}${sp(c,'rowspan')}${cw}${al}${va}${fl}>${[...c.childNodes].map(w).join('')||'<br>'}</${t}>`}).join('')).filter(Boolean);return rows.length?`<table class="rtt"><tbody>${rows.map(r=>`<tr>${r}</tr>`).join('')}</tbody></table>`:''}
  let x=k();if(g=='FONT'||g=='SPAN'){const c=hexOf(n.getAttribute('color')||n.style.color),s=n.getAttribute('size'),a=(PAL.some(p=>p[0]==c)?` color="${c}"`:'')+(FS.some(f=>f[0]==s)?` size="${s}"`:'')+(okFace(n.getAttribute('face'))?` face="${esc(n.getAttribute('face'))}"`:'');if(a)x=`<font${a}>${x}</font>`;if(+n.style.fontWeight>=600||n.style.fontWeight=='bold')x=`<b>${x}</b>`}return x};
 return[...new DOMParser().parseFromString(h,'text/html').body.childNodes].map(w).join('')};
const plain=h=>{const d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));d.querySelectorAll('div,h4,tr').forEach(b=>b.prepend('\n'));d.querySelectorAll('li').forEach(b=>b.prepend('\n- '));d.querySelectorAll('td,th').forEach(b=>b.append(' '));return d.body.textContent.replace(/\n{3,}/g,'\n\n').trim()||(d.querySelector('img')?'(사진)':'')};
const applyH=()=>document.querySelectorAll('.rt div[data-h]').forEach(d=>{const h=+d.dataset.h,i=+d.dataset.i||0;d.style.paddingLeft=`${Math.round((i*1.6+h)*100)/100}em`;d.style.textIndent=`-${h}em`});
const applyCw=()=>document.querySelectorAll('.rt table').forEach(t=>{const cs=t.rows[0]?.cells;if(!cs||![...cs].some(c=>c.dataset.cw))return;[...cs].forEach(c=>{if(c.dataset.cw)c.style.width=c.dataset.cw+'%'});const b=t.tBodies[0];if(b)b.style.tableLayout='fixed'});
let cwq=0;new MutationObserver(()=>{cancelAnimationFrame(cwq);cwq=requestAnimationFrame(()=>{applyCw();applyH()})}).observe(document.body,{childList:true,subtree:true});applyCw();applyH();
const FL=['#fff2cc','#dbeafe','#dcfce7','#fde2e2','#e5e7eb'];
const toRich=x=>x?x.split('\n').map(l=>`<div>${esc(l)||'<br>'}</div>`).join(''):'';
const rtBox=(k,h,ph,lb,sm)=>`<div class="rtw${sm?' sm':''}${k[0]=='r'?' cp':''}"><div class="rb" role="toolbar" aria-label="글자 꾸미기"><button class="mini" data-rt="head" title="줄을 파란 제목으로 바꿉니다">제목</button><select data-rt="fontName" aria-label="글꼴">${fontOpts()}</select><button class="mini" data-rt="bold"><b>굵게</b></button><button class="mini" data-rt="underline"><u>밑줄</u></button><button class="mini" data-rt="strikeThrough"><s>취소선</s></button><button class="mini" data-rt="link" title="고른 글자에 링크를 겁니다">링크</button><button class="mini" data-rt="hang" title="‘- ’나 ‘1. ’ 뒤 글자에 둘째 줄부터 맞춥니다(내어쓰기)">줄 맞춤</button><button class="mini" data-rt="insertUnorderedList" title="줄 앞에 동그라미 글머리 기호를 붙입니다">● 글머리</button><span class="rg">${PAL.map(([c,n])=>`<button class="sw" data-rt="foreColor" data-v="${c}" title="${n}" aria-label="글자색 ${n}"><i class="${c=='#000000'?'k':''}" style="background:${c}"></i></button>`).join('')}</span><span class="rg">${FS.map(([s,n])=>`<button class="mini" data-rt="fontSize" data-v="${s}">${n}</button>`).join('')}</span><button class="mini" data-rt="removeFormat">서식 지우기</button><button class="mini" data-rt="pic">사진 넣기</button><button class="mini" data-rt="tbl" title="커서 자리에 표를 넣습니다">표 넣기</button></div>
 <div class="rb tbb" hidden><span>표</span><button class="mini" data-rt="tr+">아래에 줄 추가</button><button class="mini" data-rt="tc+">오른쪽에 칸 추가</button><button class="mini" data-rt="tr-">줄 지우기</button><button class="mini" data-rt="tc-">칸 줄 지우기</button><button class="mini" data-rt="al-l">왼쪽 정렬</button><button class="mini" data-rt="al-c">가운데 정렬</button><button class="mini" data-rt="al-r">오른쪽 정렬</button><button class="mini" data-rt="va-t">위 정렬</button><button class="mini" data-rt="va-m">세로 가운데</button><button class="mini" data-rt="va-b">아래 정렬</button><button class="mini" data-rt="mg">칸 합치기</button><button class="mini" data-rt="sp">칸 나누기</button><span class="rg">${[['#fff2cc','노랑'],['#dbeafe','하늘'],['#dcfce7','초록'],['#fde2e2','분홍'],['#e5e7eb','회색'],['','없음']].map(([c,n])=>`<button class="sw" data-rt="fl" data-v="${c}" title="칸 배경 ${n}" aria-label="칸 배경 ${n}"><i class="${c?'':'k0'}" style="background:${c||'transparent'};border:1px solid var(--line)"></i></button>`).join('')}</span><button class="mini" data-rt="th">첫 줄 제목 켜고 끄기</button><button class="mini" data-rt="tmu">▲ 표 위로</button><button class="mini" data-rt="tmd">▼ 표 아래로</button><button class="mini" data-rt="tdel">표 지우기</button></div>
 <div class="rb pb" hidden><span>고른 사진</span>${[['25','작게'],['50','중간'],['75','크게'],['100','꽉 차게']].map(([w,n])=>`<button class="mini" data-rt="w" data-v="${w}">${n}</button>`).join('')}<button class="mini" data-rt="del">사진 빼기</button></div>
 <div class="rte rt" id="f-${k.replace(/:/g,'-')}" data-rk="${k}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${lb}" data-ph="${ph}">${h}</div></div>`;
const rtEdit=()=>{const t=T();return`<div class="sec wide"><div><span class="t">업무 설명</span><p class="mut">글자를 끌어서 고른 뒤 버튼을 누르세요. 줄에 커서를 두고 ‘제목’을 누르면 파란 제목 줄이 됩니다. 화면을 캡처해서 Ctrl + V로 붙여 넣어도 됩니다.</p></div><div>${rtBox('over',t.rich?clean(t.rich):toRich(t.over),'이 업무는 무엇인가요?&#10;왜 하는 업무인가요? (관련 법령이나 지침)&#10;누구를 대상으로 하나요?&#10;담당자는 어떤 일을 하나요?','업무 설명')}</div></div>`};
function pane(t){const m=memo(t),b=body(t),f=t.att?.[tab]?.files,w=f?.length?`<div class="tabf"><h3 class="ah2">${CLIP}첨부파일</h3><div class="fls">${chips(f)}</div></div>`:'';return (m?`<div class="memo"><b>메모</b><div class="txt">${t.memoR?.[tab]?`<div class="rt">${clean(t.memoR[tab],1)}</div>`:link(m)}</div></div>`:'')+((m||w)&&b==none()?'':b)+w}
function body(t){
 if(tab=='over'&&t.rich)return `<div class="rt">${clean(t.rich,1)}</div>`;
 if(tab=='steps')return t.steps.length?`<div class="stp">${t.steps.map((s,i)=>`<details name="st"${i==stepAt?' open':''}><summary><u>${i+1}</u><span>${esc(s.t||'이름 없는 단계')}</span></summary><div class="txt">${s.rich?`<div class="rt">${clean(s.rich,1)}</div>`:s.d.trim()?link(s.d):`<span class="mut">${canW?'아직 설명이 없습니다. ‘수정’을 눌러 적어 주세요.':'설명이 없습니다.'}</span>`}${s.files?.length?`<div class="af"><b class="ah">${CLIP}첨부파일 ${s.files.length}개</b><div class="fls">${chips(s.files)}</div></div>`:''}</div></details>`).join('')}</div>`:none();
 if(tab=='ops'){const a=t.ops.filter(r=>r.t.trim()||r.tb?.some(filled));return a.length?a.map(r=>`<section class="opv"><h3>${esc(opn(r))}</h3>${tbs(r,1)}${r.rich?`<div class="rt">${clean(r.rich,1)}</div>`:sheet(r.t)}${tbs(r,0)}</section>`).join(''):none()}
 if(tab=='sched')return two('시기',t.sched.filter(r=>r.t.trim()).sort((a,b)=>MON.indexOf(a.m)-MON.indexOf(b.m)).map(r=>[esc(r.m),rv(r)]));
 if(tab=='open')return two('기한',t.open.filter(r=>r.t.trim()).map(r=>[`<span class="due">${kdw(r.d)}</span>`,rv(r)]));
 if(tab=='form')return none();
 return t[tab].trim()?(t.issueR&&tab=='issue'?`<div class="rt">${clean(t.issueR,1)}</div>`:`<p class="txt">${link(t[tab])}</p>`):none()}
// 폴더 위치: 한 줄에 하나. "지침: \\서버\공유\인사" 처럼 앞에 이름을 붙일 수 있다
const FI='<svg viewBox="0 0 20 16" width="18" height="15" aria-hidden="true"><path d="M1 2.5A1.5 1.5 0 0 1 2.5 1H7l2 2.2h8.5A1.5 1.5 0 0 1 19 4.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 1 13.500z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const paths=x=>x.replace(/\r/g,'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{if(/^https:\/\//.test(l))return`<p class="txt">${link(l)}</p>`;
 const m=/^(.{2,20}?)\s*[:：]\s+(.+)$/.exec(l),name=m&&m[1]!='폴더'?m[1]:'';let p=(m?m[2]:l).trim().replace(/^["“](.*)["”]$/,'$1').replace(/^file:\/+/i,'');
 const real=/^([A-Za-z]:[\\/]|\\\\)/.test(p);if(/^[A-Za-z]:\//.test(p))p=p.replace(/\//g,'\\');const a=real?(p.startsWith('\\\\')?p.slice(2):p).split('\\').filter(Boolean):p.split(/\s*[>›]\s*/).filter(Boolean);
 return `<div class="pth">${name?`<b class="pn">${esc(name)}</b>`:''}<div class="pf" title="${esc(p)}">${FI}<span>${a.map((y,i)=>`<span class="${i==a.length-1?'pe':''}">${esc(y)}</span>`).join('<i>›</i>')}</span></div>${real?`<button class="mini" data-cp="${esc(p)}" title="폴더 경로 복사">복사</button>`:''}</div>`}).join('');
function task(pv){const t=T(),vt=vtabs(t,pv);if(vt.length&&!vt.some(x=>x[0]==tab))tab=vt[0][0];const kv=(h,x,k,f=link)=>`<tr><th>${h}</th><td>${ADM&&!pv?`<button class="mini ed" data-ed="${k}" aria-label="${h} 수정">수정</button>`:''}<div${f==link?' class="txt"':''}>${x.trim()?f(x):'<span class="mut">-</span>'}</div></td></tr>`;
 return `<div class="head"><div><p class="path">담당 업무 &gt; ${trail(t)}</p><h2>${sn(t)}</h2></div>${pv?'':'<button data-a="all">목록</button>'}${canW&&!pv?'<button data-a="edit" class="main">수정</button>':''}</div>
 <div class="cols task"><aside class="cb"><table class="kv side">${kv('폴더 위치',t.ref,'ref',paths)}${kv('경기도교육청 담당부서',t.contact,'contact')}</table>${t.files?.length?`<h3 class="ah2" style="margin-top:24px">${CLIP}첨부파일</h3><div class="fls">${chips(t.files)}</div>`:''}${kids(t).length?`<h3 style="margin-top:24px">하위 업무</h3><div class="pl">${kids(t).map((k,i)=>`<button data-go="${esc(k.id)}"><b>${i+1}</b><span>${sn(k)}${k.over.trim()?`<small>${esc(k.over.trim().split('\n')[0])}</small>`:''}</span></button>`).join('')}</div>`:''}</aside>
 <div class="ca">${vt.length?`<div class="tabs" role="tablist">${vt.map(([k,n,c])=>`<button role="tab" data-t="${k}" aria-selected="${k==tab}">${typeof n=='function'?esc(n(t)):n}${c(t)?` (${c(t)})`:''}</button>`).join('')}</div>`:''}<div role="tabpanel">${vt.length?pane(t):none()}</div></div></div>`}
// 수정 화면 탭: 기본 정보 + 보는 화면과 같은 순서
let etab='base';const ETABS=()=>[['base','기본 정보'],...TABS.map(([k,n,c])=>[k,(typeof n=='function'?n(T()):n)+(c(T())?` (${c(T())})`:'')])];
const etabs=()=>{const b=$('#etabs');if(!b)return;const L=ETABS(),i=L.findIndex(x=>x[0]==etab),f=b.contains(document.activeElement),g=$('#efoot').contains(document.activeElement);
 b.innerHTML=L.map(([k,n])=>`<button role="tab" data-e="${k}" aria-selected="${k==etab}">${esc(n)}</button>`).join('');
 $('#efoot').innerHTML=(i?`<button data-e="${L[i-1][0]}">이전: ${esc(L[i-1][1])}</button>`:'<span></span>')+(i<L.length-1?`<button class="main" data-e="${L[i+1][0]}">다음: ${esc(L[i+1][1])}</button>`:'<button class="main" data-a="view">수정 마치기</button>');
 document.querySelectorAll('#form_ [data-p]').forEach(x=>x.hidden=x.dataset.p!=etab);if(f||g)b.children[i].focus({preventScroll:true})};
const pre=()=>{etabs();const p=$('#prev');if(p)p.innerHTML='<p>후임자에게 보이는 화면</p>'+task(true)};

const MON=['매월','분기별','수시',...Array.from({length:12},(_,i)=>i+1+'월')];
const area=(k,t,d,ph)=>`<div class="sec"><div><span class="t">${t}</span><p class="mut">${d}</p></div><div>${rtBox(k,T()[k+'R']?clean(T()[k+'R']):toRich(T()[k]),ph,t,1)}</div></div>`;
const rows=k=>T()[k].map((r,i)=>k=='ops'?`<div class="opr"><label><input data-r="ops" data-i="${i}" data-f="y" value="${esc(r.y)}" aria-label="연도"> 년도</label><button class="sq" data-x="ops" data-i="${i}" aria-label="${esc(r.y)}년도 삭제">✕</button>${xlUp(r,i)}${rtBox('o'+i,r.rich?clean(r.rich):toRich(r.t),'예: 운영 횟수, 참여 인원, 집행 예산, 추진 결과',`${esc(opn(r))} 설명`,1)}${xlAll(r,i)}</div>`:k=='steps'?`<div class="st"><b>${i+1}</b><input id="r-steps-${i}" data-r="steps" data-i="${i}" data-f="t" value="${esc(r.t)}" placeholder="단계 이름" aria-label="${i+1}단계 이름"><button class="sq" data-up="${i}" aria-label="위로" ${i?'':'disabled'}>↑</button><button class="sq" data-x="steps" data-i="${i}" aria-label="단계 삭제">✕</button>${rtBox('s'+i,r.rich?clean(r.rich):toRich(r.d),'언제, 어디서, 어떻게 하는지 적어 주세요',`${i+1}단계 설명`,1)}<div class="fbar"><div class="fls" data-fl="${i}">${chips(r.files,true,r)}</div><button class="mini" data-pick="${i}">이 단계에 파일 추가</button></div></div>`
 :`<div class="row${k=='sched'?' ms':''}">${k=='sched'?`<select data-r="sched" data-i="${i}" data-f="m" aria-label="시기">${MON.map(m=>`<option${m==r.m?' selected':''}>${m}</option>`).join('')}</select>`:`<input type="date" data-r="open" data-i="${i}" data-f="d" value="${esc(r.d)}" aria-label="기한">`}${rtBox('r:'+k+':'+i,r.rich?clean(r.rich):toRich(r.t),k=='sched'?'할 일':'남은 일과 다음 단계','내용',1)}<button class="sq" data-x="${k}" data-i="${i}" aria-label="줄 삭제">✕</button></div>`).join('');
const block=(k,t,d,b)=>`<div class="sec"><div><span class="t">${t}</span><p class="mut">${d}</p></div><div><div id="rows-${k}">${rows(k)}</div><button data-n="${k}">${b}</button></div></div>`;
const files=k=>{const o=box_(T(),k);return `<div class="sec"><div><span class="t">첨부파일</span><p class="mut">파일 하나에 25MB까지 됩니다.</p></div><div><div class="fls" data-fl="${k}">${o?chips(o.files,true,o):''}</div><button class="dropz" data-pick="${k}"><b>파일을 여기로 끌어 놓거나 눌러서 고르세요</b><small>${k=='@steps'?'단계 위에 놓으면 그 단계에 붙습니다. ':''}개인정보가 든 파일은 올리지 마세요.</small></button></div></div>`};
const note=k=>`<div class="sec"><div><span class="t">메모</span><p class="mut">적으면 이 탭의 맨 위에 보입니다.</p></div><div>${rtBox('m:'+k,T().memoR?.[k]?clean(T().memoR[k]):toRich(T().memo?.[k]||''),'후임자에게 따로 알려 줄 내용','메모',1)}</div></div>`;
function form(){const t=T(),l=sibs(t),i=l.indexOf(t),k=kids(t).length;
 return `<div class="split"><div id="form_"><div class="head"><div><p class="path">담당 업무 &gt; ${trail(t)} &gt; 수정</p><h2>업무 내용 수정</h2></div><button class="main" data-a="view">수정 마치기</button></div>
 <div class="acts" style="margin-bottom:12px"><button data-a="star" aria-pressed="${t.star}">${t.star?'★ 중요':'☆ 중요 표시'}</button><button data-mv="-1" ${i?'':'disabled'}>위로 옮기기</button><button data-mv="1" ${i<l.length-1?'':'disabled'}>아래로 옮기기</button>${par(t)?'':'<button data-a="sub">하위 업무 추가</button>'}<button data-a="rm">업무 삭제</button></div>
 <div class="tabs" id="etabs" role="tablist" aria-label="수정할 항목"></div>
 <div class="frm" data-p="base"><div class="sec"><div><label class="t" for="f-title">업무명</label></div><div><input id="f-title" data-k="title" value="${esc(t.title)}" placeholder="업무명"></div></div>
 <div class="sec"><div><label class="t" for="f-pid">상위 업무</label><p class="mut">고르면 그 업무 아래로 들어갑니다.</p></div><div><select id="f-pid" ${k?'disabled':''}><option value="">없음 (맨 위 단계)</option>${tops().filter(x=>x!=t).map(x=>`<option value="${esc(x.id)}"${par(t)==x?' selected':''}>${esc(nm(x))}</option>`).join('')}</select>${k?'<p class="mut">하위 업무가 있는 업무는 다른 업무 아래로 넣을 수 없습니다.</p>':''}</div></div>`
 +area('ref','폴더 위치','파일 탐색기에서 폴더를 <b>Shift + 오른쪽 클릭 → 경로로 복사</b>한 뒤 여기에 붙여 넣으세요. 폴더가 여러 개면 한 줄에 하나씩 적습니다.','D:\\인사\\호봉&#10;지침: \\\\서버이름\\공유폴더\\인사\\지침')
 +area('contact','경기도교육청 담당부서','부서 이름과 담당자, 전화번호를 적습니다.','예: ○○과 ○○담당, 031-000-0000')
 +files('t')
 +'</div><div class="frm" data-p="over">'
 +rtEdit()+files('@over')
 +'</div><div class="frm" data-p="steps">'
 +block('steps','처리 절차','처음에 들어 있는 단계 이름은 초안이니 실제 업무에 맞게 고치세요.','단계 추가')+note('steps')+files('@steps')
 +'</div><div class="frm" data-p="ops">'
 +block('ops','운영 현황','그해에 실제로 어떻게 운영했는지 적습니다. 표는 ‘표 추가’로 만들거나 엑셀에서 복사해 글 칸에 붙여 넣으세요.','다른 연도 추가')+note('ops')+files('@ops')
 +'</div><div class="frm" data-p="sched">'
 +block('sched','일정','연간 일정 화면에도 함께 모입니다.','일정 추가')+note('sched')+files('@sched')
 +'</div><div class="frm" data-p="open">'
 +block('open','남은 일','업무가 바뀌는 날까지 끝나지 않는 일입니다.','남은 일 추가')+note('open')+files('@open')
 +'</div><div class="frm" data-p="issue">'
 +area('issue','주의할 점','실수하기 쉬운 부분이나 자주 받는 질문을 적습니다.','예: 마감 직전에 문의가 몰리므로 …')+files('@issue')
 +'</div><div class="frm" data-p="form">'+note('form')+files('@form')
 +'</div><div class="foot" id="efoot"></div></div><aside class="prev" id="prev"></aside></div>'}
function year(){const now=new Date().getMonth()+1+'월',l=live();return `<div class="head"><div><p class="path">연간 일정</p><h2>연간 업무 일정</h2></div></div>${ADM?'<p class="mut">월 옆의 ＋ 버튼으로 바로 일정을 넣을 수 있습니다. 일정을 끌어서 같은 달 안의 순서를 바꿀 수 있습니다. 휴대폰에서는 일정 왼쪽의 점 표시를 끌어 주세요.</p>':''}<table class="mon">${[...MON.slice(3),...MON.slice(0,3)].map(m=>`<tr class="${m==now?'now':''}"><th>${m}${ADM?`<button class="ya" data-ya="${m}" aria-label="${m} 일정 추가" title="${m} 일정 추가">＋</button>`:''}</th><td><ul>${l.flatMap(t=>t.sched.map((r,i)=>({t,r,i}))).filter(x=>x.r.m==m&&x.r.t.trim()).map((x,n)=>({...x,n})).sort((a,b)=>(a.r.o??1e9)-(b.r.o??1e9)||a.n-b.n).map(({t,r,i})=>`<li${ADM?` class="y" data-t="${esc(t.id)}" data-i="${i}"`:''}>${ADM?'<span class="grip" aria-hidden="true"></span>':''}<button class="lk" data-go="${esc(t.id)}" data-tab="sched" title="${esc(r.t)} (${esc(nm(t))})"><span>${esc(r.t)}</span> <small>${esc(nm(t))}</small></button></li>`).join('')||'<li class="mut">-</li>'}</ul></td></tr>`).join('')}</table>`}
function found(q){const r=[],has=s=>s.toLowerCase().includes(q.toLowerCase());
 for(const t of live()){const p=(k,w,s)=>has(s)&&r.push([t,k,w,s]);p(t.over.trim()?'over':'steps','업무',t.title+' '+t.over);t.steps.forEach(s=>p('steps','절차',s.t+(s.d?': '+s.d:'')));t.sched.forEach(s=>p('sched','일정',s.m+' '+s.t));t.open.forEach(s=>p('open','남은 일',s.t));t.ops.forEach(r=>{if(r.t.trim())p('ops','운영 현황',opn(r)+' '+r.t.replace(/\t/g,' '));(r.tb||[]).forEach(b=>b.c.forEach(x=>p('ops','표',x.map(y=>y.t).filter(Boolean).join(' '))))});Object.entries(t.att||{}).forEach(([k,o])=>o.files.forEach(f=>p(k,'첨부',f.n+' '+(f.m||''))));Object.entries(t.memo||{}).forEach(([k,x])=>p(k,'메모',x));p('issue','주의할 점',t.issue);[...(t.files||[]),...t.steps.flatMap(s=>s.files||[])].forEach(f=>p('steps','첨부',f.n+' '+(f.m||'')));p('steps','폴더',t.ref);p('steps','담당부서',t.contact)}
 return `<div class="head"><div><p class="path">검색</p><h2>‘${esc(q)}’ 검색 결과 ${r.length}건</h2></div></div><div class="pl">${r.map(([t,k,w,s])=>{const i=Math.max(0,s.toLowerCase().indexOf(q.toLowerCase())-20);return `<button data-go="${esc(t.id)}" data-tab="${k}"><b>${w}</b><span>${esc((i?'…':'')+s.slice(i,i+90).trim())}<small>${esc(nm(t))}</small></span></button>`}).join('')||'<p class="mut">다른 낱말로 찾아보세요.</p>'}</div>`}

let shown=null;function draw(){const q=$('#q').value.trim(),h=location.hash.slice(1);shown=h;cur=S.tasks[h]&&!S.tasks[h].del?h:null;if(!cur||!canW)edit=false;
 lnb();$('#v').innerHTML=q?found(q):cur?(edit?form():task()):h=='year'?year():h=='todo'?todos():h=='about'?about():home();if(edit)pre()}
const lnb=()=>{const a=live(),h=location.hash.slice(1),c=S.tasks[cur],oid=c?(par(c)||c).id:'',exp={has:id=>id==oid};const row=t=>{const n=par(t)?0:kids(t).length;return`<button data-go="${esc(t.id)}" aria-current="${t.id==cur}"${par(t)?' class="kid"':''}${n?` aria-expanded="${exp.has(t.id)}"`:''}><span>${n?'<b class="cv" aria-hidden="true"></b>':''}${sub(t)}${sn(t)}${n?` <small class="cnt">${n}</small>`:''}</span>${ADM?'<i class="grip" aria-hidden="true"></i>':''}</button>`};
 $('#lnb').innerHTML='<h2>담당 업무</h2>'+(ADM?'<p class="mut tip">끌어서 순서를 바꿀 수 있습니다.</p>':'')+`<div class="grps">${tops().map(p=>`<div class="grp${exp.has(p.id)?' open':''}" data-id="${esc(p.id)}">${row(p)}<div class="kids">${kids(p).map(k=>`<div data-id="${esc(k.id)}">${row(k)}</div>`).join('')}</div></div>`).join('')}</div>`;$('#pick').innerHTML='<option value="">업무 바로 가기</option>'+a.map(t=>`<option value="${esc(t.id)}"${t.id==cur?' selected':''}>${par(t)?'└ ':''}${esc(nm(t))}</option>`).join('');document.querySelectorAll('#gnb button').forEach(b=>b.setAttribute('aria-current',b.dataset.v==(cur?'':h)?'page':'false'))};
function nav(h,k='',e=false){$('#q').value='';tab=k||first(h);stepAt=0;edit=e;if(location.hash.slice(1)!=h)location.hash=h;draw();scrollTo(0,0)}
addEventListener('hashchange',()=>{if(document.body.classList.contains('lock'))return;const h=location.hash.slice(1);if(h!=shown){if(S.tasks[h]){tab=first(h);edit=false}draw();scrollTo(0,0)}});
let tt;function toast(m,act,fn){const e=$('#toast');e.textContent=m;if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{e.hidden=true;fn()};e.append(b)}e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,7000)}

$('#home').onclick=()=>{if(!document.body.classList.contains('lock'))nav('')};$('#gnb').onclick=e=>{const b=e.target.closest('button');if(b)nav(b.dataset.v)};$('#lnb').onclick=e=>{const b=e.target.closest('button');if(dragged){dragged=false;return}if(b)nav(b.dataset.go)};$('#pick').onchange=e=>nav(e.target.value);$('#q').oninput=()=>{edit=false;draw()};
$('#v').oninput=e=>{if(e.target.closest?.('[data-q],.rte,[data-rt],[data-xf]'))return;const d=e.target.dataset,t=T();if(e.target.id=='f-pid'){t.pid=e.target.value;t.ord=1e6;touch(t);arrange(sibs(t));return draw()}if(d.fd){const f=holders(t).flatMap(o=>o.files||[]).find(f=>f.id==d.fd);if(f){f.m=e.target.value;ed()}}else if(d.m){(t.memo||={})[d.m]=e.target.value;ed()}else if(d.g){S.info[d.g]=e.target.value;touch(S.info)}else if(d.k){t[d.k]=e.target.value;ed();if(d.k=='title')lnb()}else if(d.r){t[d.r][d.i][d.f]=e.target.value;ed()}if(edit){focusTab(d);pre()}};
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
 addEventListener('drop',e=>{if(!has(e))return;e.preventDefault();const x=spot(e);lit(null);if(edit&&picDrop(e))return;if(!x){if(!edit)toast('업무를 열고 ‘수정’을 누른 뒤 파일을 끌어 놓으세요.');return}const t=T(),i=x.classList.contains('st')?[...x.parentElement.children].indexOf(x):-1;attach([...e.dataTransfer.files],box_(t,i<0?(etab=='base'?'t':'@'+etab):String(i),true),t)})}
const focusTab=d=>{const k=d.r||d.k||d.m;if(TABS.some(x=>x[0]==k))tab=k;if(k=='steps')stepAt=+d.i};
$('#v').addEventListener('focusin',e=>{if(edit&&e.target.matches('#v input,#v textarea,#v select')){focusTab(e.target.dataset);pre()}});
$('#v').onclick=e=>{const b=e.target.closest('button,tr[data-go],tr[data-tg]');if(!b)return;const d=b.dataset,t=T();
 if(d.tg){const tb=b.closest('tbody'),o=!b.closest('tr').classList.contains('open');tb.querySelectorAll(`tr.pr[data-tg="${CSS.escape(d.tg)}"]`).forEach(r=>{r.classList.toggle('open',o);r.querySelector('[aria-expanded]')?.setAttribute('aria-expanded',o)});tb.querySelectorAll(`tr.kr[data-of="${CSS.escape(d.tg)}"]`).forEach(r=>r.classList.toggle('open',o));return}
 if(d.go)return nav(d.go,d.tab);
 if(d.t){tab=d.t;if(edit)etab=tab;return edit?pre():draw()}
 if(d.e){etab=d.e;if(etab!='base')tab=etab;pre();const y=$('#etabs').getBoundingClientRect().top;if(y<0)scrollBy(0,y-16);return}
 if(d.cp)return copy(d.cp,'복사했습니다. 파일 탐색기 주소창에 붙여 넣고 Enter를 누르세요.');
 if(d.ed){edit=true;etab='base';draw();const x=$('#f-'+d.ed);x.scrollIntoView({block:'center'});x.focus({preventScroll:true});return x.setSelectionRange(x.value.length,x.value.length)}
 if(d.dl)return download(d.dl,b);
 if(d.pick){const o=box_(t,d.pick,true),i=document.createElement('input');i.type='file';i.multiple=true;i.onchange=()=>attach(i.files,o,t);return i.click()}
 if(d.fx){const o=holders(t).find(x=>x.files?.some(f=>f.id==d.fx)),i=o.files.findIndex(f=>f.id==d.fx),f=o.files.splice(i,1)[0];gone.add(f.id);ed();paint();pre();return toast(`‘${f.n}’ 첨부를 뺐습니다.`,'되돌리기',()=>{gone.delete(f.id);o.files.splice(i,0,f);touch(t);if(edit){paint();pre()}else draw()})}
 if(b.id=='setpw'){const p=$('#npw').value.trim();if(p.length<8)return toast('비밀번호는 8자 이상으로 정해 주세요.');if(busy)return;const old=pass;b.disabled=true;(async()=>{try{const x=await pull();if(x)merge(await unlock(x,old))}catch(e){toast(why(e));return null}pass=p;return publish()})().then(ok=>{b.disabled=false;return ok}).then(ok=>{if(!ok){pass=old;return}if(get(box,'handover-pass'))put(box,'handover-pass',p);$('#npw')&&($('#npw').value='')});return}
 if(b.id=='lk')return copy(keyUrl(),'링크를 복사했습니다. 후임자에게 보내세요.');
 if(b.id=='out'){for(const s of [localStorage,sessionStorage])for(const k of ['handover-token','handover-pass',KEY])put(s,k,null);pub=JSON.stringify(S);return location.reload()}
 if(b.id=='add'||d.a=='sub'){const id='t'+Date.now().toString(36);S.tasks[id]=blank(id,{steps:[],pid:d.a=='sub'?cur:'',ord:1e6});touch(S.tasks[id]);arrange(sibs(S.tasks[id]));etab='base';nav(id,'steps',true);return $('#f-title').focus()}
 if(d.n){t[d.n].push(d.n=='sched'?{m:t.sched.at(-1)?.m||'1월',t:''}:d.n=='ops'?{y:String((Math.max(0,...t.ops.map(r=>{const m=/(\d{4})(?:\s*[~-]\s*(\d{2,4}))?/.exec(r.y);return m?+(m[2]?(m[2].length==2?m[1].slice(0,2)+m[2]:m[2]):m[1]):0}))||2026)+1),t:''}:{d:'',t:''});ed();$('#rows-'+d.n).innerHTML=rows(d.n);pre();{const n=t[d.n].length-1;return ($(`#r-${d.n}-${n}`)||$(`#rows-${d.n} .rte[data-rk="r:${d.n}:${n}"]`)||$(`#rows-${d.n} .opr:last-child input`))?.focus()}}
 if(d.x){const r=t[d.x].splice(d.i,1)[0];ed();$('#rows-'+d.x).innerHTML=rows(d.x);pre();if(r.t||r.d||r.tb?.length)toast('한 줄을 지웠습니다.','되돌리기',()=>{t[d.x].splice(d.i,0,r);touch(t);draw()});return}
 if(d.up){const a=t.steps,i=+d.up;[a[i-1],a[i]]=[a[i],a[i-1]];ed();$('#rows-steps').innerHTML=rows('steps');return pre()}
 if(d.mv){const l=sibs(t),i=l.indexOf(t);l.splice(i,1);l.splice(i+ +d.mv,0,t);arrange(l);return draw()}
 const l=live(),A={edit(){edit=true;etab=tab;draw();scrollTo(0,0)},view(){edit=false;draw();scrollTo(0,0)},all(){nav('')},star(){t.star=!t.star;ed();draw()},
  rm(){const g=[t,...kids(t)];g.forEach(x=>{x.del=true;touch(x)});nav('');toast(`‘${nm(t)}’ 업무를 삭제했습니다.${g.length>1?` 하위 업무 ${g.length-1}개도 함께 삭제했습니다.`:''}`,'되돌리기',()=>{g.forEach(x=>{x.del=false;touch(x)});draw()})}};A[d.a]?.()};

/* 표 편집 동작 */
if(ADM){const V=$('#v'),hist=new WeakMap;let xs=null,rz=null,press=false;
 const boxOf=x=>{const el=x?.closest?.('.xl');return el?{el,i:+el.dataset.oi,j:+el.dataset.tj,tb:T().ops[el.dataset.oi].tb[el.dataset.tj]}:null};
 const find=(i,j)=>document.querySelector(`.xl[data-oi="${i}"][data-tj="${j}"]`),td=(el,r,c)=>el.querySelector(`[data-q="${r},${c}"]`);
 const snap=tb=>{const h=hist.get(tb)||[];h.push(JSON.stringify(tb));if(h.length>40)h.shift();hist.set(tb,h)};
 const R=()=>xs&&{r0:Math.min(xs.r,xs.R),r1:Math.max(xs.r,xs.R),c0:Math.min(xs.c,xs.C),c1:Math.max(xs.c,xs.C)};
 // 합친 칸에 걸치면 그 칸 전체로 넓힌다
 const grow=(tb,s)=>{for(let k=1;k;){k=0;for(const m of tb.m)if(m.r<=s.r1&&m.r+m.rs>s.r0&&m.c<=s.c1&&m.c+m.cs>s.c0){const n={r0:Math.min(s.r0,m.r),r1:Math.max(s.r1,m.r+m.rs-1),c0:Math.min(s.c0,m.c),c1:Math.max(s.c1,m.c+m.cs-1)};if(JSON.stringify(n)!=JSON.stringify(s)){s=n;k=1}}}return s};
 const sel=()=>{document.querySelectorAll('.xg .sel').forEach(x=>x.classList.remove('sel'));if(!xs)return;const el=find(xs.i,xs.j);if(!el)return;const s=grow(T().ops[xs.i].tb[xs.j],R());el.querySelectorAll('[data-q]').forEach(x=>{const[r,c]=x.dataset.q.split(',').map(Number);if(r>=s.r0&&r<=s.r1&&c>=s.c0&&c<=s.c1)x.classList.add('sel')})};
 const repaint=(i,j,foc)=>{const el=find(i,j),r=T().ops[i];if(!el||!r.tb[j])return;const sc=el.querySelector('.xs').scrollLeft;el.outerHTML=xlEdit(r.tb[j],i,j);const n=find(i,j);n.querySelector('.xs').scrollLeft=sc;if(foc&&xs)go(n,xs.r,xs.c,false);sel();ed();pre()};
 const ops=()=>{$('#rows-ops').innerHTML=rows('ops');ed();pre()};
 const go=(el,r,c,all=true)=>{const tb=boxOf(el).tb,m=tb.m.find(m=>r>=m.r&&r<m.r+m.rs&&c>=m.c&&c<m.c+m.cs);if(m){r=m.r;c=m.c}const x=td(el,r,c);if(!x)return false;xs={i:+el.dataset.oi,j:+el.dataset.tj,r,c,R:r,C:c};x.focus();const g=getSelection(),a=document.createRange();a.selectNodeContents(x);if(!all)a.collapse(false);g.removeAllRanges();g.addRange(a);sel();return true};
 V.addEventListener('mousedown',e=>{if(e.target.closest('.xb')&&!e.target.closest('select'))e.preventDefault()});
 V.addEventListener('pointerdown',e=>{const b=boxOf(e.target);if(!b||e.button)return;const t=e.target,d=t.dataset;
  if(d.cr||d.rr){e.preventDefault();snap(b.tb);const k=+(d.cr??d.rr),col=!!d.cr,c=col?b.el.querySelectorAll('col')[k+1]:t.closest('tr');rz={...b,k,col,node:c,x:col?e.clientX:e.clientY,s:col?b.tb.w[k]:t.closest('tr').offsetHeight*16/parseFloat(getComputedStyle(document.documentElement).fontSize),id:e.pointerId};document.body.classList.add(col?'rzc':'rzr');return}
  if(d.cs||d.rs){e.preventDefault();document.activeElement?.blur();xs=d.cs?{i:b.i,j:b.j,r:0,R:b.tb.c.length-1,c:+d.cs,C:+d.cs}:{i:b.i,j:b.j,r:+d.rs,R:+d.rs,c:0,C:b.tb.w.length-1};return sel()}
  const q=t.closest('[data-q]');if(!q)return;const[r,c]=q.dataset.q.split(',').map(Number);if(e.shiftKey&&xs&&xs.i==b.i&&xs.j==b.j){e.preventDefault();xs.R=r;xs.C=c;return sel()}
  xs={i:b.i,j:b.j,r,c,R:r,C:c};press=e.pointerType=='mouse';sel()});
 addEventListener('pointermove',e=>{if(rz&&e.pointerId==rz.id){const u=16/parseFloat(getComputedStyle(document.documentElement).fontSize),v=Math.round(Math.max(rz.col?32:22,Math.min(1200,rz.s+((rz.col?e.clientX:e.clientY)-rz.x)*u)));if(rz.col){rz.tb.w[rz.k]=v;rz.node.style.width=rem(v);rz.el.querySelector('.xg').style.width=rem(sum(rz.tb.w)+34)}else{rz.tb.h[rz.k]=v;rz.node.style.height=rem(v)}return}
  if(!press||!xs)return;const q=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-q]'),b=boxOf(q);if(!b||b.i!=xs.i||b.j!=xs.j)return;const[r,c]=q.dataset.q.split(',').map(Number);if(r!=xs.R||c!=xs.C){xs.R=r;xs.C=c;getSelection().removeAllRanges();sel()}});
 addEventListener('pointerup',()=>{press=false;if(rz){rz=null;document.body.classList.remove('rzc','rzr');ed();pre()}});
 V.addEventListener('dblclick',e=>{const b=boxOf(e.target);if(b&&e.target.dataset.cr){snap(b.tb);b.tb.w[e.target.dataset.cr]=fit(b.tb,+e.target.dataset.cr);repaint(b.i,b.j)}});
 let fresh=null;V.addEventListener('focusin',e=>{const q=e.target.closest?.('[data-q]');if(q){fresh=q;if(!press&&!(xs&&sel0(q))){const b=boxOf(q),[r,c]=q.dataset.q.split(',').map(Number);xs={i:b.i,j:b.j,r,c,R:r,C:c};sel()}}});
 const sel0=q=>xs.r+','+xs.c==q.dataset.q&&boxOf(q).i==xs.i&&boxOf(q).j==xs.j;
 V.addEventListener('input',e=>{const q=e.target.closest?.('[data-q]');if(!q)return;const b=boxOf(q),[r,c]=q.dataset.q.split(',');if(fresh==q){snap(b.tb);fresh=null}b.tb.c[r][c].t=q.innerText.replace(/\r/g,'').replace(/\n$/,'');ed();pre()});
 const range=()=>{const s=xs&&R();return s&&(s.r0!=s.r1||s.c0!=s.c1)};
 const clear=()=>{const tb=T().ops[xs.i].tb[xs.j],s=grow(tb,R());snap(tb);for(let r=s.r0;r<=s.r1;r++)for(let c=s.c0;c<=s.c1;c++)tb.c[r][c].t='';repaint(xs.i,xs.j)};
 document.addEventListener('keydown',e=>{if(!edit||!xs||e.isComposing||e.keyCode==229)return;const q=e.target.closest?.('[data-q]');
  if((e.key=='Delete'||e.key=='Backspace')&&range()&&find(xs.i,xs.j)&&(q||e.target==document.body)){e.preventDefault();return clear()}
  if(!q)return;const b=boxOf(q),[r,c]=q.dataset.q.split(',').map(Number),m=b.tb.m.find(m=>m.r==r&&m.c==c),n=b.tb.c.length,w=b.tb.w.length;
  if(e.key=='Enter'&&e.altKey){e.preventDefault();return document.execCommand('insertText',false,'\n')}
  if(e.key=='Enter'&&!e.shiftKey){e.preventDefault();return go(b.el,r+(m?.rs||1),c)}
  if(e.key=='Tab'){e.preventDefault();const hid=cov(b.tb).hid;let k=r*w+c;do k+=e.shiftKey?-1:1;while(k>=0&&k<n*w&&hid.has(Math.floor(k/w)+','+k%w));if(k<0)return;if(k>=n*w){if(n>=XR)return;snap(b.tb);ins(b.tb,'r',n);xs={i:b.i,j:b.j,r:n,c:0,R:n,C:0};return repaint(b.i,b.j,true)}return go(b.el,Math.floor(k/w),k%w)}
  if((e.key=='ArrowUp'||e.key=='ArrowDown')&&!e.shiftKey&&!q.innerText.replace(/\n$/,'').includes('\n')){const y=e.key=='ArrowUp'?r-1:r+(m?.rs||1);if(y>=0&&y<n){e.preventDefault();go(b.el,y,c)}}});
 document.addEventListener('copy',e=>{if(!edit||!range()||!find(xs.i,xs.j))return;const tb=T().ops[xs.i].tb[xs.j],s=grow(tb,R());e.preventDefault();e.clipboardData.setData('text/plain',tb.c.slice(s.r0,s.r1+1).map(r=>r.slice(s.c0,s.c1+1).map(x=>x.t.replace(/\s*\n\s*/g,' ')).join('\t')).join('\n'))});
 V.addEventListener('paste',e=>{const q=e.target.closest?.('[data-q]'),a0=e.target.closest?.('.rte'),a=a0&&/^o\d+$/.test(a0.dataset.rk)&&!/<table/i.test(e.clipboardData.getData('text/html'))?a0:null;if(!q&&!a)return;const n=fromClip(e.clipboardData);if(!n)return;e.preventDefault();
  if(a){const i=+a.dataset.rk.slice(1),o=T().ops[i];(o.tb||=[]).push(n);ops();return toast('표로 넣었습니다. 칸을 눌러 바로 고칠 수 있습니다.')}
  const b=boxOf(q),[r,c]=q.dataset.q.split(',').map(Number);snap(b.tb);if(!filled(b.tb))Object.assign(b.tb,n);else{while(b.tb.c.length<Math.min(XR,r+n.c.length))ins(b.tb,'r',b.tb.c.length);while(b.tb.w.length<Math.min(XC,c+n.w.length))ins(b.tb,'c',b.tb.w.length);n.c.forEach((x,y)=>x.forEach((o,k)=>{const z=b.tb.c[r+y]?.[c+k];if(z)z.t=o.t}))}
  xs={i:b.i,j:b.j,r,c,R:r,C:c};if(r>=b.tb.c.length||c>=b.tb.w.length)xs={...xs,r:0,c:0,R:0,C:0};repaint(b.i,b.j,true)});
 V.addEventListener('click',e=>{const k=e.target.closest('[data-xc]');if(!k)return;const a=k.dataset.xc;
  if(a=='new'){const i=+k.dataset.oi,o=T().ops[i];(o.tb||=[]).push(mkT(4,4));ops();const el=find(i,o.tb.length-1);go(el,0,0);return el.scrollIntoView({block:'nearest'})}
  if(a=='cv'){const o=T().ops[k.dataset.oi],out=[];let g=[];const f=()=>{if(g.length)(o.tb||=[]).push(fromTabs(g.join('\n')));g=[]};for(const l of o.t.replace(/\r/g,'').split('\n'))if(l.includes('\t'))g.push(l);else{f();out.push(l)}f();o.t=out.join('\n').trim();delete o.rich;ops();return toast('편집할 수 있는 표로 바꿨습니다.')}
  const b=boxOf(k),tb=b.tb,mine=xs&&xs.i==b.i&&xs.j==b.j;
  if(a=='rm'){const o=T().ops[b.i],t=T();o.tb.splice(b.j,1);xs=null;ops();return toast('표를 삭제했습니다.','되돌리기',()=>{o.tb.splice(b.j,0,tb);touch(t);draw()})}
  if(a=='un'){const h=hist.get(tb);if(!h?.length)return toast('되돌릴 내용이 없습니다.');const p=JSON.parse(h.pop());Object.assign(tb,p);xs=null;return repaint(b.i,b.j)}
  if(a=='hd'){snap(tb);tb.hd=(tb.hd+1)%Math.min(3,tb.c.length+1);return repaint(b.i,b.j)}
  if(a=='tl'||a=='tc'||a=='tr'){snap(tb);tb.al=a=='tc'?'c':a=='tr'?'r':'';return repaint(b.i,b.j)}
  if(a=='mu'||a=='md'){const o=T().ops[b.i],q=[...o.tb.filter(x=>x.up),'T',...o.tb.filter(x=>!x.up)],p=q.indexOf(tb),n=p+(a=='mu'?-1:1);if(n<0||n>=q.length)return toast(a=='mu'?'이미 맨 위에 있습니다.':'이미 맨 아래에 있습니다.');[q[p],q[n]]=[q[n],q[p]];const t0=q.indexOf('T');o.tb=q.filter(x=>x!='T');o.tb.forEach(x=>{if(q.indexOf(x)<t0)x.up=true;else delete x.up});xs=null;ops();return find(b.i,o.tb.indexOf(tb))?.scrollIntoView({block:'nearest'})}
  if(!mine)return toast('먼저 표에서 칸을 눌러 고르세요.');const s=grow(tb,R()),before=JSON.stringify(tb);
  if(a=='up'||a=='down'){if(tb.c.length>=XR)return toast('행은 300개까지 됩니다.');const p=a=='up'?s.r0:s.r1+1;snap(tb);ins(tb,'r',p);xs={...xs,r:p,R:p,c:s.c0,C:s.c0}}
  else if(a=='lt'||a=='rt'){if(tb.w.length>=XC)return toast('열은 40개까지 됩니다.');const p=a=='lt'?s.c0:s.c1+1;snap(tb);ins(tb,'c',p);xs={...xs,c:p,C:p,r:s.r0,R:s.r0}}
  else if(a=='rx'||a=='cx'){const r=a=='rx',n=r?s.r1-s.r0+1:s.c1-s.c0+1;if(n>=(r?tb.c.length:tb.w.length))return toast(`${r?'행':'열'}을 모두 지울 수는 없습니다. ‘표 삭제’를 누르세요.`);snap(tb);for(let q=0;q<n;q++)del(tb,r?'r':'c',r?s.r0:s.c0);const y=Math.min(s.r0,tb.c.length-1),x=Math.min(s.c0,tb.w.length-1);xs={...xs,r:y,R:y,c:x,C:x}}
  else if(a=='mg'){if(s.r0==s.r1&&s.c0==s.c1)return toast('합칠 칸들을 마우스로 끌어서 고르세요.');snap(tb);const l=[];for(let r=s.r0;r<=s.r1;r++)for(let c=s.c0;c<=s.c1;c++){if(tb.c[r][c].t.trim())l.push(tb.c[r][c].t.trim());tb.c[r][c].t=''}tb.c[s.r0][s.c0].t=l.join(' ');tb.m=tb.m.filter(m=>!(m.r>=s.r0&&m.r<=s.r1&&m.c>=s.c0&&m.c<=s.c1));tb.m.push({r:s.r0,c:s.c0,rs:s.r1-s.r0+1,cs:s.c1-s.c0+1});xs={...xs,r:s.r0,R:s.r0,c:s.c0,C:s.c0}}
  else if(a=='sp'){const n=tb.m.filter(m=>!(m.r>=s.r0&&m.r<=s.r1&&m.c>=s.c0&&m.c<=s.c1));if(n.length==tb.m.length)return toast('합친 칸을 눌러 고른 뒤 누르세요.');snap(tb);tb.m=n}
  else{snap(tb);for(let r=s.r0;r<=s.r1;r++)for(let c=s.c0;c<=s.c1;c++){const q=tb.c[r][c];if(a[0]=='v')q.v=a=='vt'?'top':a=='vb'?'bottom':'middle';else q.a=a=='ac'?'center':a=='ar'?'right':'left'}}
  repaint(b.i,b.j,!['al','ac','ar','vt','vm','vb'].includes(a))})
 // 칸 서식(굵게·밑줄·색·크기·글꼴): 고른 칸 전체에 적용
 const xf=(k,f,v)=>{const b=boxOf(k),tb=b.tb;if(!(xs&&xs.i==b.i&&xs.j==b.j))return toast('먼저 표에서 칸을 눌러 고르세요.');const s=grow(tb,R()),cells=[];for(let r=s.r0;r<=s.r1;r++)for(let c=s.c0;c<=s.c1;c++)cells.push(tb.c[r][c]);snap(tb);
  const on=(f=='b'||f=='u'||f=='k')&&!cells.every(x=>x[f]);
  for(const x of cells){if(f=='b'||f=='u'||f=='k')on?x[f]=1:delete x[f];else if(f=='co'||f=='s'||f=='ff'||f=='bg')v?x[f]=v:delete x[f];else if(f=='clr')for(const q of ['b','u','k','co','s','ff','bg'])delete x[q]}
  repaint(b.i,b.j,false)};
 V.addEventListener('click',e=>{const k=e.target.closest('[data-xf]');if(!k||k.tagName=='SELECT')return;xf(k,k.dataset.xf,k.dataset.v)});
 V.addEventListener('change',async e=>{const s=e.target.closest?.('select[data-xf=ff]');if(!s)return;const v=s.value;if(v=='@more'){s.value='';await loadFonts();return}if(!v||!okFace(v))return;xf(s,'ff',v)})}

/* 사진: 화면에 나타나면 받아서 푼다 */
const getFile=async f=>{const r=ADM?await fetch('https://api.github.com/repos/'+REPO+'/contents/'+FP(f.id),{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+token}}):await fetch(FP(f.id));if(!r.ok)throw 0;const a=new Uint8Array(await r.arrayBuffer());return crypto.subtle.decrypt({name:'AES-GCM',iv:a.subarray(0,12)},await aes(un64(f.k),'decrypt'),a.subarray(12))};
const loadPic=id=>{let p=pic.get(id);if(p)return p.ready;const f=Object.values(S.tasks).flatMap(t=>t.pics||[]).find(x=>x.id==id);if(!f)return Promise.reject();p={url:''};p.ready=getFile(f).then(b=>p.url=URL.createObjectURL(new Blob([b],{type:f.ty})));p.ready.catch(()=>pic.delete(id));pic.set(id,p);return p.ready};
new MutationObserver(()=>{for(const i of document.querySelectorAll('img[data-img]:not([src]):not(.no)')){i.classList.add('no');loadPic(i.dataset.img).then(u=>{i.src=u;i.classList.remove('no')},()=>{i.alt='사진을 불러오지 못했습니다. 잠시 뒤 새로고침하세요.'})}}).observe($('#v'),{childList:true,subtree:true});
$('#v').addEventListener('click',e=>{const i=e.target.closest('.rt:not(.rte) img[src]');if(!i)return;const d=document.createElement('dialog');d.className='big_';d.innerHTML='<button class="mini">닫기</button>';const g=new Image;g.src=i.src;g.alt=i.alt;d.append(g);d.onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal()});
if(ADM){const V=$('#v');let rg=null,sel=null,act=null;const ed_=()=>act&&act.isConnected?act:$('.rte');
 const keep=()=>{const e=ed_();if(!e)return;const t=T(),h=clean(e.innerHTML).replace(/ src="blob:[^"]*"/g,''),p=plain(h),k=e.dataset.rk||'over';const v=p?h:'';let tk='';if(k=='over'){t.rich=v;t.over=p;tk='over'}else if(k=='issue'){t.issueR=v;t.issue=p;tk='issue'}else if(k.startsWith('m:')){tk=k.slice(2);(t.memoR||={})[tk]=v;(t.memo||={})[tk]=p}else if(k.startsWith('r:')){const[,kd,ix]=k.split(':'),x=t[kd]?.[+ix];if(!x)return;x.rich=v;x.t=p;tk=kd}else if(k[0]=='o'){const x=t.ops[+k.slice(1)];if(!x)return;x.rich=v;x.t=p;tk='ops'}else{const x=t.steps[+k.slice(1)];if(!x)return;x.rich=v;x.d=p;tk='steps'}if(edit&&TABS.some(q=>q[0]==tk))tab=tk;e.classList.toggle('mt',!p);ed();pre()};
 const pick=i=>{document.querySelectorAll('.rte img.on').forEach(x=>x.classList.remove('on'));document.querySelectorAll('.pb').forEach(x=>x.hidden=true);sel=i;if(!i)return;i.classList.add('on');act=i.closest('.rte');const b=act.closest('.rtw').querySelector('.pb');b.hidden=false;b.querySelectorAll('[data-rt=w]').forEach(x=>x.setAttribute('aria-pressed',i.dataset.w==x.dataset.v))};
 const cellOf=e=>{const s=getSelection();if(!s.rangeCount)return null;const n=s.anchorNode,c=(n?.nodeType==3?n.parentElement:n)?.closest?.('td,th');return c&&e.contains(c)?c:null};
 const ind=(r,out)=>{const pick=()=>{const g=getSelection().getRangeAt(0);return[...r.children].filter(x=>g.intersectsNode(x)&&/^DIV$/.test(x.tagName))};if(!getSelection().rangeCount)return;let bs=pick();if(!bs.length){document.execCommand('formatBlock',false,'div');bs=pick()}bs.forEach(b=>{const n=Math.max(0,Math.min(5,(+b.dataset.i||0)+(out?-1:1)));n?b.dataset.i=n:b.removeAttribute('data-i')})};
 const MK=/^\s*(?:[-•●○ㆍ▪※*·▶▷◆◇■□]|\(?\d{1,2}[.)]|[①-⑳]|[가-하][.)]|[A-Za-z][.)])\s+/;
 const hang=r=>{const z=getSelection();if(!z.rangeCount)return;let g=z.getRangeAt(0),bs=[...r.children].filter(x=>g.intersectsNode(x)&&x.tagName=='DIV');if(!bs.length){document.execCommand('formatBlock',false,'div');g=getSelection().getRangeAt(0);bs=[...r.children].filter(x=>g.intersectsNode(x)&&x.tagName=='DIV')}
  const on=bs.length&&bs.every(b=>b.dataset.h);let n=0;bs.forEach(b=>{if(on){b.removeAttribute('data-h');b.style.paddingLeft=b.style.textIndent='';if(+b.dataset.i)b.style.paddingLeft=b.dataset.i*1.6+'em';return}
   const w=document.createTreeWalker(b,4);let t=w.nextNode();if(!t)return;const m=MK.exec(t.data);if(!m)return;b.style.paddingLeft=b.style.textIndent='';const q=document.createRange();q.setStart(t,0);q.setEnd(t,m[0].length);const px=q.getBoundingClientRect().width,fs=parseFloat(getComputedStyle(b).fontSize)||16,h=Math.round(px/fs*10)/10;if(h>=.4){b.dataset.h=h;n++}});
  if(!on&&!n)toast('줄 맨 앞에 ‘-’, ‘1.’, ‘①’ 같은 기호를 쓰고 한 칸 띄운 줄에서 눌러 주세요.');applyH()};
 const hoist=e=>e.querySelectorAll(':scope>div>table').forEach(t=>{const p=t.parentElement,nx=document.createElement('div');while(t.nextSibling)nx.append(t.nextSibling);p.after(t);if(nx.textContent.trim()||nx.querySelector('img,table'))t.after(nx);if(!p.textContent.trim()&&!p.querySelector('img,table'))p.remove()});
 const tail=e=>{if(e.lastElementChild?.tagName=='TABLE')e.insertAdjacentHTML('beforeend','<div><br></div>');if(e.firstElementChild?.tagName=='TABLE')e.insertAdjacentHTML('afterbegin','<div><br></div>')};
 const mk=h=>{const d=document.createElement(h?'th':'td');d.innerHTML='<br>';return d};
 const grid=t=>{const g=[];[...t.rows].forEach((r,y)=>{g[y]||=[];let x=0;[...r.cells].forEach(c=>{while(g[y][x])x++;for(let i=0;i<c.rowSpan;i++)for(let j=0;j<c.colSpan;j++)(g[y+i]||=[])[x+j]=c;x+=c.colSpan})});return g};
 let csel=[],cdn=null;const clearSel=()=>{document.querySelectorAll('.rte .csel').forEach(x=>x.classList.remove('csel'));csel=[]};
 const selCells=(t,c)=>{if(csel.length&&csel.every(x=>x.isConnected&&x.closest('table')==t))return csel;const z=getSelection(),g=z.rangeCount?z.getRangeAt(0):null,cs=g?[...t.querySelectorAll('td,th')].filter(x=>g.intersectsNode(x)):[];return cs.length?cs:[c]};
 const tbl=(e,k,v)=>{const c=cellOf(e);if(!c)return;const tr=c.parentElement,t=tr.closest('table'),rows=[...t.rows],ix=c.cellIndex;
  if(k=='tr+'){const n=document.createElement('tr');[...tr.cells].forEach(()=>n.append(mk(0)));tr.after(n)}
  else if(k=='tc+')rows.forEach(r=>{const x=r.cells[ix],h=r.rowIndex==0&&r.cells[0]?.tagName=='TH';x?x.after(mk(h)):r.append(mk(h))})
  else if(k=='tr-'){rows.length>1?tr.remove():t.remove()}
  else if(k=='tc-'){rows.forEach(r=>r.cells[ix]?.remove());if(!t.rows[0]?.cells.length)t.remove()}
  else if(k=='th'){[...t.rows[0].cells].forEach(x=>{const n=document.createElement(x.tagName=='TH'?'td':'th');n.innerHTML=x.innerHTML;x.replaceWith(n)})}
  else if(k[0]=='a'&&k[1]=='l')selCells(t,c).forEach(x=>x.dataset.a=k[3])
  else if(k[0]=='v'&&k[1]=='a')selCells(t,c).forEach(x=>x.dataset.v=k[3])
  else if(k=='fl')selCells(t,c).forEach(x=>v?x.dataset.f=v:x.removeAttribute('data-f'))
  else if(k=='mg'){const g=grid(t),sc=new Set(selCells(t,c));let y0=1e9,y1=-1,x0=1e9,x1=-1;g.forEach((r,y)=>r.forEach((q,x)=>{if(sc.has(q)){y0=Math.min(y0,y);y1=Math.max(y1,y);x0=Math.min(x0,x);x1=Math.max(x1,x)}}));
   if(sc.size<2)toast('합칠 칸을 끌어서 두 칸 이상 고르세요.');else{const all=new Set;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)all.add(g[y][x]);let ok=true;all.forEach(q=>{g.forEach((r,y)=>r.forEach((z,x)=>{if(z==q&&(y<y0||y>y1||x<x0||x>x1))ok=false}))});
    if(!ok)toast('이미 합쳐진 칸이 걸쳐 있어 합칠 수 없습니다. 먼저 나누어 주세요.');else{const m=g[y0][x0];[...all].filter(q=>q!=m).forEach(q=>{if(q.textContent.trim()||q.querySelector('img'))m.innerHTML=(m.textContent.trim()?m.innerHTML+'<br>':'')+q.innerHTML;q.remove()});clearSel();m.colSpan=x1-x0+1;m.rowSpan=y1-y0+1;m.removeAttribute('data-cw');[...t.rows[0].cells].forEach(x=>{x.removeAttribute('data-cw');x.style.width=''})}}}
  else if(k=='sp'){clearSel();if(c.colSpan<2&&c.rowSpan<2)toast('합쳐진 칸에서 눌러 주세요.');else{const g=grid(t);let y0=-1,x0=-1,y1,x1;g.forEach((r,y)=>r.forEach((q,x)=>{if(q==c){if(y0<0){y0=y;x0=x}y1=y;x1=x}}));c.colSpan=1;c.rowSpan=1;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(y==y0&&x==x0)continue;const n=document.createElement(c.tagName.toLowerCase());n.innerHTML='<br>';const row=t.rows[y];let nx=null;for(let q=x+1;q<(g[y]||[]).length;q++){const z=g[y][q];if(z&&z!=c&&z.parentElement==row){nx=z;break}}nx?nx.before(n):row.append(n)}}}
  else if(k=='tdel')t.remove();
  else if(k=='tmu'||k=='tmd'){hoist(e);let top=t;while(top.parentElement&&top.parentElement!=e)top=top.parentElement;const o=k=='tmu'?top.previousElementSibling:top.nextElementSibling;if(o){k=='tmu'?o.before(top):o.after(top)}else toast(k=='tmu'?'이미 맨 위입니다.':'이미 맨 아래입니다.')}
  if(k=='tc+'||k=='tc-')t.rows[0]&&[...t.rows[0].cells].forEach(x=>{x.removeAttribute('data-cw');x.style.width=''});
  if((k=='tmu'||k=='tmd')&&c.isConnected){const g=document.createRange();g.selectNodeContents(c);g.collapse(true);const z=getSelection();z.removeAllRanges();z.addRange(g)}
  tail(e);keep();const w=e.closest('.rtw').querySelector('.tbb');if(w)w.hidden=!cellOf(e)};
 const back=()=>{const e=ed_();e.focus({preventScroll:true});const s=getSelection();if(rg&&e.contains(rg.startContainer)){s.removeAllRanges();s.addRange(rg)}else{const r=document.createRange();r.selectNodeContents(e);r.collapse(false);s.removeAllRanges();s.addRange(r)}};
 document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount)return;const n=s.anchorNode,e=(n?.nodeType==3?n.parentElement:n)?.closest?.('.rte');if(!e)return;act=e;rg=s.getRangeAt(0).cloneRange();const w=e.closest('.rtw');for(const k of ['bold','underline'])w.querySelector(`[data-rt=${k}]`)?.setAttribute('aria-pressed',document.queryCommandState(k));w.querySelector('[data-rt=head]')?.setAttribute('aria-pressed',document.queryCommandValue('formatBlock').toLowerCase()=='h4');const tb=w.querySelector('.tbb');if(tb)tb.hidden=!cellOf(e)});
 // 사진은 긴 쪽 1600px로 줄이고 다시 저장한다(위치 정보 같은 사진 속 기록도 함께 지워진다)
 const shrink=async f=>{const b=await createImageBitmap(f),k=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);return new Promise((y,n)=>c.toBlob(z=>z?y(z):n(),'image/webp',.9))};
 const addPics=async(l,e0=ed_())=>{const t=T();for(const f of l){let b;try{b=await shrink(f)}catch{toast(`‘${f.name}’은(는) 사진으로 넣을 수 없습니다. JPG나 PNG 파일을 쓰세요.`);continue}
  const id=hex(rnd(16)),k=rnd(32),url=URL.createObjectURL(b);pic.set(id,{url,ready:Promise.resolve(url)});if(T()!=t||!e0?.isConnected)return;act=e0;back();document.execCommand('insertHTML',false,`<img data-img="${id}" data-w="50" src="${url}" alt="업무 설명 사진">`);keep();
  const u={o:null,n:f.name};up.push(u);seq(async()=>{try{await putFile(await b.arrayBuffer(),id,k,'사진 추가');(t.pics||=[]).push({id,n:f.name,s:b.size,ty:b.type,k:b64(k)});touch(t)}
   catch(e){const re=new RegExp(`<img data-img="${id}"[^>]*>`,'g'),rm=h=>clean(h||'').replace(re,'');t.rich=rm(t.rich);t.over=plain(t.rich);t.steps.forEach(x=>{if((x.rich||'').includes(id)){x.rich=rm(x.rich);x.d=plain(x.rich)}});t.ops.forEach(x=>{if((x.rich||'').includes(id)){x.rich=rm(x.rich);x.t=plain(x.rich)}});for(const kd of ['sched','open'])t[kd].forEach(x=>{if((x.rich||'').includes(id)){x.rich=rm(x.rich);x.t=plain(x.rich)}});if((t.issueR||'').includes(id)){t.issueR=rm(t.issueR);t.issue=plain(t.issueR)}for(const q in t.memoR||{})if(t.memoR[q].includes(id)){t.memoR[q]=rm(t.memoR[q]);t.memo[q]=plain(t.memoR[q])}touch(t);document.querySelectorAll(`img[data-img="${id}"]`).forEach(x=>x.remove());toast('사진을 올리지 못했습니다. '+why(e))}up.splice(up.indexOf(u),1)})}};
 const isPic=f=>/^image\/(png|jpe?g|webp|gif|bmp)$/.test(f.type);
 picDrop=e=>{const r=e.target.closest?.('.rte'),l=[...e.dataTransfer.files];if(!r||!l.length||!l.every(isPic))return false;const p=document.caretRangeFromPoint?.(e.clientX,e.clientY);if(p&&r.contains(p.startContainer))rg=p;act=r;addPics(l,r);return true};
 V.addEventListener('mousedown',e=>{if(e.target.closest('.rb')&&!e.target.closest('select'))e.preventDefault()});
 V.addEventListener('click',e=>{const i=e.target.closest('.rte img');if(i)return pick(i);const b=e.target.closest('[data-rt]');if(!b){if(e.target.closest('.rte'))pick(null);return}if(b.tagName=='SELECT')return;const k=b.dataset.rt,v=b.dataset.v;act=b.closest('.rtw').querySelector('.rte');
  if(k=='pic'){const x=document.createElement('input'),e0=act;x.type='file';x.accept='image/*';x.multiple=true;x.onchange=()=>addPics([...x.files],e0);return x.click()}
  if(k=='w'){if(sel){sel.dataset.w=v;pick(sel);keep()}return}if(k=='del'){sel?.remove();pick(null);return keep()}
  if(k=='hang'){back();hang(act);return keep()}
  if(k=='tbl'){back();const r=n=>'<tr>'+Array(3).fill(n).join('')+'</tr>';document.execCommand('insertHTML',false,`<table class="rtt"><tbody>${r('<th><br></th>')}${r('<td><br></td>')}${r('<td><br></td>')}</tbody></table>`);hoist(act);tail(act);return keep()}
  if(['tr+','tc+','tr-','tc-','th','tdel','tmu','tmd','al-l','al-c','al-r','va-t','va-m','va-b','mg','sp','fl'].includes(k)){back();return tbl(act,k,v)}
  if(k=='link'){back();const sel=getSelection();if(!sel.rangeCount||sel.isCollapsed)return alert('링크를 걸 글자를 먼저 끌어서 골라 주세요.');const u=prompt('이동할 주소(https://로 시작)');if(!u)return;if(!/^https:\/\/\S+$/.test(u.trim()))return alert('https://로 시작하는 주소만 넣을 수 있어요.');document.execCommand('createLink',false,u.trim());return keep()}
  if(k=='head'){back();const on=document.queryCommandValue('formatBlock').toLowerCase()=='h4';document.execCommand('formatBlock',false,on?'div':'h4');return keep()}
  back();document.execCommand('styleWithCSS',false,false);document.execCommand(k,false,v);keep()});
 V.addEventListener('input',e=>{const r=e.target.closest?.('.rte');if(r){act=r;keep()}});
 V.addEventListener('keydown',e=>{if(e.key=='Tab'){const r0=e.target.closest?.('.rte'),sl=getSelection(),nd=sl.anchorNode,li=r0&&(nd?.nodeType==3?nd.parentElement:nd)?.closest?.('li');if(li&&r0.contains(li)){e.preventDefault();document.execCommand(e.shiftKey?'outdent':'indent');return keep()}if(r0&&!cellOf(r0)){e.preventDefault();ind(r0,e.shiftKey);return keep()}}if(e.key!='Tab'||e.shiftKey)return;const r=e.target.closest?.('.rte'),c=r&&cellOf(r);if(!c)return;e.preventDefault();let n=c.nextElementSibling||c.parentElement.nextElementSibling?.cells[0];if(!n){tbl(r,'tr+');n=c.closest('table').rows[c.closest('table').rows.length-1]?.cells[0]}if(n){const g=document.createRange();g.selectNodeContents(n);g.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(g)}});
 V.addEventListener('keydown',e=>{if(sel&&e.target.closest?.('.rte')&&(e.key=='Delete'||e.key=='Backspace')&&sel.isConnected){e.preventDefault();sel.remove();pick(null);keep()}else if(sel)pick(null)});
 V.addEventListener('paste',e=>{const rr=e.target.closest?.('.rte');if(!rr)return;if(/^o\d+$/.test(rr.dataset.rk)&&!/<table/i.test(e.clipboardData.getData('text/html'))&&fromClip(e.clipboardData))return;act=rr;e.preventDefault();const ph=e.clipboardData.getData('text/html');if(/<(h4|table|ul|ol|a)\b[\s>]/i.test(ph)){document.execCommand('insertHTML',false,clean(ph));hoist(rr);tail(rr);keep();return}const x=e.clipboardData.getData('text/plain'),l=[...e.clipboardData.files].filter(isPic);if(x)document.execCommand('insertHTML',false,esc(x.replace(/\r/g,'')).replace(/\n/g,'<br>'));else if(l.length)addPics(l)});
 // 표 칸 너비: 칸 경계선을 끌어서 조절(첫 줄 칸마다 data-cw에 % 저장)
 const edge=e=>{const c=e.target.closest?.('.rte td,.rte th');if(!c||c.nextElementSibling==null)return null;const t=c.closest('table'),f=[...(t.rows[0]?.cells||[])];if(f.some(x=>x.colSpan>1))return null;const r=c.getBoundingClientRect();return Math.abs(e.clientX-r.right)<=6?{c,t,f}:null};
 let cd=null;
 V.addEventListener('pointermove',e=>{if(cd){const dx=e.clientX-cd.x,a=Math.max(30,cd.w[cd.i]+dx),b=Math.max(30,cd.w[cd.i+1]-(a-cd.w[cd.i]));cd.f.forEach((x,j)=>{const v=j==cd.i?a:j==cd.i+1?b:cd.w[j];x.dataset.cw=Math.round(v/cd.tot*1000)/10;x.style.width=x.dataset.cw+'%'});cd.t.tBodies[0].style.tableLayout='fixed';return}
  const t=e.target.closest?.('.rte td,.rte th');if(t)t.style.cursor=edge(e)?'col-resize':''});
 V.addEventListener('pointerdown',e=>{const g=edge(e);if(!g)return;e.preventDefault();const w=g.f.map(x=>x.getBoundingClientRect().width);cd={...g,x:e.clientX,w,tot:w.reduce((p,q)=>p+q,0),i:g.f.indexOf(g.c)};act=g.c.closest('.rte');V.setPointerCapture?.(e.pointerId)});
 const cdEnd=()=>{if(!cd)return;const e0=cd.c.closest('.rte');cd=null;if(e0){act=e0;keep()}};
 const cellAt=e=>e.target.closest?.('.rte td,.rte th');
 V.addEventListener('pointerdown',e=>{if(e.button!=0||edge(e)||!e.target.closest?.('.rte'))return;const c=cellAt(e);clearSel();cdn=c?{c,t:c.closest('table'),moved:false}:null},true);
 V.addEventListener('pointermove',e=>{if(!cdn||!(e.buttons&1))return;const c=cellAt(e);if(!c||c.closest('table')!=cdn.t||(c==cdn.c&&!cdn.moved))return;cdn.moved=true;getSelection().removeAllRanges();clearSel();const g=grid(cdn.t);let y0=1e9,y1=-1,x0=1e9,x1=-1;g.forEach((r,y)=>r.forEach((q,x)=>{if(q==cdn.c||q==c){y0=Math.min(y0,y);y1=Math.max(y1,y);x0=Math.min(x0,x);x1=Math.max(x1,x)}}));
  for(let k=1;k;){k=0;const set=new Set;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)set.add(g[y][x]);set.forEach(q=>g.forEach((r,y)=>r.forEach((z,x)=>{if(z==q){if(y<y0){y0=y;k=1}if(y>y1){y1=y;k=1}if(x<x0){x0=x;k=1}if(x>x1){x1=x;k=1}}})))}
  const set=new Set;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)set.add(g[y][x]);csel=[...set];csel.forEach(x=>x.classList.add('csel'))});
 const dnEnd=()=>{if(cdn?.moved&&csel.length){const g=document.createRange();g.selectNodeContents(cdn.c);g.collapse(true);const z=getSelection();z.removeAllRanges();z.addRange(g);act=cdn.c.closest('.rte')}cdn=null};
 V.addEventListener('pointerup',dnEnd);V.addEventListener('pointercancel',dnEnd);
 V.addEventListener('keydown',e=>{if(csel.length&&!e.ctrlKey&&!e.metaKey)clearSel()},true);
 V.addEventListener('pointerup',cdEnd);V.addEventListener('pointercancel',cdEnd);
 V.addEventListener('focusin',e=>{const r=e.target.closest?.('.rte');if(r){act=r;document.execCommand('defaultParagraphSeparator',false,'div')}});
 // 글꼴 고르기. 후임자 컴퓨터에 없는 글꼴이면 기본 글꼴로 보입니다
 V.addEventListener('change',async e=>{const s=e.target.closest?.('select[data-rt=fontName]');if(!s)return;act=s.closest('.rtw').querySelector('.rte');const v=s.value;
  if(v=='@more'){s.value='';await loadFonts();return}
  if(!v||!okFace(v))return;back();document.execCommand('styleWithCSS',false,false);document.execCommand('fontName',false,v);s.value='';keep()});
 // 연간 일정에서 바로 일정 넣기
 let lastYT='';
 V.addEventListener('click',e=>{const a=e.target.closest('[data-ya],[data-yok],[data-yno]');if(!a)return;e.stopImmediatePropagation();
  if(a.dataset.yno!=null)return draw();
  if(a.dataset.ya){const ul=a.closest('tr').querySelector('ul');let f=ul.querySelector('.yf');if(!f){ul.querySelector('li.mut')?.remove();ul.insertAdjacentHTML('beforeend',`<li class="yf"><select aria-label="어느 업무">${live().map(t=>`<option value="${esc(t.id)}"${t.id==lastYT?' selected':''}>${t.pid?'└ ':''}${esc(nm(t))}</option>`).join('')}</select><input aria-label="일정 내용" placeholder="일정 내용" maxlength="200"><button data-yok="${a.dataset.ya}">추가</button><button data-yno>취소</button></li>`);f=ul.querySelector('.yf')}return f.querySelector('input').focus()}
  const f=a.closest('.yf'),id=f.querySelector('select').value,x=f.querySelector('input').value.trim(),t=S.tasks[id];if(!t)return;if(!x){toast('일정 내용을 적어 주세요.');return f.querySelector('input').focus()}
  (t.sched||=[]).push({m:a.dataset.yok,t:x});lastYT=id;touch(t);draw();toast(`${a.dataset.yok} 일정에 넣었습니다. ‘저장하고 반영’을 눌러야 후임자 창에도 보입니다.`)},true);
 V.addEventListener('keydown',e=>{const f=e.target.closest?.('.yf');if(!f)return;if(e.key=='Enter'&&e.target.tagName=='INPUT'){e.preventDefault();f.querySelector('[data-yok]').click()}else if(e.key=='Escape')draw()});
 // 연간 일정: 같은 달 안에서 끌어서 순서 바꾸기
 let gy=null;
 const endY=ok=>{if(!gy)return;const {el,box,on}=gy;gy=null;document.body.classList.remove('drag');if(!on)return;el.classList.remove('lift');dragged=true;setTimeout(()=>dragged=false);
  if(ok){const hit=new Set();[...box.children].filter(x=>x.dataset.t).forEach((x,n)=>{const r=S.tasks[x.dataset.t]?.sched[+x.dataset.i];if(r&&r.o!==n){r.o=n;hit.add(x.dataset.t)}});hit.forEach(id=>touch(S.tasks[id]))}
  const y=scrollY;draw();scrollTo(0,y)};
 V.addEventListener('pointerdown',e=>{const li=e.target.closest('.mon li[data-t]');if(!li||e.button||(e.pointerType!='mouse'&&!e.target.closest('.grip')))return;gy={el:li,box:li.parentElement,y:e.clientY,on:false,id:e.pointerId}});
 addEventListener('pointermove',e=>{if(!gy||e.pointerId!=gy.id)return;if(!gy.on){if(Math.abs(e.clientY-gy.y)<6)return;gy.on=true;gy.el.classList.add('lift');document.body.classList.add('drag')}
  e.preventDefault();const o=[...gy.box.children].filter(x=>x!=gy.el&&x.dataset.t),n=o.find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2}),w=n||(o.at(-1)?.nextElementSibling??null);if(gy.el.nextElementSibling!=w)gy.box.insertBefore(gy.el,w);
  if(e.clientY<50)scrollBy(0,-12);else if(e.clientY>innerHeight-50)scrollBy(0,12)});
 addEventListener('pointerup',()=>endY(true));addEventListener('pointercancel',()=>endY(false));addEventListener('keydown',e=>{if(e.key=='Escape')endY(false)});
 V.addEventListener('click',e=>{if(dragged&&e.target.closest('.mon li[data-t]')){e.stopImmediatePropagation();e.preventDefault();dragged=false}},true)}

/* 들어가기 */
const open_=()=>{document.body.classList.remove('lock');tab=first(location.hash.slice(1));draw()};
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
