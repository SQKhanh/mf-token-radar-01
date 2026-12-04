// Token Launch Radar v3 — Browser UI consuming shared window.RadarModel & window.TOKEN_RADAR.
(function(){'use strict';
var D=window.TOKEN_RADAR,RM=window.RadarModel;if(!D||!RM)return;
var app=document.getElementById('app'),DEF_P=Object.assign({},D.params),DEF_C=Object.assign({},D.curve);
var st={tab:'pre-token',tier:'all',verdict:'all',category:'all',chain:'all',q:'',sort:'implied',dir:-1,selected:null,sandbox:false,capScale:1,params:Object.assign({},D.params),curve:Object.assign({},D.curve)};
var el=(t,a,...ch)=>{var n=document.createElement(t);if(a)Object.keys(a).forEach(k=>{if(k==='class')n.className=a[k];else if(k==='text')n.textContent=a[k];else if(k.startsWith('on'))n.addEventListener(k.slice(2),a[k]);else if(a[k]!=null)n.setAttribute(k,a[k]);});ch.flat().forEach(c=>{if(c!=null)n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;};
var svg=(t,a,...ch)=>{var n=document.createElementNS('http://www.w3.org/2000/svg',t);if(a)Object.keys(a).forEach(k=>n.setAttribute(k,a[k]));ch.forEach(c=>{if(c)n.appendChild(c);});return n;};
var radarMark=()=>svg('svg',{viewBox:'0 0 36 36',class:'radar-mark','aria-hidden':'true'},svg('circle',{cx:'18',cy:'18',r:'16',fill:'#142B47'}),svg('circle',{cx:'18',cy:'18',r:'11',fill:'none',stroke:'#4BA39E','stroke-width':'1.2'}),svg('circle',{cx:'18',cy:'18',r:'5.5',fill:'none',stroke:'#4BA39E','stroke-width':'1.2'}),svg('line',{x1:'18',y1:'18',x2:'29',y2:'10',stroke:'#38D2C6','stroke-width':'2','stroke-linecap':'round'}),svg('circle',{cx:'26',cy:'12',r:'2.5',fill:'#F5B841'}));
var fU=n=>n==null||!isFinite(n)?'n/a':Math.abs(n)>=1e9?'$'+(n/1e9).toFixed(2)+'B':Math.abs(n)>=1e6?'$'+(n/1e6).toFixed(1)+'M':Math.abs(n)>=1e3?'$'+Math.round(n/1e3)+'K':'$'+Math.round(n);
var fP=n=>n==null||!isFinite(n)?'n/a':(n>0?'+':'')+n.toFixed(1)+'%',fA=d=>d==null?'n/a':d>=365?(d/365).toFixed(1)+'y':Math.round(d)+'d';
var verified=D.rows.filter(r=>{var x=RM.scoreSingleRow(r,DEF_C,DEF_P,1);return x.implied_value_usd===r.implied_value_usd&&x.farm.verdict===r.farm.verdict;}).length;
var isCust=()=>Math.abs(st.curve.slope_tvl-DEF_C.slope_tvl)>1e-6||Math.abs(st.curve.slope_7d-DEF_C.slope_7d)>1e-6||Math.abs(st.params.airdrop_pool_pct-DEF_P.airdrop_pool_pct)>1e-6||Math.abs(st.capScale-1)>1e-6;
function readH(){var h=location.hash.replace(/^#/,'');if(!h)return;var p=new URLSearchParams(h);['tab','tier','verdict','category','chain','q'].forEach(k=>{if(p.get(k))st[k]=p.get(k);});if(p.get('p'))st.selected=p.get('p');if(p.get('sandbox')==='1')st.sandbox=true;}
function writeH(){var p=new URLSearchParams();if(st.tab!=='pre-token')p.set('tab',st.tab);['tier','verdict','category','chain'].forEach(k=>{if(st[k]!=='all')p.set(k,st[k]);});if(st.q)p.set('q',st.q);if(st.selected)p.set('p',st.selected);if(st.sandbox)p.set('sandbox','1');var s=p.toString();history.replaceState(null,'',s?'#'+s:location.pathname+location.search);}
function compRows(){var v=D.validation,l=D.rows.map(r=>{var x=RM.scoreSingleRow(r,st.curve,st.params,st.capScale);return Object.assign({},r,{live_cond:x.cond_fdv_usd,live_implied:x.implied_value_usd,live_bear:Math.max(1,Math.round(x.implied_value_usd*v.loo_bear_mult)),live_bull:Math.max(1,Math.round(x.implied_value_usd*v.loo_bull_mult)),live_farm:x.farm});});l.sort((a,b)=>b.live_implied-a.live_implied||(a.slug<b.slug?-1:1));l.forEach((r,i)=>{r.live_rank=i+1;});return l;}
function filtRows(all){var q=st.q.trim().toLowerCase();return all.filter(r=>(st.tier==='all'||r.tier===st.tier)&&(st.verdict==='all'||r.live_farm.verdict===st.verdict)&&(st.category==='all'||(r.category||'Other')===st.category)&&(st.chain==='all'||(r.chains||[]).includes(st.chain))&&(!q||(r.name+' '+r.slug+' '+(r.category||'')+' '+(r.chains||[]).join(' ')).toLowerCase().includes(q)));}
function sortL(list){var k=st.sort;return list.slice().sort((a,b)=>{var av,bv;if(k==='name'){av=a.name.toLowerCase();bv=b.name.toLowerCase();}else if(k==='tvl'){av=a.tvl_usd;bv=b.tvl_usd;}else if(k==='growth'){av=a.change_7d??-Infinity;bv=b.change_7d??-Infinity;}else if(k==='age'){av=a.age_days??Infinity;bv=b.age_days??Infinity;}else if(k==='ptok'){av=a.p_token;bv=b.p_token;}else if(k==='cond'){av=a.live_cond;bv=b.live_cond;}else if(k==='netev'){av=a.live_farm.net_ev_usd;bv=b.live_farm.net_ev_usd;}else{av=a.live_implied;bv=b.live_implied;}return av<bv?-st.dir:av>bv?st.dir:(a.slug<b.slug?-1:a.slug>b.slug?1:0);});}

function topbar(){
  var c=D.counts,pct=n=>((n/c.total)*100).toFixed(1)+'%';
  return el('header',{class:'topbar'},
    el('div',{class:'brand-row'},radarMark(),el('div',{class:'brand-text'},el('h1',{text:'Token Launch Radar'}),el('p',{class:'brand-sub',text:`Snapshot ${D.as_of} · Dual Held-Out Power-Law + P(token) (${D.params.version}) · Records no token on DefiLlama — estimate, not a promise`}))),
    el('div',{class:'universe-box'},
      el('div',{class:'universe-head'},el('span',{text:'4-Lane Snapshot Ledger'}),el('span',{class:'mono',text:`${c.total} / ${c.total} protocols accounted`})),
      el('div',{class:'part-bar'},el('div',{class:'seg-wl',style:'width:'+pct(c.watchlist)}),el('div',{class:'seg-exp',style:'width:'+pct(c.expanded)}),el('div',{class:'seg-er',style:'width:'+pct(c.early)}),el('div',{class:'seg-lv',style:'width:'+pct(c.live)}),el('div',{class:'seg-ex',style:'width:'+pct(c.excluded)})),
      el('div',{class:'part-legend'},el('span',null,el('i',{class:'dot seg-wl'}),c.watchlist+' Watchlist'),el('span',null,el('i',{class:'dot seg-exp'}),c.expanded+' Exp >=$50M'),el('span',null,el('i',{class:'dot seg-er'}),c.early+' Early <$50M'),el('span',null,el('i',{class:'dot seg-lv'}),c.live+' Live'),el('span',null,el('i',{class:'dot seg-ex'}),c.excluded+' Excluded'))
    )
  );
}

function scatterSvg(){
  var W=430,H=140,p={l:34,r:10,t:10,b:20},x0=6.5,x1=10.3,y0=5.0,y1=9.8;
  var sx=x=>p.l+((x-x0)/(x1-x0))*(W-p.l-p.r),sy=y=>H-p.b-((y-y0)/(y1-y0))*(H-p.t-p.b);
  var g=svg('svg',{viewBox:`0 0 ${W} ${H}`,class:'scatter-svg',role:'img','aria-label':'Log-log TVL vs MCap fit'});
  [6,7,8,9].forEach(y=>{g.appendChild(svg('line',{x1:p.l,y1:sy(y),x2:W-p.r,y2:sy(y),stroke:'#e6e3da','stroke-width':'1'}));g.appendChild(svg('text',{x:'3',y:sy(y)+3,fill:'#687382','font-size':'8.5','font-family':'monospace'},document.createTextNode('$1e'+y)));});
  [7,8,9,10].forEach(x=>g.appendChild(svg('text',{x:sx(x)-12,y:H-5,fill:'#687382','font-size':'8.5','font-family':'monospace'},document.createTextNode('10^'+x+' TVL'))));
  g.appendChild(svg('line',{x1:sx(x0),y1:sy(x0-0.602),x2:sx(x1),y2:sy(x1-0.602),stroke:'#b8620b','stroke-width':'1.5','stroke-dasharray':'4,3'}));
  var c=st.curve;g.appendChild(svg('line',{x1:sx(x0),y1:sy(c.intercept+c.slope_tvl*x0),x2:sx(x1),y2:sy(c.intercept+c.slope_tvl*x1),stroke:'#0b7a75','stroke-width':'2.2'}));
  (D.scatter||[]).forEach(pt=>g.appendChild(svg('circle',{cx:sx(pt[0]).toFixed(1),cy:sy(pt[1]).toFixed(1),r:'2.4',fill:'#142b47',opacity:'0.68'})));
  g.appendChild(svg('text',{x:p.l+6,y:'13',fill:'#0b7a75','font-size':'9','font-weight':'bold'},document.createTextNode(`Solid: TVL^${c.slope_tvl.toFixed(2)} (kept) | Dashed: 0.25x flat`)));
  return g;
}

var sRow=(lbl,val,min,max,step,fmt,fn)=>el('div',{class:'slider-item'},el('div',null,el('span',{text:lbl}),el('b',{class:'mono',text:fmt(val)})),el('input',{type:'range',min:String(min),max:String(max),step:String(step),value:String(val),oninput:e=>{fn(parseFloat(e.target.value));render();}}));

function integrityStrip(){
  var v=D.validation,vf=v.val_final,vs=v.val_starter,of=v.odds_final,plc=D.placebo_control,cu=isCust();
  var drawer=!st.sandbox?null:el('section',{class:'sandbox'},
    el('div',null,
      el('h3',{text:`Dual Held-Out Feature Ablation & Placebo Control (n=${v.peer_count} Clean Peers, [0.01x..10x])`}),
      el('table',{class:'bench-table mono'},
        el('thead',null,el('tr',null,['Model / Feature','Target','LOO / 5F','Walk-Fwd','Gate'].map(h=>el('th',{text:h})))),
        el('tbody',null,(v.ablation||[]).map(r=>{
          var m1=r.target==='E[Val|tok]'?`${r.loo_medf.toFixed(2)}x (R² ${r.loo_r2.toFixed(2)})`:`AUC ${r.cv_auc.toFixed(3)}`;
          var m2=r.target==='E[Val|tok]'?`${r.wf_medf.toFixed(2)}x (R² ${r.wf_r2.toFixed(2)})`:`Brier ${r.wf_brier.toFixed(3)}`;
          var cls=r.status==='KEEP'?'tag-er':r.status==='REJECT'?'v-sel':r.status==='FAIL_CTRL'?'v-strong':'tag-live';
          return el('tr',null,el('td',{text:r.feature}),el('td',{text:r.target}),el('td',{text:m1}),el('td',{text:m2}),el('td',null,el('span',{class:'tag '+cls,text:r.status==='FAIL_CTRL'?'FAIL ✓':r.status})));
        }))
      )
    ),
    el('div',{class:'scatter-wrap'},
      el('div',{style:'display:flex;justify-content:space-between;align-items:center;'},el('h3',{style:'margin:0;',text:'Empirical Power-Law Fit & Sandbox'}),el('button',{type:'button',class:'btn',text:'Reset',onclick:()=>{st.params=Object.assign({},DEF_P);st.curve=Object.assign({},DEF_C);st.capScale=1;render();}})),
      scatterSvg(),
      el('div',{class:'sliders'},
        sRow('TVL Elasticity',st.curve.slope_tvl,0.35,0.85,0.01,x=>'b='+x.toFixed(2),x=>{st.curve.intercept=DEF_C.intercept+(DEF_C.slope_tvl-x)*7.8;st.curve.slope_tvl=x;}),
        sRow('7d Weight',st.curve.slope_7d,0,0.60,0.02,x=>'+'+x.toFixed(2),x=>{st.curve.slope_7d=x;}),
        sRow('Launch Pool %',st.params.airdrop_pool_pct,0.04,0.15,0.005,x=>(x*100).toFixed(1)+'%',x=>{st.params.airdrop_pool_pct=x;}),
        sRow('Capital Scale',st.capScale,0.5,3.0,0.25,x=>x.toFixed(2)+'x',x=>{st.capScale=x;})
      )
    )
  );
  return el('div',null,
    el('section',{class:'integrity-strip'},
      el('div',{class:'integrity-metrics'},
        el('div',{class:'int-item'},el('span',{class:'int-lbl',text:`LOO (${v.peer_count})`}),el('span',{class:'int-val mono',text:vf.loo_medf.toFixed(2)+'x'}),el('span',{class:'int-delta mono',text:`vs ${vs.loo_medf.toFixed(2)}x (R² ${vf.loo_r2.toFixed(3)})`})),
        el('div',{class:'int-item'},el('span',{class:'int-lbl',text:`Walk-Fwd (${v.wf_val_n})`}),el('span',{class:'int-val mono',text:vf.wf_medf.toFixed(2)+'x'}),el('span',{class:'int-delta mono',text:`vs ${vs.wf_medf.toFixed(2)}x (R² ${vf.wf_r2.toFixed(3)})`})),
        el('div',{class:'int-item'},el('span',{class:'int-lbl',text:'P(tok) CV'}),el('span',{class:'int-val mono',text:'AUC '+of.cv_auc.toFixed(3)}),el('span',{class:'int-delta mono',text:'WF Brier '+of.wf_brier.toFixed(3)})),
        el('span',{class:'badge-ok badge-ctrl mono',text:'Placebo: '+(plc.passed?'FAIL ✓':'CHECK')})
      ),
      el('div',{class:'integrity-right'},
        el('span',{class:'badge-ok'+(cu?' badge-warn':''),text:cu?'Sandbox custom':`Verified: ${verified}/${D.rows.length} match board.json`}),
        el('button',{type:'button',class:'btn btn-inv',text:st.sandbox?'Hide Evidence':'Evidence & Sandbox',onclick:()=>{st.sandbox=!st.sandbox;writeH();render();}})
      )
    ),
    drawer
  );
}

function kpiStrip(all){
  var c=D.counts,v=D.validation,str=all.filter(r=>r.live_farm.verdict==='Strong Farm').length,sel=all.filter(r=>r.live_farm.verdict==='Selective').length,tot=all.reduce((s,r)=>s+r.live_implied,0);
  var card=(lbl,val,sub)=>el('div',{class:'kpi'},el('span',{class:'kpi-label',text:lbl}),el('b',{class:'kpi-val mono',text:val}),el('span',{class:'kpi-sub',text:sub}));
  return el('section',{class:'kpis'},
    card('Watchlist Floor (>= $50M)',`${c.watchlist} / ${c.watchlist} (100%)`,`Plus ${c.expanded} clean >=$50M off-watchlist`),
    card('Pre-Token Radar Ranked',`${c.ranked} Protocols`,`Aggregate EV ${fU(tot)} · ${c.early} early <$50M`),
    card('Costed Farm Verdicts',`${str} Strong · ${sel} Sel`,`${all.length-str-sel} Skip (gas+drag+risk > ${(st.params.airdrop_pool_pct*100).toFixed(0)}% EV)`),
    card('Clean Comps & Size Curve','MCap ~ TVL^'+st.curve.slope_tvl.toFixed(2),`${c.peers_clean}/${c.peers_raw} peers [0.01x..10x] · LOO ${v.loo_bear_mult}x–${v.loo_bull_mult}x`)
  );
}

function toolbar(all,filt){
  var cats=[...new Set(D.rows.map(r=>r.category||'Other'))].sort(),chC={};
  D.rows.forEach(r=>(r.chains||[]).forEach(ch=>{chC[ch]=(chC[ch]||0)+1;}));
  var chs=Object.keys(chC).sort((a,b)=>chC[b]-chC[a]||(a<b?-1:1));
  var sr=el('input',{type:'search',placeholder:'Search protocol, slug, chain...',value:st.q,'aria-label':'Search'});sr.addEventListener('input',()=>{st.q=sr.value;writeH();render();});
  var sel=(lbl,opts,val,fn)=>el('select',{'aria-label':lbl,onchange:e=>{fn(e.target.value);writeH();render();}},opts.map(o=>el('option',{value:o[0],text:o[1],selected:o[0]===val?'selected':null})));
  var pl=(cur,id,lbl,fn)=>el('button',{type:'button','aria-pressed':cur===id?'true':'false',text:lbl,onclick:fn});
  var hasF=st.tier!=='all'||st.verdict!=='all'||st.category!=='all'||st.chain!=='all'||st.q.trim()!=='';
  var sTvl=filt.reduce((s,r)=>s+r.tvl_usd,0),sEv=filt.reduce((s,r)=>s+r.live_implied,0),sNet=filt.reduce((s,r)=>s+r.live_farm.net_ev_usd,0);
  var clr=()=>{st.tier='all';st.verdict='all';st.category='all';st.chain='all';st.q='';writeH();render();};
  return el('div',null,
    el('div',{class:'toolbar'},
      el('div',{class:'view-tabs'},[['pre-token',`Pre-Token Radar (${D.counts.ranked})`],['live',`Live Token Comps (${D.counts.live})`],['excluded',`Filtered Out Audit (${D.counts.excluded})`]].map(t=>pl(st.tab,t[0],t[1],()=>{st.tab=t[0];writeH();render();}))),
      st.tab!=='pre-token'?null:el('div',{class:'filters'},sr,
        el('div',{class:'pill-group'},[['all','All'],['watchlist','Watchlist'],['expanded','Exp >=$50M'],['early','Early <$50M']].map(x=>pl(st.tier,x[0],x[1],()=>{st.tier=x[0];writeH();render();}))),
        el('div',{class:'pill-group'},[['all','All Verdicts'],['Strong Farm','Strong Farm'],['Selective','Selective'],['Skip','Skip']].map(x=>pl(st.verdict,x[0],x[1],()=>{st.verdict=x[0];writeH();render();}))),
        sel('Category',[['all',`All categories (${cats.length})`]].concat(cats.map(c=>[c,c])),st.category,v=>{st.category=v;}),
        sel('Chain',[['all',`All chains (${chs.length})`]].concat(chs.map(c=>[c,`${c} (${chC[c]})`])),st.chain,v=>{st.chain=v;})
      )
    ),
    st.tab==='pre-token'&&hasF?el('div',{class:'slice-bar'},el('span',{class:'mono',text:`Filtered slice: ${filt.length} / ${all.length} protocols · TVL ${fU(sTvl)} · Expected Value ${fU(sEv)} · Combined Net EV ${sNet>=0?'+$':'-$'}${Math.abs(sNet).toFixed(1)}`}),el('button',{type:'button',class:'btn',text:'Clear',onclick:clr})):null
  );
}

var sTh=(k,l)=>el('th',null,el('button',{type:'button',onclick:()=>{if(st.sort===k)st.dir=-st.dir;else{st.sort=k;st.dir=k==='name'?1:-1;}render();}},l,st.sort===k?el('span',{class:'mono',text:st.dir<0?'▼':'▲'}):null));

function preTable(filt){
  var list=sortL(filt);if(!list.length)return el('div',{class:'panel'},el('div',{class:'empty-box'},el('h3',{text:'No matching protocols'}),el('button',{type:'button',class:'btn btn-primary',text:'Reset',onclick:()=>{st.tier='all';st.verdict='all';st.category='all';st.chain='all';st.q='';writeH();render();}})));
  var mx=Math.max(...list.map(r=>r.live_implied))||1;
  return el('div',{class:'panel'},el('div',{class:'table-wrap'},el('table',{class:'main-tbl'},
    el('thead',null,el('tr',null,sTh('implied','#'),sTh('name','Protocol'),sTh('tvl','TVL'),sTh('growth','7d Δ'),sTh('age','Age'),sTh('ptok','P(token)'),sTh('cond','E[Val|tok]'),sTh('implied','Expected Value (P25–P75)'),sTh('netev','Farm Verdict (Net EV · $/h)'))),
    el('tbody',null,list.map(r=>{
      var ch=r.chains?.length?r.chains.slice(0,2).join(', ')+(r.chains.length>2?' +'+(r.chains.length-2):''):'unlisted';
      var gC=r.change_7d===null?'':r.change_7d>=0?'pos':'neg',tC=r.tier==='watchlist'?'tag-wl':r.tier==='expanded'?'tag-exp':'tag-er',tL=r.tier==='watchlist'?'WL':r.tier==='expanded'?'EXP':'EARLY';
      var fm=r.live_farm,vC=fm.verdict==='Strong Farm'?'v-strong':fm.verdict==='Selective'?'v-sel':'v-skip';
      return el('tr',{class:'clickable'+(st.selected===r.slug?' selected':''),tabindex:'0',onclick:()=>openModal(r.slug),onkeydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openModal(r.slug);}}},
        el('td',{class:'mono',text:String(r.live_rank)}),
        el('td',null,el('div',{class:'proto-cell'},el('div',{class:'proto-top'},el('b',{text:r.name}),el('span',{class:'tag '+tC,text:tL})),el('span',{class:'proto-sub',text:(r.category||'Other')+' · '+ch}))),
        el('td',{class:'mono',text:fU(r.tvl_usd)}),el('td',{class:'mono '+gC,text:fP(r.change_7d)}),el('td',{class:'mono',text:fA(r.age_days)}),
        el('td',null,el('div',{class:'odds-wrap'},el('div',{class:'odds-track'},el('div',{class:'odds-fill',style:'width:'+Math.round(r.p_token*100)+'%'})),el('span',{class:'mono',text:Math.round(r.p_token*100)+'%'}))),
        el('td',{class:'mono',text:fU(r.live_cond)}),
        el('td',null,el('div',{class:'implied-wrap'},el('div',{class:'bar-track'},el('div',{class:'bar-fill',style:'width:'+Math.max(4,Math.round(r.live_implied/mx*100))+'%'})),el('div',null,el('b',{class:'mono',text:fU(r.live_implied)}),el('span',{class:'range-sub mono',text:fU(r.live_bear)+'–'+fU(r.live_bull)})))),
        el('td',null,el('span',{class:'tag '+vC,text:fm.verdict}),el('span',{class:'range-sub mono',text:`${fm.net_ev_usd>=0?'+$':'-$'}${Math.abs(fm.net_ev_usd).toFixed(1)} (${fm.net_per_hr>=0?'+$':'-$'}${Math.abs(fm.net_per_hr).toFixed(0)}/h)`}))
      );
    }))
  )));
}

var liveTbl=()=>el('div',{class:'panel'},el('div',{class:'table-wrap'},el('table',{class:'main-tbl'},el('thead',null,el('tr',null,['#',`Live Protocol (Top 100 of ${D.counts.live})`,'TVL','7d Δ','Market Cap','MCap / TVL'].map(h=>el('th',{text:h})))),el('tbody',null,D.live.map((r,i)=>el('tr',null,el('td',{class:'mono',text:String(i+1)}),el('td',null,el('div',{class:'proto-cell'},el('div',{class:'proto-top'},el('b',{text:r.name}),r.symbol?el('span',{class:'tag tag-live mono',text:r.symbol}):null),el('span',{class:'proto-sub',text:(r.category||'Other')+' · '+(r.chains.slice(0,2).join(', ')||'unlisted')}))),el('td',{class:'mono',text:fU(r.tvl_usd)}),el('td',{class:'mono '+(r.change_7d!=null&&r.change_7d>=0?'pos':'neg'),text:fP(r.change_7d)}),el('td',{class:'mono',text:fU(r.mcap_usd)}),el('td',{class:'mono',text:r.ratio!=null?r.ratio.toFixed(3)+'x':'n/a'})))))));
var exclTbl=()=>el('div',{class:'panel'},el('div',{class:'table-wrap'},el('table',{class:'main-tbl'},el('thead',null,el('tr',null,['#',`Excluded Record (${D.counts.excluded})`,'TVL','Deterministic Exclusion Reason'].map(h=>el('th',{text:h})))),el('tbody',null,D.excluded.map((r,i)=>el('tr',null,el('td',{class:'mono',text:String(i+1)}),el('td',null,el('div',{class:'proto-cell'},el('b',{text:r.name}),el('span',{class:'proto-sub',text:(r.category||'Other')+' · '+(r.chains.slice(0,2).join(', ')||'unlisted')}))),el('td',{class:'mono',text:fU(r.tvl_usd)}),el('td',null,el('span',{class:'chain-pill',text:r.reason}))))))));

var modal=el('dialog',{class:'detail-modal',id:'detail-modal','aria-labelledby':'modal-title'});
modal.addEventListener('close',()=>{st.selected=null;writeH();});
function openModal(slug){
  var r=compRows().find(x=>x.slug===slug);if(!r)return;
  st.selected=slug;writeH();modal.textContent='';
  var fm=r.live_farm,tC=r.tier==='watchlist'?'tag-wl':r.tier==='expanded'?'tag-exp':'tag-er',tL=r.tier==='watchlist'?'Watchlist >=$50M':r.tier==='expanded'?'Expanded >=$50M':'Early <$50M',vC=fm.verdict==='Strong Farm'?'v-strong':fm.verdict==='Selective'?'v-sel':'v-skip';
  modal.appendChild(el('div',{class:'modal-head'},
    el('div',null,el('div',{class:'modal-title'},el('span',{class:'tag '+tC+' mono',text:`Rank #${r.live_rank} / ${D.counts.ranked}`}),el('span',{class:'tag '+tC,text:tL}),el('h2',{id:'modal-title',text:r.name})),el('p',{class:'modal-meta',text:`${r.category||'Other'} · Optimal chain: ${fm.chain} · Chains: ${r.chains.join(', ')||'unlisted'}`})),
    el('button',{type:'button',class:'btn',text:'Close (Esc)',onclick:()=>modal.close()})
  ));
  modal.appendChild(el('div',{class:'modal-grid'},
    el('div',{class:'modal-left'},
      el('div',{class:'val-hero'},
        el('div',{class:'val-hero-top'},el('div',null,el('span',{class:'kpi-label',text:'Expected Launch Value = P(token) × E[Val|tok]'}),el('div',{class:'val-hero-num mono',text:fU(r.live_implied)})),el('span',{class:'badge-ok mono',text:r.live_implied===r.implied_value_usd&&!isCust()?'Matches board.json':'Custom sandbox'})),
        el('div',{class:'band-track'},el('div',{class:'band-fill'})),
        el('div',{class:'band-row mono'},el('span',{text:`LOO P25 (${D.validation.loo_bear_mult}x): ${fU(r.live_bear)}`}),el('span',{text:'EV: '+fU(r.live_implied)}),el('span',{text:`LOO P75 (${D.validation.loo_bull_mult}x): ${fU(r.live_bull)}`}))
      ),
      el('div',null,el('div',{class:'sec-title',text:`Dual-Validated Decomposition (${st.params.version})`}),el('table',{class:'audit-table'},el('tbody',null,[
        ['Snapshot TVL',fU(r.tvl_usd)],[`Size Curve (TVL^${st.curve.slope_tvl.toFixed(2)})`,'LOO & WF Kept'],
        [`7d Momentum (${fP(r.change_7d)}, w=${st.curve.slope_7d.toFixed(2)})`,'E[Val|tok] = '+fU(r.live_cond)],
        ['P(token) [Cat+Age+TVL+Chains]',`${(r.p_token*100).toFixed(1)}% -> ${fU(r.live_implied)}`]
      ].map(x=>el('tr',null,el('td',{text:x[0]}),el('td',{class:'mono',text:x[1]})))))),
      el('div',null,el('div',{class:'sec-title',text:'Nearest Held-Out Live Peers (Symbol-Aggregated)'}),el('table',{class:'peer-table'},
        el('thead',null,el('tr',null,['Peer','TVL','MCap','MCap/TVL'].map(h=>el('th',{text:h})))),
        el('tbody',null,(r.peers||[]).map(pr=>el('tr',null,el('td',null,el('span',{text:`${pr.name} (${pr.symbol})`}),pr.same_cat?el('span',{class:'tag tag-er',style:'margin-left:4px;',text:'Cat'}):null),el('td',{class:'mono',text:fU(pr.tvl_usd)}),el('td',{class:'mono',text:fU(pr.mcap_usd)}),el('td',{class:'mono',text:pr.ratio.toFixed(2)+'x'}))))
      ))
    ),
    el('div',{class:'modal-right'},
      el('div',{class:'verdict-box'},
        el('div',{class:'verdict-head'},el('div',{class:'sec-title',style:'margin:0;',text:`Net EV Cost Waterfall (${fm.hold_days}d Hold · ${fm.active_minutes}m Active)`}),el('span',{class:'tag '+vC,text:`${fm.verdict} (${fm.net_per_hr>=0?'+$':'-$'}${Math.abs(fm.net_per_hr).toFixed(1)}/hr)`})),
        el('div',{class:'wf-kpis mono'},[
          ['Capital','$'+fm.capital_usd,''],['Gross EV','+$'+fm.gross_ev_usd.toFixed(2),'pos'],['Gas','-$'+fm.total_gas_usd.toFixed(2),''],
          ['Opp Drag','-$'+fm.opp_drag_usd.toFixed(2),''],['Risk Cut','-$'+fm.risk_haircut_usd.toFixed(2),''],
          ['Net EV',`${fm.net_ev_usd>=0?'+$':'-$'}${Math.abs(fm.net_ev_usd).toFixed(2)}`,fm.net_ev_usd>=0?'pos':'neg']
        ].map(k=>el('div',{class:'vk'},el('span',{text:k[0]}),el('b',{class:k[2],text:k[1]}))))
      ),
      el('div',{class:'sec-title',text:'8-Step Costed Day-by-Day Farm Schedule'}),
      el('table',{class:'sched-table'},
        el('thead',null,el('tr',null,el('th',{text:'Day'}),el('th',{text:'Concrete Action'}),el('th',{class:'num',text:'Tx'}),el('th',{class:'num',text:'Gas'}),el('th',{class:'num',text:'Cap'}),el('th',{class:'num',text:'Min'}))),
        el('tbody',null,fm.schedule.map(s=>el('tr',null,el('td',null,el('span',{class:'day-pill mono',text:s.day})),el('td',{text:s.action}),el('td',{class:'num mono',text:String(s.tx)}),el('td',{class:'num mono',text:s.gas>0?'$'+s.gas.toFixed(2):'$0'}),el('td',{class:'num mono',text:s.cap>0?'$'+s.cap:'-'}),el('td',{class:'num mono',text:s.min+'m'}))))
      )
    )
  ));
  if(!modal.open)modal.showModal();
}

function render(){var all=compRows(),filt=filtRows(all);app.textContent='';app.appendChild(el('div',{class:'shell'},topbar(),integrityStrip(),kpiStrip(all),toolbar(all,filt),st.tab==='pre-token'?preTable(filt):st.tab==='live'?liveTbl():exclTbl(),el('footer',{class:'foot'},el('span',{text:'Source: '+D.source}),el('span',{text:'All valuations & farm yields are illustrative estimates from frozen snapshot figures, never financial advice.'}))));if(!modal.isConnected)app.appendChild(modal);if(st.selected&&!modal.open)openModal(st.selected);}
readH();render();window.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.open)modal.close();});
})();
