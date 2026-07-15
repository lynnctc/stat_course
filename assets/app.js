/* ============================================================
   Shared interactive components — Statistical Analysis course site
   All components are vanilla JS, no dependencies.
   ============================================================ */
"use strict";

/* ---------- utils ---------- */
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }

/* ============================================================
   Stepper framework (used by every step simulator)
   cfg = {steps, render(step,i), prev,next,play,reset,no}  (element ids)
   ============================================================ */
function makeStepper(cfg){
  let i = 0, timer = null;
  const total = cfg.steps.length;
  const $ = id => document.getElementById(id);
  const btnPrev = $(cfg.prev), btnNext = $(cfg.next), btnPlay = $(cfg.play), btnReset = $(cfg.reset), no = $(cfg.no);
  function stopPlay(){
    if(timer){ clearInterval(timer); timer = null; if(btnPlay) btnPlay.textContent = "▶ Auto-play"; }
  }
  function render(){
    cfg.render(cfg.steps[i], i);
    no.textContent = (i+1) + " / " + total;
    btnPrev.disabled = (i===0);
    btnNext.disabled = (i===total-1);
    if(i===total-1) stopPlay();
  }
  btnNext.addEventListener("click", ()=>{ stopPlay(); if(i<total-1){i++; render();} });
  btnPrev.addEventListener("click", ()=>{ stopPlay(); if(i>0){i--; render();} });
  btnReset.addEventListener("click", ()=>{ stopPlay(); i=0; render(); });
  if(btnPlay) btnPlay.addEventListener("click", ()=>{
    if(timer){ stopPlay(); return; }
    if(i===total-1){ i=0; render(); }
    btnPlay.textContent = "⏸ Pause";
    timer = setInterval(()=>{ if(i<total-1){ i++; render(); } else stopPlay(); }, 2100);
  });
  render();
}

/* ============================================================
   Quiz engine (bilingual)
   initQuiz(containerId, questions, scoreIds?)
   question = { en, zh, code?, opts:[string], ans:index, exp_en, exp_zh }
   scoreIds = { stat, fill, msg }   (optional sticky scorebar)
   ============================================================ */
function initQuiz(containerId, QS, scoreIds){
  const box = document.getElementById(containerId);
  let answered = 0, correct = 0;
  const stat = scoreIds ? document.getElementById(scoreIds.stat) : null;
  const fill = scoreIds ? document.getElementById(scoreIds.fill) : null;
  const msg  = scoreIds ? document.getElementById(scoreIds.msg)  : null;

  QS.forEach((item, qi)=>{
    const div = document.createElement("div");
    div.className = "q";
    let h = '<div class="q-head"><span class="q-no">Q'+(qi+1)+'</span><div>'
          + '<p class="q-text">'+item.en+'</p>'
          + (item.zh ? '<p class="q-zh">'+item.zh+'</p>' : '')
          + '</div></div>';
    if(item.code) h += '<pre class="code">'+esc(item.code)+'</pre>';
    h += '<ul class="opts">' + item.opts.map((o,oi)=>
      '<li><button class="opt" data-o="'+oi+'"><span class="mono">'+String.fromCharCode(65+oi)+'.</span> '+o+'</button></li>'
    ).join("") + '</ul><div class="explain"></div>';
    div.innerHTML = h;
    box.appendChild(div);

    const btns = div.querySelectorAll(".opt");
    const ex = div.querySelector(".explain");
    btns.forEach(b=>{
      b.addEventListener("click", ()=>{
        const pick = +b.dataset.o;
        btns.forEach(x=>x.disabled = true);
        btns[item.ans].classList.add("correct");
        const isRight = pick === item.ans;
        if(!isRight) b.classList.add("wrong");
        ex.innerHTML = (isRight ? "<b>Correct!</b> " : "<b>Not quite.</b> ") + item.exp_en
                     + (item.exp_zh ? '<span class="zh">'+(isRight?"答對了！":"再想想。")+" "+item.exp_zh+'</span>' : '');
        ex.classList.add("show");
        answered++; if(isRight) correct++;
        if(stat){
          stat.textContent = "Answered "+answered+" / "+QS.length+" (correct "+correct+")";
          fill.style.width = (answered / QS.length * 100) + "%";
          if(answered === QS.length && msg){
            const pct = correct / QS.length;
            msg.textContent = pct === 1
              ? "Perfect score! 全對，你已掌握本單元內容 🎓"
              : pct >= 0.66
              ? "Nice work — review the sections for the ones you missed. 不錯！建議回頭複習答錯題對應的小節。"
              : "Consider re-reading this unit before the homework. 建議寫作業前把本單元再讀一遍。";
          }
        }
      });
    });
  });
}

