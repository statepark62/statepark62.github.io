const DEFAULT_URL = "https://script.google.com/macros/s/AKfycbw6VgzlzLOKbKPACVmPXOx5mBHmkdErWz6RGsCdJSye7tNsH7-Hh5zPP9uE970zZMSD/exec"; // 따옴표 안에 …/exec 주소를 넣으면 기기마다 입력하지 않아도 됨
const EXAM = "2027-07-04"; // 예상일. 공식 공고 후 확인
const $ = s => document.querySelector(s);
// 같은 주소(statepark62.github.io)의 다른 앱과 저장 키가 겹치지 않도록 n1: 접두어를 붙임
const load = (k,d) => { try { return JSON.parse(localStorage.getItem("n1:"+k)) ?? d; } catch { return d; } };
const save = (k,v) => { try { localStorage.setItem("n1:"+k, JSON.stringify(v)); } catch {} };
const day = (n=0) => { const d=new Date(); d.setDate(d.getDate()+n); return d.toLocaleDateString("sv-SE"); };
// 시트에서 온 글은 <u> 밑줄만 허용
const esc = s => String(s ?? "").replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))
  .replace(/&lt;(\/?)u&gt;/g,"<$1u>");
const ja = s => esc(s).replace(/\{([^{}|]+)\|([^{}|]+)\}/g,"<ruby>$1<rt>$2</rt></ruby>");
// 대본은 화자(男・女)가 바뀔 때마다 줄을 나눠 보여 줌
const turns = s => String(s ?? "").split(/\s*(?=[男女][:：])/).filter(x=>x.trim()).map(l=>`<div class="turn">${ja(l).replace(/^([男女])[:：]/,"<b>$1</b>：")}</div>`).join("");
const plain = s => String(s ?? "").replace(/\{([^{}|]+)\|[^{}|]+\}/g,"$1");
let furi = load("furi",true) !== false; document.body.classList.toggle("nofuri",!furi);
let replays = load("replays",{});
let wrong = load("wrong",{}), log = load("log",{}), marks = load("marks",{}), today = null, tab = "today", note = "", making = false;

const valid = s => s && Array.isArray(s.items) && s.items.length && s.items.every(i =>
  i.id && i.q && Array.isArray(i.opts) && i.opts.length===4 && Number.isInteger(i.a) && i.a>=0 && i.a<4);

// 메일 링크(?d=날짜)로 들어오면 그날 세트를 연다
const want = (/^\d{4}-\d{2}-\d{2}$/.test(new URLSearchParams(location.search).get("d")||"") ? new URLSearchParams(location.search).get("d") : day());
async function loadToday(){
  const url = (load("url","") || DEFAULT_URL);
  today = SEED; note = "샘플 문제입니다. '설정'에서 시트를 연결하면 매일 새 문제가 나옵니다.";
  const key = load("key","");
  if(url && !key) note = "샘플 문제입니다. '설정'에서 비밀번호를 저장하면 새 문제를 불러옵니다.";
  if(url && key){
    try{
      const s = await (await fetch(url,{method:"POST",body:JSON.stringify({action:"get",key,date:want})})).json();
      if(!valid(s)) throw new Error(s.error || "문제 형식 오류");
      today = s; note = s.date===want ? "" : `${want} 문제가 아직 없어 ${s.date} 세트를 보여 드립니다.`;
      save("cache",s);
    }catch(e){
      const c = load("cache",null); if(valid(c)) today = c;
      note = "불러오기 실패: " + e.message + (c ? " (저장해 둔 문제를 표시합니다)" : " (샘플을 표시합니다)");
    }
  }
  render();
}

function record(item, ok, isReview, replay){
  if(replay) return; // 다시 풀기는 기록에 넣지 않음
  const t = log[day()] ||= {n:0,ok:0,type:{}};
  t.n++; if(ok) t.ok++;
  const k = t.type[item.type] ||= [0,0]; k[1]++; if(ok) k[0]++;
  if(item.sub){ const s = (t.sub ||= {})[item.type+" / "+item.sub] ||= [0,0]; s[1]++; if(ok) s[0]++; }
  const w = wrong[item.id], gap=[1,3,7];
  if(!ok) wrong[item.id] = {item,step:0,due:day(1)};
  else if(w && isReview){
    w.step++;
    if(w.step>=gap.length) delete wrong[item.id]; else w.due = day(gap[w.step]);
  }
  save("log",log); save("wrong",wrong); badge();
}

