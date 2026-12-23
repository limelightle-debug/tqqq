/* 半導体: the SOX index's tops and bottoms since 1994, and the weekly memory and GPU prices.
   Shown as a view of the SOX page (sox/). Self-contained: its own styles (scoped to #semi), words and charts.
   Data: data/sox_long.json (month-end closes, kept by the update workflow) and the paper's weekly spot prices
   (fear-index/data/semi/spot.csv on the same site). Both load the first time the view opens. */
(function(){
const W_=window, $=id=>document.getElementById(id);
const lang=()=>(typeof LANG!=="undefined"&&LANG==="en")?"en":"ja";
const T={
 ja:{soxLong:"SOX 天井と底",soxLongSub:"月末終値・対数",soxNote:"月末終値で、天井から20%以上下げたら天井、底から25%以上戻したら底と数える。最後の行は進行中",
  nandTitle:"NAND 512Gb TLC ウエハー",ddrTitle:"DDR4 8Gb 3200",spotSub:"スポット・ドル・週平均",gpuTitle:"GPU レンタル価格",gpuSub:"提示価格の中央値・ドル/時・週次",
  cyTop:"天井",cyBot:"底",cyFall:"下落",cyMonths:"期間",ongoing:"進行中",mo:n=>`${n}ヶ月`,
  spLast:"最新",sp4w:"4週前比",spHigh:"高値比",spSig:"シグナル",high:"高値",sigTop:"天井の可能性",sigBot:"底打ちの可能性",sigNone:"なし",
  gpuWeek:d=>`最新 ${d}の週`,upd:"更新",src:"出典：TrendForce（メモリ、毎週の平均、毎週木曜に更新）、GetDeploying（GPU、提供会社ごとの中央値、毎日更新、CC BY 4.0）",fail:"半導体価格を読み込めませんでした",loading:"読み込み中…"},
 en:{soxLong:"SOX tops and bottoms",soxLongSub:"month-end close · log",soxNote:"On month-end closes, a top counts once the index falls 20% from it, a bottom once it rises 25% from it. The last row is still going",
  nandTitle:"NAND 512Gb TLC wafer",ddrTitle:"DDR4 8Gb 3200",spotSub:"spot · USD · weekly average",gpuTitle:"GPU rental prices",gpuSub:"median asking price · USD/hour",
  cyTop:"Top",cyBot:"Bottom",cyFall:"Fall",cyMonths:"Months",ongoing:"ongoing",mo:n=>`${n} mo`,
  spLast:"Latest",sp4w:"vs 4 weeks ago",spHigh:"vs high",spSig:"Signal",high:"high",sigTop:"possible top",sigBot:"possible bottom",sigNone:"none",
  gpuWeek:d=>`Latest: week of ${d}`,upd:"updated",src:"Sources: TrendForce (memory, weekly average, updated Thursdays), GetDeploying (GPU, median of providers, updated daily, CC BY 4.0)",fail:"Could not load the chip prices",loading:"Loading…"}};
const tr=(k,...a)=>{const v=T[lang()][k]??T.ja[k];return typeof v==="function"?v(...a):v};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pct=v=>(v>0?"+":v<0?"−":"")+Math.abs(v*100).toFixed(1)+"%";
const cls=v=>v>0?"pos":v<0?"neg":"";
const fmtV=v=>v>=1000?Math.round(v).toLocaleString():v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2);
const tickFmt=v=>v>=1000?(v%1000?(v/1000).toFixed(1):v/1000)+"k":String(+v.toPrecision(3));
const ym=d=>lang()==="en"?d.replace("-","/"):`${+d.slice(0,4)}/${+d.slice(5,7)}`;
const day=d=>(lang()==="en"?`${+d.slice(5,7)}/${+d.slice(8,10)}`:`${+d.slice(5,7)}/${+d.slice(8,10)}`)+(d.slice(0,4)!==String(new Date().getFullYear())?` ’${d.slice(2,4)}`:"");
const monLab=t=>{const d=new Date(t);return d.getUTCMonth()===0?`’${String(d.getUTCFullYear()).slice(2)}`:(lang()==="en"?d.toLocaleString("en",{month:"short",timeZone:"UTC"}):`${d.getUTCMonth()+1}月`)};

const css=`
#semi{--sa:#f07aa8;--sb:#9a7fd6;--sc:#4fb35c}
#semi .panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px;min-width:0;margin-top:10px}
#semi .panel h2{margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:.04em;color:var(--ink2);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
#semi .panel h2 span{font-weight:400;color:var(--muted);letter-spacing:0}
#semi .rd{font-size:12px;color:var(--ink2);min-height:20px;margin:6px 2px 2px;display:flex;gap:14px;white-space:nowrap;font-variant-numeric:tabular-nums}
#semi .rd b{font-family:var(--f-tick);font-stretch:82%;color:var(--ink);font-size:13px}
#semi .ch{position:relative;touch-action:pan-y;user-select:none;-webkit-user-select:none}
#semi .ch svg{display:block;width:100%;height:auto;overflow:visible}
#semi .ax{font-family:var(--f-tick);font-stretch:82%;font-size:11px;fill:var(--muted)}
#semi .gr{stroke:var(--line);stroke-width:1}
#semi .xh{stroke:var(--ink2);stroke-width:1;stroke-dasharray:3 3}
#semi .facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden}
#semi .fact{background:var(--panel);padding:10px 12px;min-width:0}
#semi .fact .l{font-size:11.5px;color:var(--muted);letter-spacing:.03em}
#semi .fact .v{font-family:var(--f-tick);font-stretch:82%;font-weight:700;font-size:22px;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap}
#semi .fact .v.tx{font-family:var(--f-body);font-stretch:100%;font-size:17px;white-space:normal}
#semi .fact .s{font-size:11.5px;color:var(--ink2)}
#semi .lg{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--ink2);margin:2px 2px 6px}
#semi .lg i{display:inline-block;width:16px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px}
#semi table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
#semi th,#semi td{padding:7px 6px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}
#semi th{font-size:11.5px;font-weight:700;color:var(--muted)}
#semi th:first-child,#semi td:first-child{text-align:left}
#semi td{font-family:var(--f-tick);font-stretch:82%;font-size:14px;line-height:1.3}
#semi td small{font-size:11px;color:var(--muted)}
#semi .pos{color:var(--up)} #semi .neg{color:var(--down)}
#semi .upd{font-size:11.5px;color:var(--muted);margin:0 2px 2px}
#semi .note{font-size:11.5px;color:var(--muted);margin:8px 2px 0;line-height:1.7}`;

let S=null, loading=false; const sel={};
function shell(el){
  if(el.dataset.ready)return;el.dataset.ready="1";
  const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
  el.innerHTML=`
  <div class="panel"><h2><i class="h2t" data-s="soxLong"></i> <span data-s="soxLongSub"></span></h2>
    <div class="rd" id="sxrd"></div><div class="ch" id="sxch"></div>
    <div style="overflow-x:auto"><table id="sxtb"></table></div><div class="note" data-s="soxNote"></div></div>
  <div class="panel"><h2><i class="h2t" data-s="nandTitle"></i> <span data-s="spotSub"></span></h2>
    <div class="facts" id="nandf"></div><div class="rd" id="nandrd"></div><div class="ch" id="nandch"></div></div>
  <div class="panel"><h2><i class="h2t" data-s="ddrTitle"></i> <span data-s="spotSub"></span></h2>
    <div class="facts" id="ddrf"></div><div class="rd" id="ddrrd"></div><div class="ch" id="ddrch"></div></div>
  <div class="panel"><h2><i class="h2t" data-s="gpuTitle"></i> <span data-s="gpuSub"></span></h2>
    <div class="lg" id="gpulg"></div><div class="upd" id="gpuupd"></div><div class="rd" id="gpurd"></div><div class="ch" id="gpuch"></div><div class="note" data-s="src"></div></div>`;
  ["sxch","nandch","ddrch","gpuch"].forEach(touch);
  // a tap outside the charts clears the picks
  let out=null;
  document.addEventListener("pointerdown",e=>{out=e.target.closest("#semi .ch,button,a")?null:{x:e.clientX,y:e.clientY,id:e.pointerId}},true);
  document.addEventListener("pointerup",e=>{const o=out;out=null;if(!o||e.pointerId!==o.id||Math.hypot(e.clientX-o.x,e.clientY-o.y)>=10||!Object.keys(sel).length)return;Object.keys(sel).forEach(k=>delete sel[k]);if(!el.hidden)render()},true);
}
// tap picks the time, a sideways slide moves it, a vertical swipe scrolls the page
function touch(id){
  const el=$(id);let t=null;
  const at=e=>{const g=el._g,svg=el.querySelector("svg");if(!g||!svg)return;const r=svg.getBoundingClientRect();
    const f=Math.max(0,Math.min(1,((e.clientX-r.left)*(svg.viewBox.baseVal.width/r.width)-g.ML)/g.PW));sel[id]=g.t0+(g.t1-g.t0)*f;render()};
  el.addEventListener("pointerdown",e=>{if(e.target.closest(".hit"))t={x:e.clientX,y:e.clientY,id:e.pointerId,slide:false}});
  el.addEventListener("pointermove",e=>{
    if(e.pointerType==="mouse"&&!t){if(e.target.closest(".hit"))at(e);return}
    if(!t||e.pointerId!==t.id)return;const dx=e.clientX-t.x,dy=e.clientY-t.y;
    if(!t.slide&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy))t.slide=true;if(t.slide)at(e)});
  el.addEventListener("pointerup",e=>{if(t&&e.pointerId===t.id&&(t.slide||Math.hypot(e.clientX-t.x,e.clientY-t.y)<10))at(e);t=null});
  el.addEventListener("pointercancel",()=>{t=null});
}
async function load(){
  if(loading)return;loading=true;
  try{
    const [a,b,g]=await Promise.all([fetch("data/sox_long.json?ts="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null),
      fetch("../../fear-index/data/semi/spot.csv?ts="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").catch(()=>""),
      fetch("data/gpu.json?ts="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null)]);
    const spot={};
    b.split(/\r?\n/).slice(1).forEach(l=>{const [d,k,v]=l.split(",");if(!d||!k||isNaN(+v))return;(spot[k]=spot[k]||[]).push({t:Date.parse(d+"T00:00:00Z"),d,v:+v})});
    // GPU: GetDeploying's open dataset (data/gpu.json, refreshed by the update workflow) when it is there
    if(g&&g.series)[["H100","gpu_h100_usd_hr"],["H200","gpu_h200_usd_hr"],["B200","gpu_b200_usd_hr"]].forEach(([n,k])=>{
      const s=g.series[n];if(s&&s.length>=4)spot[k]=s.map(([d,v])=>({t:Date.parse(d+"T00:00:00Z"),d,v}))});
    Object.values(spot).forEach(a=>a.sort((x,y)=>x.t-y.t));
    // the price charts show the last two years
    // and share one time axis: two years back from the newest point of any series
    const end=Math.max(...Object.values(spot).map(a=>a[a.length-1].t)),from=end-731*864e5;
    Object.keys(spot).forEach(k=>{spot[k]=spot[k].filter(q=>q.t>=from)});
    var span=Object.keys(spot).length?[from,end]:null;
    const mon=(a&&a.monthly||[]).map(([m,c])=>{const y=Math.floor(m/100),mo=m%100;return{t:Date.UTC(y,mo-1,15),d:`${y}-${String(mo).padStart(2,"0")}`,v:c}});
    S={mon,spot,span,gpuAt:g&&g.updatedAt||null,ok:!!(mon.length||Object.keys(spot).length)};
  }finally{loading=false}
  render();
}
// cycles on month-end closes: a top is confirmed by a 20% fall from it (a bear market), a bottom by a 25% rise
function cycles(m){
  const out=[];let up=true,hi=0,lo=0;
  for(let i=1;i<m.length;i++){
    if(up){if(m[i].v>m[hi].v)hi=i;if(m[i].v<=m[hi].v*.8){out.push({top:hi});up=false;lo=i}}
    else{if(m[i].v<m[lo].v)lo=i;if(m[i].v>=m[lo].v*1.25){out[out.length-1].bot=lo;up=true;hi=i}}
  }
  if(!up){out[out.length-1].bot=lo;out[out.length-1].open=true}
  return out;
}
function logTicks([a,b]){
  for(const st of [[1,2,5],[1,1.5,2,3,5,7]]){const o=[];for(let e=Math.floor(Math.log10(a));e<=Math.ceil(Math.log10(b));e++)st.forEach(m=>{const v=+(m*10**e).toPrecision(3);if(v>=a&&v<=b)o.push(v)});if(o.length>=4)return o.slice(0,8)}
  return d3.scaleLinear().domain([a,b]).ticks(5);
}
function line(id,series,o){
  const el=$(id),all=series.flatMap(s=>s.pts);if(!all.length){el.innerHTML="";el._g=null;return null}
  const W=Math.max(300,el.clientWidth),H=Math.round(Math.min(o.log?300:240,W*(o.log?.7:.58)));
  const ML=6,MR=46,MT=o.log?18:10,MB=22,PW=W-ML-MR,PH=H-MT-MB;
  const t0=o.span?o.span[0]:d3.min(all,p=>p.t),t1=o.span?o.span[1]:d3.max(all,p=>p.t),x=d3.scaleUtc().domain([t0,t1]).range([ML,ML+PW]);
  const lo=d3.min(all,p=>p.v),hi=d3.max(all,p=>p.v);
  const y=o.log?d3.scaleLog().domain([lo*.85,hi*1.18]).range([MT+PH,MT]):d3.scaleLinear().domain([Math.max(0,lo-(hi-lo)*.12),hi+(hi-lo)*.12]).nice(4).range([MT+PH,MT]);
  let g="";(o.log?logTicks(y.domain()):y.ticks(4)).forEach(v=>{g+=`<line class="gr" x1="${ML}" x2="${ML+PW}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${ML+PW+6}" y="${y(v)+4}">${(o.pre||"")+tickFmt(v)}</text>`});
  const yrs=(t1-t0)/(365.25*864e5);
  if(yrs>3){const st=yrs>20?5:yrs>8?2:1;for(let yy=new Date(t0).getUTCFullYear()+1;yy<=new Date(t1).getUTCFullYear();yy++)if(yy%st===0)g+=`<text class="ax" x="${x(Date.UTC(yy,0,1))}" y="${H-6}" text-anchor="middle">’${String(yy).slice(2)}</text>`}
  else x.ticks(d3.utcMonth.every(W<420?2:1)).forEach(t=>{g+=`<text class="ax" x="${x(t)}" y="${H-6}" text-anchor="middle">${monLab(+t)}</text>`});
  let p="";[...series].reverse().forEach(s=>{let d="";s.pts.forEach(q=>{d+=(d?"L":"M")+x(q.t).toFixed(1)+" "+y(q.v).toFixed(1)});p+=`<path d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.w||1.8}" stroke-linejoin="round"/>`});
  let mk="";(o.marks||[]).forEach(m=>{const q=series[0].pts[m.i],xx=x(q.t),yy=y(q.v);
    mk+=m.top?`<path d="M${xx-5} ${yy-11}h10l-5 7z" fill="var(--down)"/>`:`<path d="M${xx-5} ${yy+11}h10l-5 -7z" fill="${m.open?"var(--muted)":"var(--up)"}"/>`});
  const st=sel[id];let xh="",pick=null;
  if(st!=null){pick=series.map(s=>s.pts.reduce((b,q)=>!b||Math.abs(q.t-st)<Math.abs(b.t-st)?q:b,null));const xs=x(pick[0].t);
    xh=`<line class="xh" x1="${xs}" x2="${xs}" y1="${MT}" y2="${MT+PH}"/>`+series.map((s,i)=>`<circle cx="${x(pick[i].t)}" cy="${y(pick[i].v)}" r="3.5" fill="${s.c}" stroke="var(--panel)" stroke-width="1.5"/>`).join("")}
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria||"")}">${g}${p}${mk}${xh}<rect class="hit" x="${ML}" y="${MT}" width="${PW}" height="${PH}" fill="transparent"/></svg>`;
  el._g={ML,PW,t0,t1};
  return pick||series.map(s=>s.pts[s.pts.length-1]);
}
// the same signals as the paper's monthly check: no new high for 4+ weeks and 5% below it (top);
// after a 10% fall, no new low for 4+ weeks and 5% above it (bottom)
function facts(a){
  const n=a.length,last=a[n-1];let hi=0,lo=0;a.forEach((q,i)=>{if(q.v>=a[hi].v)hi=i;if(q.v<=a[lo].v)lo=i});
  const ago=a.filter(q=>q.t<=last.t-27*864e5).pop(),wk=(p,q)=>(q.t-p.t)/(7*864e5);
  let sig="sigNone";
  if(wk(a[hi],last)>=4&&last.v<=a[hi].v*.95)sig="sigTop";
  const hb=a.slice(0,lo+1).reduce((m,q)=>Math.max(m,q.v),0);
  if(a[lo].v<=hb*.9&&wk(a[lo],last)>=4&&last.v>=a[lo].v*1.05)sig="sigBot";
  return{last,ch4:ago?last.v/ago.v-1:null,fromHi:last.v/a[hi].v-1,hi:a[hi],sig};
}
function spot(key,id,title){
  const a=S.spot[key]||[];if(!a.length){$(id+"f").innerHTML=$(id+"rd").innerHTML=$(id+"ch").innerHTML="";return}
  const f=facts(a);
  $(id+"f").innerHTML=`<div class="fact"><div class="l">${tr("spLast")}</div><div class="v">$${fmtV(f.last.v)}</div><div class="s">${day(f.last.d)}</div></div>
   <div class="fact"><div class="l">${tr("sp4w")}</div><div class="v ${f.ch4==null?"":cls(f.ch4)}">${f.ch4==null?"—":pct(f.ch4)}</div></div>
   <div class="fact"><div class="l">${tr("spHigh")}</div><div class="v ${cls(f.fromHi)}">${pct(f.fromHi)}</div><div class="s">$${fmtV(f.hi.v)}（${day(f.hi.d)}）</div></div>`;
  const pk=line(id+"ch",[{c:"var(--sa)",pts:a,w:2}],{pre:"$",span:S.span,aria:tr(title)});
  $(id+"rd").innerHTML=`<b>${day(pk[0].d)}</b><span>$<b>${fmtV(pk[0].v)}</b></span>`;
}
function render(){
  const el=$("semi");if(!el||el.hidden)return;shell(el);
  el.querySelectorAll("[data-s]").forEach(n=>n.textContent=tr(n.dataset.s));
  if(!S){$("sxrd").textContent=tr("loading");load();return}
  if(!S.ok){$("sxrd").textContent=tr("fail");return}
  const m=S.mon;
  if(m.length){
    const cy=cycles(m),marks=[];cy.forEach(c=>{marks.push({i:c.top,top:true});if(c.bot!=null)marks.push({i:c.bot,open:c.open})});
    const pk=line("sxch",[{c:"var(--sa)",pts:m,w:1.8}],{log:true,marks,aria:tr("soxLong")});
    $("sxrd").innerHTML=`<b>${ym(pk[0].d)}</b><span>SOX <b>${fmtV(pk[0].v)}</b></span>`;
    const md=(a,b)=>(+m[b].d.slice(0,4)-+m[a].d.slice(0,4))*12+(+m[b].d.slice(5,7)-+m[a].d.slice(5,7));
    $("sxtb").innerHTML=`<thead><tr><th>${tr("cyTop")}</th><th>${tr("cyBot")}</th><th>${tr("cyFall")}</th><th>${tr("cyMonths")}</th></tr></thead><tbody>`+
      cy.map(c=>{const t=m[c.top],b=m[c.bot];return`<tr><td>${ym(t.d)}<br><small>${fmtV(t.v)}</small></td><td>${ym(b.d)}<br><small>${c.open?tr("ongoing"):fmtV(b.v)}</small></td><td class="neg">${pct(b.v/t.v-1)}</td><td>${tr("mo",md(c.top,c.bot))}</td></tr>`}).reverse().join("")+"</tbody>";
  }
  spot("nand_512gb_tlc_wafer_spot","nand","nandTitle");spot("ddr4_8gb_1gx8_3200_spot","ddr","ddrTitle");
  const G=[["H100","gpu_h100_usd_hr","var(--sa)"],["H200","gpu_h200_usd_hr","var(--sb)"],["B200","gpu_b200_usd_hr","var(--sc)"]].filter(g=>S.spot[g[1]]);
  {const last=G.length?S.spot[G[0][1]].slice(-1)[0]:null;let at="";
   if(S.gpuAt){const t=new Date(S.gpuAt);at=new Intl.DateTimeFormat(lang()==="en"?"en-US":"ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(t)}
   $("gpuupd").textContent=last?tr("gpuWeek",day(last.d))+(at?`　${tr("upd")} ${at}`:""):""}
  $("gpulg").innerHTML=G.map(([n,,c])=>`<span><i style="background:${c}"></i>${n}</span>`).join("");
  if(G.length){const pk=line("gpuch",G.map(([,k,c])=>({c,pts:S.spot[k]})),{pre:"$",span:S.span,aria:tr("gpuTitle")});
    $("gpurd").innerHTML=`<b>${day(pk[0].d)}</b>`+G.map(([n],i)=>`<span>${n} $<b>${pk[i].v.toFixed(2)}</b></span>`).join("")}
}
let rt;W_.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(render,120)});
W_.Semi={render};
})();