/* ============================================================
   Checkpoint — single inline question (bilingual)
   initCheckpoint(containerId, item)   item = same shape as quiz question
   ============================================================ */
function initCheckpoint(containerId, item){
  const div = document.getElementById(containerId);
  div.classList.add("checkpoint");
  let h = '<span class="cp-tag">Checkpoint</span>'
        + '<p class="q-text">'+item.en+'</p>'
        + (item.zh ? '<p class="q-zh">'+item.zh+'</p>' : '');
  if(item.code) h += '<pre class="code">'+esc(item.code)+'</pre>';
  h += '<ul class="opts">' + item.opts.map((o,oi)=>
    '<li><button class="opt" data-o="'+oi+'"><span class="mono">'+String.fromCharCode(65+oi)+'.</span> '+o+'</button></li>'
  ).join("") + '</ul><div class="explain"></div>';
  div.innerHTML = h;
  const btns = div.querySelectorAll(".opt");
  const ex = div.querySelector(".explain");
  btns.forEach(b=>{
    b.addEventListener("click", ()=>{
      btns.forEach(x=>x.disabled = true);
      btns[item.ans].classList.add("correct");
      if(+b.dataset.o !== item.ans) b.classList.add("wrong");
      ex.innerHTML = (+b.dataset.o===item.ans ? "<b>Correct!</b> " : "<b>Not quite.</b> ") + item.exp_en
                   + (item.exp_zh ? '<span class="zh">'+item.exp_zh+'</span>' : '');
      ex.classList.add("show");
    });
  });
}

/* ============================================================
   Code inspector: clickable .tok spans inside a <pre>
   initInspector(codeElId, noteElId, defaultHTML?)
   Each .tok carries data-note (HTML, may contain .zh spans)
   ============================================================ */
function initInspector(codeElId, noteElId, defaultHTML){
  const note = document.getElementById(noteElId);
  const toks = document.querySelectorAll("#"+codeElId+" .tok");
  if(defaultHTML) note.innerHTML = defaultHTML;
  toks.forEach(t=>{
    t.setAttribute("tabindex","0");
    t.setAttribute("role","button");
    function show(){
      toks.forEach(x=>x.classList.remove("on"));
      t.classList.add("on");
      note.innerHTML = t.dataset.note;
    }
    t.addEventListener("click", show);
    t.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); show(); } });
  });
}

/* ============================================================
   Accordions:  <div class="acc"><button class="acc-h">…</button><div class="acc-b">…</div></div>
   NOTE: auto-initialised once on DOMContentLoaded — do NOT call again per page.
   ============================================================ */
function initAccordions(root){
  (root||document).querySelectorAll(".acc > .acc-h").forEach(h=>{
    h.addEventListener("click", ()=> h.parentElement.classList.toggle("open"));
  });
}

/* ============================================================
   Tabs:  container has .tabs (buttons .tab data-pane=id) + .tabpanes (.tabpane ids)
   ============================================================ */
function initTabs(tabsElId){
  const tabs = document.querySelectorAll("#"+tabsElId+" .tab");
  tabs.forEach(t=>{
    t.addEventListener("click", ()=>{
      tabs.forEach(x=>x.classList.remove("sel"));
      t.classList.add("sel");
      const paneIds = Array.from(tabs).map(x=>x.dataset.pane);
      paneIds.forEach(pid=>{
        const p = document.getElementById(pid);
        if(p) p.classList.toggle("sel", pid === t.dataset.pane);
      });
    });
  });
}