const SECTIONS = {어휘:"文字・語彙", 문법:"文法", 독해:"読解", 청해:"聴解"};
const NUM = ["1","2","3","4"];
const TYPES = {어휘:["한자 읽기","문맥 규정","유의 표현","용법"],문법:["문법 형식 판단","문장 만들기","글의 문법"],독해:["단문","중문","장문","통합 이해","주장 이해","정보 검색"],청해:["과제 이해","포인트 이해","개요 이해","즉시 응답","통합 이해"]};

// 같은 문제는 언제 열어도 같은 보기 순서
function shuffled(seed){
  let h=2166136261; for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  const o=[0,1,2,3];
  for(let i=3;i>0;i--){ h=(Math.imul(h,1664525)+1013904223)>>>0; const j=(h>>>16)%(i+1); [o[i],o[j]]=[o[j],o[i]]; }
  return o;
}

function quiz(items, title, date, isReview, roundArg, opt={}){
  const round = isReview ? (roundArg||0) : (replays[date]||0);
  const el=document.createElement("div");
  el.innerHTML=`<div class="meta">${esc(title)} · ${esc(date)} · ${items.length}문항</div>
    <div class="list"></div><div class="row submit"></div>`;
  const cols=el.querySelector(".list"), foot=el.querySelector(".submit");
  // 복습은 날마다 새로 풂. 오늘 문제의 표시는 저장해 둠
  const store = isReview ? {} : marks; // opt.bank: 은행 연습은 기록에 넣지 않음
  const key = i => `${date}|${i.id}|${i.q}`;
  const rows=[]; let n=0;
  Object.keys(SECTIONS).forEach((t,k)=>{
    const list=items.filter(i=>i.type===t); if(!list.length) return;
    cols.insertAdjacentHTML("beforeend",`<h2>問題${k+1}　${SECTIONS[t]}</h2>`);
    list.forEach(item=>{
      const q=document.createElement("div"); q.className="q"; const no=++n;
      const len=Math.max(...item.opts.map(o=>String(o).length));
      q.innerHTML=`${item.sub?`<div class="stag">${esc(item.sub)}</div>`:""}${item.passage?`<div class="passage" lang="ja">${ja(item.passage)}</div>`:""}
        <p class="stem"><span class="no">${no}.</span><span>${ja(item.q)}
        ${item.audio?`<button class="play">▶ 듣기</button>`:""}</span></p>
        <div class="opts ${len<=4?"c4":len<=12?"c2":""}" lang="ja"></div><div class="res"></div>`;
      const box=q.querySelector(".opts");
      const order=shuffled(key(item)+"|"+round);
      order.forEach((i,j)=>{
        const b=document.createElement("button"); b.innerHTML=`<i>${NUM[j]}</i><span>${ja(item.opts[i])}</span>`;
        b.onclick=()=>{ // 같은 답을 다시 누르면 선택 취소
          if(store[key(item)]?.pick===i) delete store[key(item)]; else store[key(item)]={pick:i}; if(!isReview) save("marks",marks); paint(); };
        box.append(b);
      });
      const paint=()=>{
        const m=store[key(item)];
        [...box.children].forEach((b,j)=>{
          const i=order[j]; b.disabled=!!m?.done;
          b.classList.toggle("sel",!m?.done && m?.pick===i);
          b.classList.toggle("ok",!!m?.done && i===item.a);
          b.classList.toggle("ng",!!m?.done && i!==item.a && m.pick===i);
          b.setAttribute("aria-pressed", m?.pick===i);
        });
        const res=q.querySelector(".res");
        if(m?.done && !res.innerHTML){
          // 보기마다 맞는 이유, 틀린 이유 (화면에 보이는 번호 순서)
          const why = Array.isArray(item.why) ? `<ul>${order.map((i,j)=>
            `<li class="${i===item.a?"ok":m.pick===i?"ng":""}"><b>${NUM[j]}. <span lang="ja">${ja(item.opts[i])}</span></b>
             ${i===item.a?"⭕ 정답":"✕ 오답"}${m.pick===i?" (내 답)":""}<br>${ja(item.why[i])}${item.words?.[i]?`<br><span class="words">📖 ${ja(item.words[i])}</span>`:""}</li>`).join("")}</ul>` : "";
          res.innerHTML=`<details open><summary>${m.pick===item.a?"⭕ 맞았습니다":m.pick<0?"풀지 않았습니다":"❌ 틀렸습니다"} · 해설</summary>
            <p>${ja(item.ex)}</p>${why}
            ${item.audio?`<div class="script" lang="ja">${turns(item.audio)}</div>`:""}<button class="rep">문제 오류 신고</button></details>`;
          res.querySelector(".rep").onclick=e=>report(item,e.target);
        }
      };
      const p=q.querySelector(".play");
      if(p) p.onclick=()=>{ if(!window.speechSynthesis) return alert("이 브라우저는 음성합성을 지원하지 않습니다.");
        speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(plain(item.audio)); u.lang="ja-JP";
        const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith("ja")); if(v) u.voice=v; speechSynthesis.speak(u); };
      rows.push({item,paint}); cols.append(q); paint();
    });
  });
  const status=()=>{
    const ms=rows.map(r=>[r.item,store[key(r.item)]]);
    if(ms.every(([,m])=>m?.done)){
      const ok=ms.filter(([i,m])=>m.pick===i.a).length;
      foot.innerHTML=`<div class="score">${ok} / ${rows.length} 정답</div><button class="fold">해설 모두 접기</button><button class="redo">새로고침 (다시 풀기)</button>`;
      foot.querySelector(".redo").onclick=()=>{
        if(!confirm("답을 지우고 이 문제들을 다시 풉니다. (다시 푼 결과는 기록에 넣지 않습니다.)")) return;
        const nr=round+1;
        if(!isReview){ rows.forEach(r=>delete marks[key(r.item)]); replays[date]=nr; save("marks",marks); save("replays",replays); }
        const nx=quiz(items,title,date,isReview,nr,opt); el.replaceWith(nx); nx.scrollIntoView(); };
      foot.querySelector(".fold").onclick=e=>{ const d=[...el.querySelectorAll(".res details")], open=!d.some(x=>x.open);
        d.forEach(x=>x.open=open); e.target.textContent=open?"해설 모두 접기":"해설 모두 펼치기"; };
    } else {
      foot.innerHTML=`<button class="on">채점하기</button>`;
      foot.firstChild.onclick=()=>{
        const todo=rows.filter(r=>!store[key(r.item)]?.done);
        const blank=todo.filter(r=>store[key(r.item)]?.pick===undefined).length;
        if(blank && !confirm(`풀지 않은 문제가 ${blank}개 있습니다. 오답으로 처리하고 채점할까요?`)) return;
        todo.forEach(r=>{ const m=store[key(r.item)] ||= {pick:-1}; m.done=true;
          record(r.item, m.pick===r.item.a, isReview, round>0||opt.bank); r.paint(); });
        if(!isReview) save("marks",marks);
        status();
      };
    }
  };
  status();
  return el;
}

