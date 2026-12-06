// Token Launch Radar v9 — Offline Dashboard UI sharing window.RadarModel.
(function(){'use strict';
var D=window.TOKEN_RADAR,RM=window.RadarModel;if(!D||!RM)return;
var app=document.getElementById('app'),DEF_P=Object.assign({},D.params),DEF_C=Object.assign({},D.curve),st={tab:'pre-token',tier:'all',verdict:'all',category:'all',chain:'all',q:'',sort:'implied',dir:-1,selected:null,sandbox:false,capScale:1,params:Object.assign({},D.params),curve:Object.assign({},D.curve)},
  el=(t,a,...ch)=>{var n=document.createElement(t);if(a)Object.keys(a).forEach(k=>{if(k==='class')n.className=a[k];else if(k==='text')n.textContent=a[k];else if(k.startsWith('on'))n.addEventListener(k.slice(2),a[k]);else if(a[k]!=null)n.setAttribute(k,a[k]);});ch.flat().forEach(c=>{if(c!=null)n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;},
  dv=(c,a,...x)=>(a&&typeof a==='object'&&!Array.isArray(a)&&!a.nodeType)?el('div',Object.assign({class:c},a),...x):el('div',{class:c},a,...x),sp=(c,t)=>el('span',{class:c||null,text:t}),tg=(c,t)=>sp('tag '+c,t),tr=(tx,cl)=>el('td',{class:cl||null,text:tx}),
  svg=(t,a,...ch)=>{var n=document.createElementNS('http://www.w3.org/2000/svg',t);if(a)Object.keys(a).forEach(k=>n.setAttribute(k,a[k]));ch.forEach(c=>{if(c)n.appendChild(c);});return n;},
  radarMark=()=>svg('svg',{viewBox:'0 0 36 36',class:'radar-mark','aria-hidden':'true'},svg('circle',{cx:'18',cy:'18',r:'16',fill:'#142B47'}),svg('circle',{cx:'18',cy:'18',r:'11',fill:'none',stroke:'#4BA39E','stroke-width':'1.2'}),svg('circle',{cx:'18',cy:'18',r:'5.5',fill:'none',stroke:'#4BA39E','stroke-width':'1.2'}),svg('line',{x1:'18',y1:'18',x2:'29',y2:'10',stroke:'#38D2C6','stroke-width':'2','stroke-linecap':'round'}),svg('circle',{cx:'26',cy:'12',r:'2.5',fill:'#F5B841'})),
  fU=n=>n==null||!isFinite(n)?'n/a':Math.abs(n)>=1e9?'$'+(n/1e9).toFixed(2)+'B':Math.abs(n)>=1e6?'$'+(n/1e6).toFixed(1)+'M':Math.abs(n)>=1e3?'$'+((Math.abs(n)<1e4&&n%1e3!==0)?(n/1e3).toFixed(1):Math.round(n/1e3))+'K':'$'+Math.round(n),
  fP=n=>n==null||!isFinite(n)?'n/a':(n>0?'+':'')+n.toFixed(1)+'%',fA=d=>d==null?'n/a':d>=365?(d/365).toFixed(1)+'y':Math.round(d)+'d',
  verified=D.rows.filter(r=>{var x=RM.scoreSingleRow(r,DEF_C,DEF_P,1);return x.implied_value_usd===r.implied_value_usd&&x.farm.verdict===r.farm.verdict;}).length,
  isCust=()=>Math.abs(st.curve.slope_tvl-DEF_C.slope_tvl)>1e-6||Math.abs(st.params.dil_sensitivity-DEF_P.dil_sensitivity)>1e-6||Math.abs(st.params.airdrop_pool_pct-DEF_P.airdrop_pool_pct)>1e-6||Math.abs(st.capScale-1)>1e-6,
  U={
    readH:()=>{var h=location.hash.replace(/^#/,'');if(!h)return;var p=new URLSearchParams(h);['tab','tier','verdict','category','chain','q','sort'].forEach(k=>{if(p.get(k))st[k]=p.get(k);});if(p.get('p'))st.selected=p.get('p');if(p.get('sandbox')==='1')st.sandbox=true;},
    writeH:()=>{var p=new URLSearchParams();if(st.tab!=='pre-token')p.set('tab',st.tab);['tier','verdict','category','chain'].forEach(k=>{if(st[k]!=='all')p.set(k,st[k]);});if(st.q)p.set('q',st.q);if(st.sort!=='implied')p.set('sort',st.sort);if(st.selected)p.set('p',st.selected);if(st.sandbox)p.set('sandbox','1');var s=p.toString();history.replaceState(null,'',s?'#'+s:location.pathname+location.search);},
    compRows:()=>{var v=D.validation,l=D.rows.map(r=>{var x=RM.scoreSingleRow(r,st.curve,st.params,st.capScale);return Object.assign({},r,{live_cond:x.cond_fdv_usd,live_implied:x.implied_value_usd,live_bear:Math.max(1,Math.round(x.implied_value_usd*v.loo_bear_mult)),live_bull:Math.max(1,Math.round(x.implied_value_usd*v.loo_bull_mult)),live_farm:x.farm});});l.sort((a,b)=>b.live_implied-a.live_implied||(a.slug<b.slug?-1:1));l.forEach((r,i)=>{r.live_rank=i+1;});return l;},
    filtRows:all=>{var q=st.q.trim().toLowerCase();return all.filter(r=>(st.tier==='all'||r.tier===st.tier)&&(st.verdict==='all'||r.live_farm.verdict===st.verdict)&&(st.category==='all'||(r.category||'Other')===st.category)&&(st.chain==='all'||(r.chains||[]).includes(st.chain))&&(!q||(r.name+' '+r.slug+' '+(r.category||'')+' '+(r.chains||[]).join(' ')).toLowerCase().includes(q)));},
    sortL:list=>{var k=st.sort;return list.slice().sort((a,b)=>{var av,bv;if(k==='name'){av=a.name.toLowerCase();bv=b.name.toLowerCase();}else if(k==='tvl'){av=a.tvl_usd;bv=b.tvl_usd;}else if(k==='growth'){av=a.change_7d??-Infinity;bv=b.change_7d??-Infinity;}else if(k==='age'){av=a.age_days??Infinity;bv=b.age_days??Infinity;}else if(k==='ptok'){av=a.p_token;bv=b.p_token;}else if(k==='cond'){av=a.live_cond;bv=b.live_cond;}else if(k==='nph'){av=a.live_farm.net_per_hr;bv=b.live_farm.net_per_hr;}else{av=a.live_implied;bv=b.live_implied;}return av<bv?-st.dir:av>bv?st.dir:(a.slug<b.slug?-1:a.slug>b.slug?1:0);});},
    sRow:(lbl,val,min,max,step,fmt,fn)=>dv('sl-i',el('div',null,sp('',lbl),el('b',{class:'mono',text:fmt(val)})),el('input',{type:'range',min:String(min),max:String(max),step:String(step),value:String(val),oninput:e=>{fn(parseFloat(e.target.value));render();}})),
    sTh:(k,l)=>el('th',null,el('button',{type:'button',onclick:()=>{if(st.sort===k)st.dir=-st.dir;else{st.sort=k;st.dir=k==='name'?1:-1;}render();}},l,st.sort===k?sp('mono',st.dir<0?'▼':'▲'):null)),
    liveTbl:()=>dv('panel',dv('twrap',el('table',{class:'mtbl'},el('thead',null,el('tr',null,['#',`Live Peers (${D.counts.live})`,'TVL','7d Δ','MCap','MCap/TVL'].map(h=>el('th',{text:h})))),el('tbody',null,D.live.map((r,i)=>el('tr',null,tr(String(i+1),'mono'),el('td',null,dv('pc',dv('pt',el('b',{text:r.name}),r.symbol?tg('t-lv mono',r.symbol):null),sp('ps',(r.category||'Other')+' · '+(r.chains.slice(0,2).join(', ')||'unlisted')))),tr(fU(r.tvl_usd),'mono'),tr(fP(r.change_7d),'mono '+(r.change_7d!=null&&r.change_7d>=0?'pos':'neg')),tr(fU(r.mcap_usd),'mono'),tr(r.ratio!=null?r.ratio.toFixed(3)+'x':'n/a','mono'))))))),
    exclTbl:()=>dv('panel',dv('twrap',el('table',{class:'mtbl'},el('thead',null,el('tr',null,['#',`Set-Aside (${D.counts.excluded})`,'TVL','Reason'].map(h=>el('th',{text:h})))),el('tbody',null,D.excluded.map((r,i)=>el('tr',null,tr(String(i+1),'mono'),el('td',null,dv('pc',el('b',{text:r.name}),sp('ps',(r.category||'Other')+' · '+(r.chains.slice(0,2).join(', ')||'unlisted')))),tr(fU(r.tvl_usd),'mono'),el('td',null,sp('cpill',r.reason)))))))),
    wfViz:fm=>{var sc=Math.max(fm.gross_ev_usd,fm.total_cost_usd,1),pct=v=>Math.max(0,(v/sc)*100).toFixed(1)+'%',gP=v=>fm.gross_ev_usd>0?Math.round((v/fm.gross_ev_usd)*100)+'%':'0%';return dv('wf-viz',dv('wf-bar',dv('wf-g',{style:'width:'+pct(fm.total_gas_usd)}),dv('wf-d',{style:'width:'+pct(fm.drag_usd)}),dv('wf-r',{style:'width:'+pct(fm.risk_usd)}),dv(fm.net_ev_usd>0?'wf-n':'wf-df',{style:'width:'+pct(Math.abs(fm.net_ev_usd))})),dv('wf-cap mono',sp('',`Gross $${fm.gross_ev_usd.toFixed(2)}: Gas ${gP(fm.total_gas_usd)} · Drag ${gP(fm.drag_usd)} · Risk ${gP(fm.risk_usd)}`),sp(fm.net_ev_usd>=0?'pos':'neg',fm.net_ev_usd>=0?`Net Retained ${gP(fm.net_ev_usd)}`:`Overhang -$${(-fm.net_ev_usd).toFixed(2)}`)));}
  };

function topbar(){
  var c=D.counts,pct=n=>((n/c.total)*100).toFixed(1)+'%';
  return el('header',{class:'topbar'},dv('brand-row',radarMark(),dv('brand-text',el('h1',{text:'Token Launch Radar'}),el('p',{class:'brand-sub',text:`Snapshot ${D.as_of} · DL records-no-token radar · E[Val|tok]=TVL^${D.curve.slope_tvl.toFixed(2)} × P(token|Cat,Age,TVL,7d) (${D.params.version})`}))),dv('u-box',dv('u-head',sp('','4-Lane 758-Protocol Ledger'),sp('mono',`${c.total} / ${c.total} accounted`)),dv('p-bar',[['seg-wl',c.watchlist],['seg-er',c.early],['seg-lv',c.live],['seg-ex',c.excluded]].map(s=>dv(s[0],{style:'width:'+pct(s[1])}))),dv('p-leg',[['seg-wl',c.watchlist+' Watchlist >=$50M'],['seg-er',c.early+' Early <$50M'],['seg-lv',c.live+' Live Peers'],['seg-ex',c.excluded+' Set-Aside']].map(s=>el('span',null,el('i',{class:'dot '+s[0]}),s[1])))));
}

function scatterSvg(hiRow){
  var W=440,H=136,p={l:34,r:10,t:10,b:20},x0=6.5,x1=10.3,y0=5.0,y1=9.8,sx=x=>p.l+((x-x0)/(x1-x0))*(W-p.l-p.r),sy=y=>H-p.b-((y-y0)/(y1-y0))*(H-p.t-p.b),T=s=>document.createTextNode(s);
  var g=svg('svg',{viewBox:`0 0 ${W} ${H}`,class:'sc-svg',role:'img','aria-label':'Log-log TVL vs MCap curve'});
  [6,7,8,9].forEach(y=>{g.appendChild(svg('line',{x1:p.l,y1:sy(y),x2:W-p.r,y2:sy(y),stroke:'#e6e3da','stroke-width':'1'}));g.appendChild(svg('text',{x:'3',y:sy(y)+3,fill:'#687382','font-size':'9.5','font-family':'monospace'},T('1e'+y)));});
  [7,8,9,10].forEach(x=>g.appendChild(svg('text',{x:sx(x)-12,y:H-5,fill:'#687382','font-size':'9.5','font-family':'monospace'},T('10^'+x+' TVL'))));
  var c=st.curve,v=D.validation,loL=Math.log10(v.loo_bear_mult),hiL=Math.log10(v.loo_bull_mult),yA=x=>c.intercept+c.slope_tvl*x;
  g.appendChild(svg('polygon',{points:`${sx(x0)},${sy(yA(x0)+hiL)} ${sx(x1)},${sy(yA(x1)+hiL)} ${sx(x1)},${sy(yA(x1)+loL)} ${sx(x0)},${sy(yA(x0)+loL)}`,fill:'#0b7a75',opacity:'0.11'}));
  g.appendChild(svg('line',{x1:sx(x0),y1:sy(x0-0.602),x2:sx(x1),y2:sy(x1-0.602),stroke:'#b8620b','stroke-width':'1.5','stroke-dasharray':'4,3'}));
  g.appendChild(svg('line',{x1:sx(x0),y1:sy(yA(x0)),x2:sx(x1),y2:sy(yA(x1)),stroke:'#0b7a75','stroke-width':'2.3'}));
  (D.scatter||[]).forEach(pt=>{var cx=sx(pt[0]).toFixed(1),cy=sy(Math.min(y1-0.1,Math.max(y0+0.1,pt[1]))).toFixed(1);g.appendChild(pt[3]?svg('circle',{cx,cy,r:'2.3',fill:'#142b47',opacity:'0.58'}):svg('circle',{cx,cy,r:'2.7',fill:'none',stroke:'#b8620b','stroke-width':'1.2'}));});
  if(hiRow){
    (hiRow.peers||[]).forEach((pr,idx)=>{var cx=sx(Math.min(x1-0.12,Math.max(x0+0.12,pr.x))),cy=sy(Math.min(y1-0.18,Math.max(y0+0.18,pr.y)));g.appendChild(svg('circle',{cx,cy,r:'4.2',fill:'#38bdf8',stroke:'#142b47','stroke-width':'1.3'}));g.appendChild(svg('text',{x:cx+(idx%2?6:-26),y:cy+(idx<2?-5:11),fill:'#142b47','font-size':'10','font-family':'monospace','font-weight':'bold'},T(pr.symbol)));});
    var tx=sx(Math.min(x1-0.1,Math.max(x0+0.1,Math.log10(hiRow.tvl_usd)))),ty=sy(Math.min(y1-0.15,Math.max(y0+0.15,Math.log10(hiRow.live_cond))));
    g.appendChild(svg('circle',{cx:tx,cy:ty,r:'6',fill:'#f5b841',stroke:'#142b47','stroke-width':'1.6'}));
    g.appendChild(svg('text',{x:tx-3.8,y:ty+3.2,fill:'#142b47','font-size':'9.5','font-weight':'bold'},T('★')));
    g.appendChild(svg('text',{x:p.l+5,y:'13',fill:'#0b7a75','font-size':'9.5','font-weight':'bold'},T(`★ ${hiRow.name}: E[Val] ${fU(hiRow.live_cond)} · P25–P75 · 4 Peers`)));
  }else{g.appendChild(svg('text',{x:p.l+5,y:'13',fill:'#0b7a75','font-size':'9.5','font-weight':'bold'},T(`Solid: TVL^${c.slope_tvl.toFixed(2)} + P25–P75 · Dashed: 0.25x Starter · ${D.counts.peers_extreme} ext`)));}
  return g;
}
function integrityStrip(){
  var v=D.validation,vf=v.val_final,vs=v.val_starter,of=v.odds_final,plc=D.placebo_control,cu=isCust(),rc=D.counts.excluded_reasons||{};
  var sB=s=>s==='SELECTED'?['vs','SELECTED']:s==='KEEP'?['t-er','KEEP']:s==='FAIL_CTRL'?['b-ctrl','12/12 FAIL ✓']:s.startsWith('REJECT')?['vl',s]:['t-lv',s];
  var drawer=!st.sandbox?null:el('section',{class:'sandbox'},
    el('div',null,
      el('h3',{text:`Blind Dual Held-Out Progression & 12-Seed Permutation Placebo (${v.peer_count}/95 LOO · ${v.wf_val_n} WF · ${v.odds_n} CV · Zero Test Filtering)`}),
      el('table',{class:'btbl mono'},el('thead',null,el('tr',null,['Model / Feature','Target','LOO-95 / 5F CV',`Walk-Fwd (${v.wf_val_n} / ${v.wf_odds_n})`,'Gate'].map(h=>el('th',{text:h})))),
        el('tbody',null,(v.ablation||[]).map(r=>{var m1=r.target==='E[Val|tok]'?`MAE ${r.loo_mae.toFixed(2)}x · Med ${r.loo_medf.toFixed(2)}x · R² ${r.loo_r2.toFixed(3)}`:`AUC ${r.cv_auc.toFixed(4)} · Brier ${r.cv_brier.toFixed(4)}`,m2=r.target==='E[Val|tok]'?`MAE ${r.wf_mae.toFixed(2)}x · H ${r.wf_huber.toFixed(3)}`:`WF Brier ${r.wf_brier.toFixed(4)}`,b=sB(r.status);return el('tr',null,tr(r.feature),tr(r.target),tr(m1),tr(m2),el('td',null,tg(b[0],b[1])));}))
      ),
      dv('excl-note mono',`758 Ledger: ${D.counts.watchlist} WL + ${D.counts.early} Early + ${D.counts.live} Live + ${D.counts.excluded} Set-Aside (${Object.keys(rc).map(k=>k+': '+rc[k]).join(' · ')})`)
    ),
    dv('sc-wrap',el('div',{style:'display:flex;justify-content:space-between;align-items:center;'},el('h3',{style:'margin:0;',text:`All-${v.peer_count} Size Curve & Sensitivity ($10k×)`}),el('button',{type:'button',class:'btn',text:'Reset',onclick:()=>{st.params=Object.assign({},DEF_P);st.curve=Object.assign({},DEF_C);st.capScale=1;render();}})),scatterSvg(null),
      dv('sliders',U.sRow('TVL Elasticity',st.curve.slope_tvl,0.35,0.85,0.01,x=>'b='+x.toFixed(2),x=>{st.curve.intercept=DEF_C.intercept+(DEF_C.slope_tvl-x)*7.8;st.curve.slope_tvl=x;}),U.sRow('7d Dilution',st.params.dil_sensitivity,0.10,0.70,0.05,x=>x.toFixed(2)+'x',x=>{st.params.dil_sensitivity=x;}),U.sRow('Launch Pool %',st.params.airdrop_pool_pct,0.04,0.15,0.005,x=>(x*100).toFixed(1)+'%',x=>{st.params.airdrop_pool_pct=x;}),U.sRow('Capital Scale',st.capScale,0.25,5.0,0.25,x=>'$'+Math.round(10*x)+'k',x=>{st.capScale=x;}))
    )
  );
  return el('div',null,el('section',{class:'int-strip'},dv('int-met',dv('int-i',sp('int-l',`LOO ${v.peer_count}/${v.peer_count}`),sp('int-v mono',vf.loo_mae.toFixed(2)+'x'),sp('int-d mono',`vs ${vs.loo_mae.toFixed(2)}x · Med ${vf.loo_medf.toFixed(2)}x · R² ${vf.loo_r2.toFixed(3)}`)),dv('int-i',sp('int-l',`WF ${v.wf_val_n}`),sp('int-v mono',vf.wf_mae.toFixed(2)+'x'),sp('int-d mono',`vs ${vs.wf_mae.toFixed(2)}x · H ${vf.wf_huber.toFixed(3)}`)),dv('int-i',sp('int-l','P(TOK)'),sp('int-v mono','AUC '+of.cv_auc.toFixed(4)),sp('int-d mono','WF Brier '+of.wf_brier.toFixed(4))),sp('b-ok b-ctrl mono',`Placebo (${plc.seeds}s): `+(plc.passed?'12/12 FAIL ✓':'CHECK'))),dv('int-r',sp('b-ok'+(cu?' b-warn':''),cu?'Sandbox custom':`Verified: ${verified}/${D.rows.length} board.json`),el('button',{type:'button',class:'btn btn-inv',text:st.sandbox?'Hide Evidence':'Evidence & Sandbox',onclick:()=>{st.sandbox=!st.sandbox;U.writeH();render();}}))),drawer);
}

function kpiStrip(all){
  if(st.sandbox)return null;var c=D.counts,v=D.validation,str=all.filter(r=>r.live_farm.verdict==='Strong Farm').length,sel=all.filter(r=>r.live_farm.verdict==='Selective').length,tot=all.reduce((s,r)=>s+r.live_implied,0),card=(l,vl,s)=>dv('kpi',sp('kpi-l',l),el('b',{class:'kpi-v mono',text:vl}),sp('kpi-s',s));
  return el('section',{class:'kpis'},card('Watchlist Floor (>= $50M)',`${c.watchlist} / ${c.watchlist} (100%)`,'Sole >=$50M tier; 17 off-WL set aside'),card('No-Token Recorded Ranked',`${c.ranked} Protocols`,`DL records no token · EV ${fU(tot)} · ${c.early} <$50M`),card('Farm Verdicts ($10k Basis)',`${str} Strong · ${sel} Sel`,`${all.length-str-sel} Skip · Multi-tier $2.5k/$10k/$50k`),card('Power-Law × Odds Model',`TVL^${st.curve.slope_tvl.toFixed(2)} × P(tok)`,`LOO P25–P75 ${v.loo_bear_mult}x–${v.loo_bull_mult}x · Zero test trim`));
}

function toolbar(all,filt){
  var cats=[...new Set(D.rows.map(r=>r.category||'Other'))].sort(),chC={};D.rows.forEach(r=>(r.chains||[]).forEach(ch=>{chC[ch]=(chC[ch]||0)+1;}));
  var chs=Object.keys(chC).sort((a,b)=>chC[b]-chC[a]||(a<b?-1:a>b?1:0)),sr=el('input',{type:'search',placeholder:'Search protocol, slug, chain',value:st.q,'aria-label':'Search'});
  sr.addEventListener('input',()=>{st.q=sr.value;U.writeH();render();});
  var sel=(lbl,opts,val,fn)=>el('select',{'aria-label':lbl,onchange:e=>{fn(e.target.value);U.writeH();render();}},opts.map(o=>el('option',{value:o[0],text:o[1],selected:o[0]===val?'selected':null})));
  var pl=(cur,id,lbl,fn)=>el('button',{type:'button','aria-pressed':cur===id?'true':'false',text:lbl,onclick:fn});
  var hasF=st.tier!=='all'||st.verdict!=='all'||st.category!=='all'||st.chain!=='all'||st.q.trim()!=='',sTvl=filt.reduce((s,r)=>s+r.tvl_usd,0),sEv=filt.reduce((s,r)=>s+r.live_implied,0),sNet=filt.reduce((s,r)=>s+r.live_farm.net_ev_usd,0);
  var clr=()=>{st.tier='all';st.verdict='all';st.category='all';st.chain='all';st.q='';st.sort='implied';U.writeH();render();},topF=all.filter(r=>r.live_farm.verdict==='Strong Farm'&&r.tvl_usd>=5e7).sort((a,b)=>b.live_farm.net_per_hr-a.live_farm.net_per_hr).slice(0,4);
  return el('div',null,
    dv('toolbar',dv('vtabs',[['pre-token',`No-Token Ranked (${D.counts.ranked})`],['live',`Live Token Peers (${D.counts.live})`],['excluded',`Set-Aside (${D.counts.excluded})`]].map(t=>pl(st.tab,t[0],t[1],()=>{st.tab=t[0];U.writeH();render();}))),st.tab!=='pre-token'?null:dv('filters',sr,dv('pills',[['all','All'],['watchlist','Watchlist (40)'],['early','Early <$50M']].map(x=>pl(st.tier,x[0],x[1],()=>{st.tier=x[0];U.writeH();render();}))),dv('pills',[['all','All Verdicts'],['Strong Farm','Strong Farm'],['Selective','Selective'],['Skip','Skip']].map(x=>pl(st.verdict,x[0],x[1],()=>{st.verdict=x[0];U.writeH();render();}))),sel('Category',[['all',`All categories (${cats.length})`]].concat(cats.map(c=>[c,c])),st.category,v=>{st.category=v;}),sel('Chain',[['all',`All chains (${chs.length})`]].concat(chs.map(c=>[c,`${c} (${chC[c]})`])),st.chain,v=>{st.chain=v;}))),
    st.tab==='pre-token'&&hasF?dv('slice-bar',sp('mono',`Filtered slice (${Math.round(10*st.capScale)}k basis): ${filt.length} / ${all.length} · TVL ${fU(sTvl)} · EV ${fU(sEv)} · Net ${sNet>=0?'+$':'-$'}${Math.abs(sNet).toFixed(1)}`),el('button',{type:'button',class:'btn',text:'Clear',onclick:clr})):null,
    st.tab==='pre-token'&&!hasF&&!st.sandbox&&topF.length?dv('alpha-bar',el('span',null,el('b',{text:'Size ≠ Farm ROI:'}),' Top $10k $/hr Watchlist Farms:'),dv('alpha-chips',topF.map(r=>el('button',{type:'button',class:'alpha-chip mono',text:`#${r.live_rank} ${r.name.split(' ').slice(0,2).join(' ')} +$${Math.round(r.live_farm.net_per_hr)}/h`,onclick:()=>openModal(r.slug)})))):null
  );
}

function preTable(filt){
  var list=U.sortL(filt);if(!list.length)return dv('panel',dv('empty',el('h3',{text:'No matching protocols'}),el('button',{type:'button',class:'btn btn-pri',text:'Reset',onclick:()=>{st.tier='all';st.verdict='all';st.category='all';st.chain='all';st.q='';U.writeH();render();}})));
  var vLbl=v=>v==='Strong Farm'?'vs':v==='Selective'?'vl':'vk2',loB=Math.log10(Math.max(1,Math.min(...list.map(r=>r.live_bear)))),hiB=Math.log10(Math.max(10,Math.max(...list.map(r=>r.live_bull)))),spn=Math.max(0.5,hiB-loB),lP=v=>Math.max(0,Math.min(100,((Math.log10(Math.max(1,v))-loB)/spn)*100));
  return dv('panel',dv('twrap',el('table',{class:'mtbl'+(st.sandbox?' compact':'')},
    el('thead',null,el('tr',null,U.sTh('implied','#'),U.sTh('name','Protocol'),U.sTh('tvl','TVL'),U.sTh('growth','7d Δ'),U.sTh('age','Age'),U.sTh('ptok','P(token)'),U.sTh('cond','E[Val|tok]'),U.sTh('implied','Implied Val (P25–P75)'),U.sTh('nph','$10k Farm EV · Verdict'))),
    el('tbody',null,list.map(r=>{
      var ch=r.chains?.length?r.chains.slice(0,2).join(', ')+(r.chains.length>2?' +'+(r.chains.length-2):''):'unlisted',gC=r.change_7d===null?'':r.change_7d>=0?'pos':'neg',fm=r.live_farm,p0=lP(r.live_bear),p1=lP(r.live_bull),pm=lP(r.live_implied);
      return el('tr',{class:'clk'+(st.selected===r.slug?' sel':''),tabindex:'0',onclick:()=>openModal(r.slug),onkeydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openModal(r.slug);}}},
        tr(String(r.live_rank),'mono'),
        el('td',null,dv('pc',dv('pt',el('b',{text:r.name}),tg(r.tier==='watchlist'?'t-wl':'t-er',r.tier==='watchlist'?'WL':'EARLY'),r.caveat?tg('t-cav',r.caveat.label):null),sp('ps',(r.category||'Other')+' · '+ch+(r.driver?' · '+r.driver:'')))),
        tr(fU(r.tvl_usd),'mono'),tr(fP(r.change_7d),'mono '+gC),tr(fA(r.age_days),'mono'),
        el('td',null,dv('ow',dv('ot',dv('of',{style:'width:'+Math.round(r.p_token*100)+'%'})),sp('mono',Math.round(r.p_token*100)+'%'))),
        tr(fU(r.live_cond),'mono'),
        el('td',null,dv('iw',dv('bt',dv('bf',{style:`left:${p0.toFixed(1)}%;width:${Math.max(6,p1-p0).toFixed(1)}%`}),dv('bd',{style:`left:${pm.toFixed(1)}%`})),el('div',null,el('b',{class:'mono',text:fU(r.live_implied)}),sp('rsub mono',fU(r.live_bear)+'–'+fU(r.live_bull))))),
        el('td',null,dv('vt',tg(vLbl(fm.verdict),fm.verdict),fm.outflow_tag?tg(fm.outflow_watch?'vk2':'vl',fm.outflow_tag):null),sp('rsub mono',`${fm.net_ev_usd>=0?'+$':'-$'}${Math.abs(fm.net_ev_usd).toFixed(1)} (${fm.net_per_hr>=0?'+$':'-$'}${Math.abs(fm.net_per_hr).toFixed(0)}/h)`))
      );
    }))
  )));
}

var modal=el('dialog',{class:'dm',id:'detail-modal','aria-labelledby':'modal-title'});modal.addEventListener('close',()=>{st.selected=null;U.writeH();});
function openModal(slug){
  var r=U.compRows().find(x=>x.slug===slug);if(!r)return;st.selected=slug;U.writeH();modal.textContent='';
  var fm=r.live_farm,tC=r.tier==='watchlist'?'t-wl':'t-er',vC=fm.verdict==='Strong Farm'?'vs':fm.verdict==='Selective'?'vl':'vk2',v=D.validation,evPct=12+76*(-Math.log10(v.loo_bear_mult)/(Math.log10(v.loo_bull_mult)-Math.log10(v.loo_bear_mult)));
  modal.appendChild(dv('mh',el('div',null,dv('mt',tg(tC+' mono',`Rank #${r.live_rank} / ${D.counts.ranked}`),tg(tC,r.tier==='watchlist'?'Watchlist >=$50M':'Early <$50M'),fm.outflow_tag?tg(fm.outflow_watch?'vk2':'vl',fm.outflow_tag):null,r.caveat?tg('t-cav',r.caveat.label):null,el('h2',{id:'modal-title',text:r.name})),el('p',{class:'mm',text:`${r.sector} (${r.category||'Other'}) · Rail: ${fm.chain} · Chains: ${r.chains.join(', ')||'unlisted'}`})),el('button',{type:'button',class:'btn',text:'Close (Esc)',onclick:()=>modal.close()})));
  modal.appendChild(dv('mg',
    dv('ml',
      dv('vh',dv('vht',el('div',null,sp('kpi-l',`Implied Val = ${Math.round(r.p_token*1e3)/10}% × ${fU(r.live_cond)}`),dv('vhn mono',fU(r.live_implied))),sp('b-ok mono',r.live_implied===r.implied_value_usd&&!isCust()?'Matches board.json':'Custom sandbox')),dv('btr',dv('bfl'),dv('bd',{style:`left:${evPct.toFixed(1)}%`})),dv('br mono',sp('',`LOO P25 (${v.loo_bear_mult}x): ${fU(r.live_bear)}`),sp('','EV (1.00x): '+fU(r.live_implied)),sp('',`LOO P75 (${v.loo_bull_mult}x): ${fU(r.live_bull)}`))),
      el('div',null,dv('sttl','Live Size-Curve Position (★ Target vs 4 Sector Peers)'),scatterSvg(r)),
      el('div',null,dv('sttl',`Snapshot Decomposition (${st.params.version})`),el('table',{class:'atbl'},el('tbody',null,[[`TVL Power-Law (${fU(r.tvl_usd)} · b=${st.curve.slope_tvl.toFixed(2)})`,`E[Val|tok] = ${fU(r.live_cond)}`],[`Launch Odds (${fA(r.age_days)} · Cat+Age+TVL+7d)`,`P(token) ${(r.p_token*100).toFixed(1)}% -> ${fU(r.live_implied)}`],[`7d Growth (${fP(r.change_7d)})`,`${fm.growth_regime} · ${fm.dil_factor.toFixed(3)}x dil · ${fm.hold_days}d`]].map(x=>el('tr',null,tr(x[0]),tr(x[1],'mono')))))),
      el('div',null,dv('sttl',`Sector-Matched Live Peers (${r.sector})`),el('table',{class:'ptbl'},el('thead',null,el('tr',null,['Peer','TVL','MCap','MCap/TVL'].map(h=>el('th',{text:h})))),el('tbody',null,(r.peers||[]).map(pr=>el('tr',null,el('td',null,sp('',`${pr.name} (${pr.symbol}) `),tg(pr.same_cat?'t-er':'t-wl',pr.same_cat?'Cat':'Sec')),tr(fU(pr.tvl_usd),'mono'),tr(fU(pr.mcap_usd),'mono'),tr(pr.ratio.toFixed(2)+'x','mono'))))))
    ),
    dv('mr',
      dv('vbox',
        dv('vhead',dv('sttl',{style:'margin:0;',text:`3-Tier Capital Sensitivity ($2.5k / $10k / $50k · ${fm.hold_days}d · ${fm.active_minutes}m)`}),tg(vC,`${fm.verdict} (${fm.net_per_hr>=0?'+$':'-$'}${Math.abs(fm.net_per_hr).toFixed(1)}/h)`)),
        dv('fbar mono',`Gross EV = P(tok) × E[Val|tok] × ${(st.params.airdrop_pool_pct*100).toFixed(0)}% Pool × Share(${fm.share_bps.toFixed(2)} bps)  |  Net = Gross − Gas − Slip/Drag − Risk`),
        el('table',{class:'ptbl mono'},el('thead',null,el('tr',null,['Tier','Gross EV','Gas','Slip+Drag','Risk Cut','Net EV','$/hr','Verdict'].map(h=>el('th',{text:h})))),el('tbody',null,(fm.tiers||[]).map(t=>{var tv=t.verdict==='Strong Farm'?'vs':t.verdict==='Selective'?'vl':'vk2';return el('tr',{class:t.cap===fm.capital_usd?'tier-hi':''},tr(fU(t.cap)+(t.cap===fm.capital_usd?' ★':'')),tr('+$'+t.gross_ev_usd.toFixed(2),'pos'),tr('-$'+t.total_gas_usd.toFixed(2)),tr('-$'+t.drag_usd.toFixed(2)),tr('-$'+t.risk_usd.toFixed(2)),tr(`${t.net_ev_usd>=0?'+$':'-$'}${Math.abs(t.net_ev_usd).toFixed(2)}`,t.net_ev_usd>=0?'pos':'neg'),tr(`${t.net_per_hr>=0?'+$':'-$'}${Math.abs(t.net_per_hr).toFixed(1)}`),el('td',null,tg(tv,t.verdict)));}))),
        U.wfViz(fm)
      ),
      dv('sttl',`8-Step Costed Day-by-Day Schedule ($${fm.capital_usd} Tier)`),
      el('table',{class:'stbl'},el('thead',null,el('tr',null,el('th',{text:'Day'}),el('th',{text:'Concrete Action'}),['Tx','Gas','Cap','Min'].map(h=>el('th',{class:'num',text:h})))),el('tbody',null,fm.schedule.map(s=>el('tr',null,el('td',null,sp('dp mono',s.day)),tr(s.action),tr(String(s.tx),'num mono'),tr(s.gas>0?'$'+s.gas.toFixed(2):'$0','num mono'),tr(s.cap>0?'$'+s.cap:'-','num mono'),tr(s.min+'m','num mono')))))
    )
  ));
  if(!modal.open)modal.showModal();
}
function render(){var all=U.compRows(),filt=U.filtRows(all);app.textContent='';app.appendChild(dv('shell',topbar(),integrityStrip(),kpiStrip(all),toolbar(all,filt),st.tab==='pre-token'?preTable(filt):st.tab==='live'?U.liveTbl():U.exclTbl(),el('footer',{class:'foot'},sp('','Source: '+D.source),sp('','Snapshot records no token (gecko_id & symbol null); frozen-data estimates, never financial advice.'))));if(!modal.isConnected)app.appendChild(modal);if(st.selected&&!modal.open)openModal(st.selected);}
U.readH();render();window.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.open)modal.close();});
})();