/* ============================================================
   Timeline: .tl-item click to expand
   ============================================================ */
function initTimeline(rootId){
  document.querySelectorAll("#"+rootId+" .tl-item").forEach(it=>{
    it.addEventListener("click", ()=> it.classList.toggle("open"));
    it.setAttribute("tabindex","0");
    it.addEventListener("keydown", e=>{ if(e.key==="Enter"){ it.classList.toggle("open"); } });
  });
}

/* ============================================================
   Picker panels (decision tree / flowchart): buttons with data-note → detail box
   initPicker(btnSelector, detailElId, defaultHTML?)
   ============================================================ */
function initPicker(btnSelector, detailElId, defaultHTML){
  const btns = document.querySelectorAll(btnSelector);
  const det = document.getElementById(detailElId);
  if(defaultHTML) det.innerHTML = defaultHTML;
  btns.forEach(b=>{
    b.addEventListener("click", ()=>{
      btns.forEach(x=>x.classList.remove("sel"));
      b.classList.add("sel");
      det.innerHTML = b.dataset.note;
    });
  });
}

/* ============================================================
   Statistical distribution functions (for calculators)
   Accuracy ≈ 1e-8 — plenty for teaching widgets.
   ============================================================ */

/* log-gamma (Lanczos) */
function lnGamma(x){
  const g = [676.5203681218851,-1259.1392167224028,771.32342877765313,
             -176.61502916214059,12.507343278686905,-0.13857109526572012,
             9.9843695780195716e-6,1.5056327351493116e-7];
  if(x < 0.5) return Math.log(Math.PI/Math.sin(Math.PI*x)) - lnGamma(1-x);
  x -= 1;
  let a = 0.99999999999980993;
  const t = x + 7.5;
  for(let i=0;i<8;i++) a += g[i]/(x+i+1);
  return 0.5*Math.log(2*Math.PI) + (x+0.5)*Math.log(t) - t + Math.log(a);
}

/* regularized incomplete gamma P(a,x) — series + continued fraction */
function gammaP(a, x){
  if(x <= 0) return 0;
  if(x < a + 1){
    let sum = 1/a, term = sum;
    for(let n=1;n<300;n++){
      term *= x/(a+n); sum += term;
      if(Math.abs(term) < Math.abs(sum)*1e-12) break;
    }
    return sum * Math.exp(-x + a*Math.log(x) - lnGamma(a));
  }else{
    let b = x + 1 - a, c = 1e300, d = 1/b, h = d;
    for(let i=1;i<300;i++){
      const an = -i*(i-a);
      b += 2; d = an*d + b; if(Math.abs(d)<1e-300) d = 1e-300;
      c = b + an/c;         if(Math.abs(c)<1e-300) c = 1e-300;
      d = 1/d; const del = d*c; h *= del;
      if(Math.abs(del-1) < 1e-12) break;
    }
    return 1 - Math.exp(-x + a*Math.log(x) - lnGamma(a)) * h;
  }
}

/* regularized incomplete beta I_x(a,b) */
function betaInc(x, a, b){
  if(x <= 0) return 0;
  if(x >= 1) return 1;
  const lbeta = lnGamma(a) + lnGamma(b) - lnGamma(a+b);
  const front = Math.exp(a*Math.log(x) + b*Math.log(1-x) - lbeta);
  if(x < (a+1)/(a+b+2)) return front * betaCF(x,a,b) / a;
  return 1 - Math.exp(b*Math.log(1-x) + a*Math.log(x) - lbeta) * betaCF(1-x,b,a) / b;
}
function betaCF(x, a, b){
  let c = 1, d = 1 - (a+b)*x/(a+1);
  if(Math.abs(d) < 1e-300) d = 1e-300;
  d = 1/d; let h = d;
  for(let m=1;m<300;m++){
    let num = m*(b-m)*x/((a+2*m-1)*(a+2*m));
    d = 1 + num*d; if(Math.abs(d)<1e-300) d = 1e-300;
    c = 1 + num/c; if(Math.abs(c)<1e-300) c = 1e-300;
    d = 1/d; h *= d*c;
    num = -(a+m)*(a+b+m)*x/((a+2*m)*(a+2*m+1));
    d = 1 + num*d; if(Math.abs(d)<1e-300) d = 1e-300;
    c = 1 + num/c; if(Math.abs(c)<1e-300) c = 1e-300;
    d = 1/d; const del = d*c; h *= del;
    if(Math.abs(del-1) < 1e-12) break;
  }
  return h;
}