// 앱에서 문제 만들기 (몇 분 걸릴 수 있음)
async function make(force){
  if(force && !confirm("오늘 문제를 새로 만들까요? 지금 문제는 새 문제로 바뀌고, API 사용료가 발생합니다.")) return;
  making=true; note="문제를 만드는 중입니다. 몇 분 걸릴 수 있으니 화면을 닫지 마세요."; render();
  try{
    const url=load("url","") || DEFAULT_URL;
    const s=await (await fetch(url,{method:"POST",body:JSON.stringify({action:"make",key:load("key",""),force})})).json();
    if(!valid(s)) throw new Error(s.error || "문제 형식 오류");
    today=s; save("cache",s); note="새 문제를 만들었습니다.";
  }catch(e){
    note="만들기 결과를 받지 못했습니다: "+e.message+" (몇 분 뒤 새로고침해 확인하세요)";
  }
  making=false; render();
}

// 문제 은행: 영역별 시트에 쌓인 문제를 골라 풀기 (기록 점수에는 넣지 않음)
let B = {area:"",sub:"",mailed:false,all:null,pick:null,round:0,msg:"",busy:false};
async function loadBank(){
  const url=load("url","") || DEFAULT_URL, key=load("key","");
  B.busy=true; B.msg="불러오는 중…"; B.pick=null; render();
  try{
    const r=await (await fetch(url,{method:"POST",body:JSON.stringify({action:"bank",key,area:B.area,sub:B.sub})})).json();
    if(!Array.isArray(r.items)) throw new Error(r.error||"형식 오류");
    B.all=r.items.filter(i=>valid({items:[i]})); B.msg="";
  }catch(e){ B.all=null; B.msg="불러오기 실패: "+e.message; }
  B.busy=false; render();
}
function bankView(v){
  const key=load("key","");
  if(!key){ v.innerHTML=`<div class="card">'설정'에서 비밀번호를 저장하면 쌓인 문제를 불러올 수 있습니다.</div>`; return; }
  const subs=B.area?TYPES[B.area]:[];
  const box=document.createElement("div"); box.className="card";
  box.innerHTML=`<h2>문제 은행</h2><div class="fl">
    <select id="ba"><option value="">전체 영역</option>${Object.keys(TYPES).map(a=>`<option ${a===B.area?"selected":""}>${a}</option>`).join("")}</select>
    <select id="bs" ${B.area?"":"disabled"}><option value="">전체 소영역</option>${subs.map(s=>`<option ${s===B.sub?"selected":""}>${s}</option>`).join("")}</select>
    <label><input type="checkbox" id="bm" ${B.mailed?"checked":""} style="width:auto"> 메일로 보낸 문제만</label>
    <span class="row"><button id="bl" ${B.busy?"disabled":""}>불러오기</button></span></div>
    <p class="small">${esc(B.msg)}${B.all?`${B.all.length}문항 (최근 400문항까지)`:""}</p>`;
  v.append(box);
  box.querySelector("#ba").onchange=e=>{B.area=e.target.value;B.sub="";B.all=null;B.pick=null;render();};
  box.querySelector("#bs").onchange=e=>{B.sub=e.target.value;B.all=null;B.pick=null;render();};
  box.querySelector("#bm").onchange=e=>{B.mailed=e.target.checked;B.pick=null;render();};
  box.querySelector("#bl").onclick=loadBank;
  if(!B.all) return;
  const pool=B.all.filter(i=>!B.mailed||i.mailed);
  const draw=(rand)=>{ const l=rand?[...pool].sort(()=>Math.random()-.5):pool; B.pick=l.slice(0,10); B.round++; render(); };
  const row=document.createElement("div"); row.className="row";
  row.innerHTML=pool.length?`<button id="r">무작위 10문제</button><button id="n">최신 10문제</button>`:`<span class="small">조건에 맞는 문제가 없습니다.</span>`;
  v.append(row);
  if(pool.length){ row.querySelector("#r").onclick=()=>draw(true); row.querySelector("#n").onclick=()=>draw(false); }
  if(B.pick) v.append(quiz(B.pick,"문제 은행","연습",true,B.round,{bank:true}));
}