/* CDFs */
function normCdf(z){ return 0.5*(1 + erf(z/Math.SQRT2)); }
function erf(x){
  const s = x<0 ? -1 : 1; x = Math.abs(x);
  const t = 1/(1+0.3275911*x);
  const y = 1 - (((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);
  return s*y;
}
function tCdf(t, df){
  const x = df/(df + t*t);
  const p = 0.5*betaInc(x, df/2, 0.5);
  return t > 0 ? 1-p : p;
}
function chisqCdf(x, df){ return gammaP(df/2, x/2); }
function fCdf(f, d1, d2){
  if(f <= 0) return 0;
  return betaInc(d1*f/(d1*f + d2), d1/2, d2/2);
}
/* two-tailed p helpers */
function pFromZ(z){ return 2*(1 - normCdf(Math.abs(z))); }
function pFromT(t, df){ return 2*(1 - tCdf(Math.abs(t), df)); }
function pFromChisq(x, df){ return 1 - chisqCdf(x, df); }
function pFromF(f, d1, d2){ return 1 - fCdf(f, d1, d2); }

/* critical values by bisection */
function invCdf(cdf, p, lo, hi){
  for(let i=0;i<200;i++){
    const mid = (lo+hi)/2;
    if(cdf(mid) < p) lo = mid; else hi = mid;
  }
  return (lo+hi)/2;
}
function tCrit(alpha2, df){ return invCdf(x=>tCdf(x,df), 1-alpha2/2, 0, 200); }
function zCrit(alpha2){ return invCdf(normCdf, 1-alpha2/2, 0, 40); }
function chisqCrit(alpha, df){ return invCdf(x=>chisqCdf(x,df), 1-alpha, 0, 1e4); }
function fCrit(alpha, d1, d2){ return invCdf(x=>fCdf(x,d1,d2), 1-alpha, 0, 1e5); }

/* descriptive helpers */
function mean(a){ return a.reduce((s,v)=>s+v,0)/a.length; }
function sd(a){
  const m = mean(a);
  return Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/(a.length-1));
}
function median(a){
  const s = [...a].sort((x,y)=>x-y), n = s.length;
  return n%2 ? s[(n-1)/2] : (s[n/2-1]+s[n/2])/2;
}
function quartiles(a){
  const s = [...a].sort((x,y)=>x-y);
  const q = p => {
    const h = (s.length-1)*p, lo = Math.floor(h);
    return s[lo] + (h-lo)*((s[Math.min(lo+1,s.length-1)]||s[lo]) - s[lo]);
  };
  return {q1:q(.25), q2:q(.5), q3:q(.75)};
}
function pearsonR(x, y){
  const mx = mean(x), my = mean(y);
  let sxy=0, sxx=0, syy=0;
  for(let i=0;i<x.length;i++){
    sxy += (x[i]-mx)*(y[i]-my);
    sxx += (x[i]-mx)*(x[i]-mx);
    syy += (y[i]-my)*(y[i]-my);
  }
  return sxy/Math.sqrt(sxx*syy);
}
function fmt(v, d){ return Number(v).toFixed(d===undefined?3:d); }
/* p-value display: "<.001" convention */
function fmtP(p){ return p < 0.001 ? "&lt;.001" : p.toFixed(3).replace(/^0\./,"."); }

/* parse comma/space/newline-separated numbers from a textarea */
function parseNums(text){
  return text.split(/[\s,;]+/).map(Number).filter(v=>!Number.isNaN(v));
}

/* auto-init on load */
document.addEventListener("DOMContentLoaded", ()=>{ initAccordions(); });