async function report(item, btn){
  const url=(load("url","") || DEFAULT_URL); if(!url) return alert("시트를 연결한 뒤 신고할 수 있습니다.");
  btn.disabled=true;
  try{
    const r = await (await fetch(url,{method:"POST",body:JSON.stringify({action:"report",key:load("key",""),id:item.id,q:item.q})})).json();
    if(!r.ok) throw 0; btn.textContent="신고했습니다";
  }catch{ btn.disabled=false; btn.textContent="전송 실패, 다시 누르기"; }
}

const dueList = () => Object.values(wrong).filter(w=>w.due<=day());
const badge = () => $("#due").textContent = dueList().length ? `(${dueList().length})` : "";

function render(){
  const v=$("#view"); v.innerHTML=""; badge();
  if(tab==="today"){
    if(note) v.innerHTML=`<p class="small">${esc(note)}</p>`;
    if(load("key","")){
      const has=today.date===day();
      const row=document.createElement("div"); row.className="row";
      row.innerHTML=`<button ${making?"disabled":""}>${making?"만드는 중…":has?"오늘 문제 다시 만들기":"오늘 문제 만들기"}</button>`;
      row.firstChild.onclick=()=>make(has);
      v.append(row);
    }
    v.append(quiz(today.items,"오늘의 문제",today.date==="sample"?"샘플":today.date,false));
  } else if(tab==="bank"){
    bankView(v);
  } else if(tab==="review"){
    const list=dueList();
    if(!list.length) v.innerHTML=`<div class="card">오늘 복습할 문제가 없습니다.<br><span class="small">틀린 문제는 다음 날부터 1·3·7일 간격으로 나옵니다.</span></div>`;
    else v.append(quiz(list.map(w=>w.item),"복습",day(),true));
  } else if(tab==="stats"){
    const days=Object.keys(log).sort().reverse();
    const agg={}; days.forEach(d=>Object.entries(log[d].sub||{}).forEach(([k,[o,n]])=>{ const s=agg[k]||=[0,0]; s[0]+=o; s[1]+=n; }));
    const subHtml=Object.keys(agg).length?`<details class="card"><summary>소영역별 정답률 (누적)</summary>${Object.entries(agg).sort((x,y)=>x[1][0]/x[1][1]-y[1][0]/y[1][1]).map(([k,[o,n]])=>`<div>${esc(k)} ${o}/${n} (${Math.round(o/n*100)}%)</div>`).join("")}<p class="small">정답률이 낮은 순서입니다. 은행 연습은 포함하지 않습니다.</p></details>`:"";
    v.innerHTML = subHtml + (days.length ? days.map((d,i)=>`<details class="card" ${i?"":"open"}><summary>${d} : ${log[d].ok}/${log[d].n}</summary>
      ${Object.entries(log[d].type).map(([t,[o,n]])=>`<div>${esc(t)} ${o}/${n}</div>`).join("")}</details>`).join("")
      : `<div class="card">아직 기록이 없습니다.</div>`);
  } else {
    v.innerHTML=`<div class="card"><h2>시트 연결</h2><p>Apps Script 웹 앱 주소(…/exec)</p>
      <input id="url" value="${esc((load("url","") || DEFAULT_URL))}"><p>비밀번호 (스크립트 속성 APP_PASSWORD와 같은 값)</p>
      <input id="key" type="password" autocomplete="current-password" value="${esc(load("key",""))}"><div class="row"><button id="ok">저장</button></div>
      <p class="small">기록과 오답은 이 기기의 브라우저에만 저장됩니다.</p></div>`;
    $("#ok").onclick=()=>{ const u=$("#url").value.trim();
      if(u && !u.startsWith("https://script.google.com/")) return alert("https://script.google.com/ 으로 시작해야 합니다.");
      save("url",u===DEFAULT_URL?"":u); save("key",$("#key").value.trim()); go("today"); loadToday(); };
  }
}
function go(t){ tab=t; document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t)); render(); }
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>go(b.dataset.tab));
const left=Math.round((new Date(EXAM)-new Date(day()))/864e5);
const fb=$("#furi"); const fl=()=>fb.textContent="후리가나 "+(furi?"켜짐":"꺼짐");
fl(); fb.onclick=()=>{ furi=!furi; save("furi",furi); document.body.classList.toggle("nofuri",!furi); fl(); };
$("#dday").textContent = left>=0 ? `2027년 7월 시험(예상 7/4)까지 D-${left}` : "";
loadToday();
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
