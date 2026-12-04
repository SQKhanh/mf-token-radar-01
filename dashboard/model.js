// Token Launch Radar v3 — Shared Valuation, Dual Held-Out Validation & Costed Farm Engine (Node 22 + Browser).
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.RadarModel=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
var EXCL={Bridge:1,'Canonical Bridge':1,'Liquid Staking':1,'Liquid Restaking':1,'Restaked BTC':1,CEX:1};
var NON_WL={Bridge:1,'Canonical Bridge':1,'Liquid Staking':1,'Liquid Restaking':1,'Restaked BTC':1,CEX:1,'Cross Chain Bridge':1,'Stablecoin Wrapper':1};
var VER_RE=/\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/,WRP_RE=/\b(wrapped|staked|staking)\b/i,EXC_RE=/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
var DEFAULT_PARAMS={version:'radar-v3',peer_ratio_min:0.01,peer_ratio_max:10,ridge_lambda:1,growth_floor:-50,growth_cap:120,odds_prior_k:8,odds_floor:0.08,odds_cap:0.92,unknown_age_days:365,airdrop_pool_pct:0.10,yield_opp_apr:0.01,idle_opp_apr:0.025,base_risk_apr:0.0035,elevated_risk_apr:0.0075};
var clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1e3)/1e3,r4=v=>Math.round(v*1e4)/1e4;
var bySlug=(a,b)=>a<b?-1:a>b?1:0,sig=z=>1/(1+Math.exp(-clamp(z,-20,20))),isNoTok=p=>p.mcap_usd===null&&p.gecko_id===null&&p.symbol===null;
var med=a=>{if(!a.length)return 0;var s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
var ageOf=(asOf,dt)=>{if(!dt)return null;var e=Date.parse(asOf+'T00:00:00Z'),s=Date.parse(dt+'T00:00:00Z');return isFinite(e)&&isFinite(s)?Math.max(0,Math.floor((e-s)/864e5)):null;};
function placeboHash(slug){var h=2166136261>>>0;for(var i=0;i<slug.length;i++){h^=slug.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return((h%20001)/1e4)-1;}
function solveLin(A,b){var n=b.length,M=A.map((r,i)=>r.concat([b[i]]));for(var i=0;i<n;i++){var mr=i;for(var r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[mr][i]))mr=r;var t=M[i];M[i]=M[mr];M[mr]=t;var pv=M[i][i]||1e-12;for(var c=i;c<=n;c++)M[i][c]/=pv;for(var k=0;k<n;k++)if(k!==i){var f=M[k][i];for(var c2=i;c2<=n;c2++)M[k][c2]-=f*M[i][c2];}}return M.map(r=>r[n]);}

function classifyUniverse758(snap){
  var wl={},roots={};snap.watchlist.forEach(s=>{wl[s]=1;});
  snap.protocols.forEach(p=>{if(isNoTok(p))return;var r=p.slug.split('-')[0]||'';if(r.length>=4&&!roots[r])roots[r]=p.symbol||p.gecko_id||p.slug;});
  var ranked=[],live=[],excl=[],rc={};
  snap.protocols.forEach(p=>{
    if(wl[p.slug]){ranked.push({p,tier:'watchlist'});return;}
    if(!isNoTok(p)){live.push(p);return;}
    var c=p.category||'',rt=p.slug.split('-')[0]||'',rs=null;
    if(c==='CEX')rs='Centralized exchange (CEX)';
    else if(NON_WL[c])rs='Wrapper/bridge ('+c+')';
    else if(VER_RE.test(p.name))rs='Versioned release';
    else if(WRP_RE.test(p.name))rs='Wrapped/staked product';
    else if(EXC_RE.test(p.name))rs='Exchange-branded product';
    else if(rt.length>=4&&roots[rt])rs='Live sibling ('+roots[rt]+')';
    if(rs){rc[rs]=(rc[rs]||0)+1;excl.push({slug:p.slug,name:p.name,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,reason:rs});}
    else ranked.push({p,tier:p.tvl_usd>=snap.floor_usd?'expanded':'early'});
  });
  excl.sort((a,b)=>b.tvl_usd-a.tvl_usd||bySlug(a.slug,b.slug));
  return{ranked,live,excluded:excl,reasonCounts:rc};
}

function cleanLivePeers(protocols,asOf,params){
  var prm=params||DEFAULT_PARAMS,bySym={},raw=0,drop=0,clean=[];
  protocols.forEach(p=>{if(!p.symbol)return;var k=p.symbol.toUpperCase();(bySym[k]=bySym[k]||[]).push(p);});
  Object.keys(bySym).sort().forEach(sym=>{
    var ms=bySym[sym];if(!ms.some(m=>m.mcap_usd>0))return;
    var ok=ms.filter(m=>!EXCL[m.category||'']&&m.tvl_usd>0).sort((a,b)=>b.tvl_usd-a.tvl_usd||bySlug(a.slug,b.slug));
    if(!ok.length)return;
    var ld=ok[0],tvl=ms.reduce((s,m)=>s+Math.max(0,m.tvl_usd),0),mc=Math.max(...ms.map(m=>m.mcap_usd||0));
    if(tvl<=0||mc<=0)return;raw++;var ratio=mc/tvl;
    if(ratio<prm.peer_ratio_min||ratio>prm.peer_ratio_max){drop++;return;}
    var dts=ms.map(m=>m.listed_at).filter(Boolean).sort(),ed=dts.length?dts[0]:null,cs={};
    ms.forEach(m=>m.chains.forEach(c=>{cs[c]=1;}));
    clean.push({symbol:sym,slug:ld.slug,name:ld.name,category:ld.category||'Other',tvl_usd:tvl,mcap_usd:mc,ratio:r4(ratio),modules:ms.length,x:Math.log10(tvl),y:Math.log10(mc),g:clamp(ld.change_7d===null?0:ld.change_7d,prm.growth_floor,prm.growth_cap)/100,listed_at:ed,age:ed?ageOf(asOf,ed):null,chains:Object.keys(cs).length,placebo:placeboHash(ld.slug)});
  });
  clean.sort((a,b)=>b.tvl_usd-a.tvl_usd||bySlug(a.slug,b.slug));
  return{clean,rawCount:raw,droppedCount:drop};
}

function fitRidgeCurve(tr,fns,lam,useCat){
  var d=1+fns.length,XtX=Array.from({length:d},()=>new Array(d).fill(0)),Xty=new Array(d).fill(0);
  tr.forEach(p=>{var v=[1,...fns.map(f=>f(p))];for(var r=0;r<d;r++){Xty[r]+=v[r]*p.y;for(var c=0;c<d;c++)XtX[r][c]+=v[r]*v[c];}});
  for(var k=1;k<d;k++)XtX[k][k]+=lam;
  var w=solveLin(XtX,Xty),off={};
  if(useCat){var byC={};tr.forEach(p=>{var pd=[1,...fns.map(f=>f(p))].reduce((s,x,i)=>s+x*w[i],0);(byC[p.category]=byC[p.category]||[]).push(clamp(p.y-pd,-0.5,0.5));});Object.keys(byC).forEach(c=>{if(byC[c].length>=4)off[c]=(byC[c].length/(byC[c].length+12))*med(byC[c]);});}
  return{weights:w,predict:p=>Math.max(1,Math.pow(10,[1,...fns.map(f=>f(p))].reduce((s,x,i)=>s+x*w[i],0)+(off[p.category]||0)))};
}

function fitSizeCurveModel(peers,prm){var p=prm||DEFAULT_PARAMS,f=fitRidgeCurve(peers,[e=>e.x,e=>e.g],p.ridge_lambda,false);return{intercept:r4(f.weights[0]),slope_tvl:r4(f.weights[1]),slope_7d:r4(f.weights[2]),predict:f.predict};}

function fitTokenOddsModel(tr,fns,useCat,prm){
  var p=prm||DEFAULT_PARAMS,base=tr.reduce((s,x)=>s+x.has_token,0)/Math.max(1,tr.length),tot={},cp={};
  tr.forEach(x=>{var o=tot[x.category]||(tot[x.category]=[0,0]);o[0]+=x.has_token;o[1]++;});
  Object.keys(tot).forEach(c=>{cp[c]=(tot[c][0]+p.odds_prior_k*base)/(tot[c][1]+p.odds_prior_k);});
  var cl=c=>{var pr=clamp(cp[c]!==undefined?cp[c]:base,0.05,0.95);return Math.log(pr/(1-pr));};
  var d=1+fns.length+(useCat?1:0),w=new Array(d).fill(0);
  var vec=x=>{var v=[1,...fns.map(f=>f(x))];if(useCat)v.push(cl(x.category));return v;};
  for(var ep=0;ep<300;ep++){var g=new Array(d).fill(0);for(var i=0;i<tr.length;i++){var v=vec(tr[i]),err=sig(v.reduce((s,a,j)=>s+a*w[j],0))-tr[i].has_token;for(var j=0;j<d;j++)g[j]+=err*v[j];}for(var k=0;k<d;k++)w[k]-=(0.03/tr.length)*(g[k]+(k>0?2*w[k]:0));}
  return{weights:w,baseRate:base,predictSample:x=>clamp(sig(vec(x).reduce((s,a,i)=>s+a*w[i],0)),p.odds_floor,p.odds_cap)};
}

function aucOf(pairs){var pos=pairs.filter(x=>x.y===1),neg=pairs.filter(x=>x.y===0);if(!pos.length||!neg.length)return 0.5;var w=0;pos.forEach(a=>neg.forEach(b=>{w+=a.p>b.p?1:a.p===b.p?0.5:0;}));return w/(pos.length*neg.length);}
var starterPred=pr=>{var g=clamp(pr.g*100,-60,120),age=pr.age===null?365:pr.age;return Math.max(1,0.25*pr.tvl_usd*(1+g/100*0.5)*(0.6+Math.min(age,1095)/1095*0.4));};

function runDualHeldOutValidation(cleanPeers,oddsSamples,params){
  var p=params||DEFAULT_PARAMS;
  var dated=cleanPeers.filter(e=>e.listed_at!==null).sort((a,b)=>a.listed_at<b.listed_at?-1:a.listed_at>b.listed_at?1:bySlug(a.slug,b.slug)),wfSplit=Math.floor(dated.length*0.45);
  var calcR2=(errs,ys)=>{var my=ys.reduce((s,v)=>s+v,0)/ys.length,sst=ys.reduce((s,v)=>s+(v-my)*(v-my),0);return 1-errs.reduce((s,e)=>s+e*e,0)/sst;};
  function evalVal(lbl,fns,useCat,st,custom){
    var looE=[],ys=[];for(var i=0;i<cleanPeers.length;i++){var t=cleanPeers[i],pd=custom?custom(t):fitRidgeCurve(cleanPeers.filter((_,j)=>j!==i),fns,p.ridge_lambda,useCat).predict(t);looE.push(t.y-Math.log10(Math.max(1,pd)));ys.push(t.y);}
    var wfE=[],wYs=[];for(var k=wfSplit;k<dated.length;k++){var tw=dated[k],pw=custom?custom(tw):fitRidgeCurve(dated.slice(0,k),fns,p.ridge_lambda,useCat).predict(tw);wfE.push(tw.y-Math.log10(Math.max(1,pw)));wYs.push(tw.y);}
    return{target:'E[Val|tok]',feature:lbl,status:st,loo_r2:r3(calcR2(looE,ys)),loo_medf:r2(Math.pow(10,med(looE.map(Math.abs)))),wf_r2:r3(calcR2(wfE,wYs)),wf_medf:r2(Math.pow(10,med(wfE.map(Math.abs)))),looErrs:looE};
  }
  var v0=evalVal('Starter (0.25x*g*m)',[],false,'BASELINE',starterPred),v1=evalVal('log10(TVL) Size Curve',[e=>e.x],false,'KEEP');
  var v2=evalVal('+ change_7d (kept)',[e=>e.x,e=>e.g],false,'KEEP'),v3=evalVal('+ listed_at Age',[e=>e.x,e=>Math.min(e.age===null?365:e.age,1095)/1095],false,'REJECT');
  var v4=evalVal('+ log2(Chains)',[e=>e.x,e=>Math.log2(Math.max(1,e.chains))],false,'REJECT'),v5=evalVal('+ Category EB',[e=>e.x],true,'REJECT');
  var vP=evalVal('Placebo (slug hash)',[e=>e.x,e=>e.g,e=>e.placebo],false,'FAIL_CTRL');
  var sLoo=v2.looErrs.slice().sort((a,b)=>a-b),q25=sLoo[Math.floor(sLoo.length*0.25)],q75=sLoo[Math.floor(sLoo.length*0.75)];
  var iqr=v2.looErrs.filter(e=>e>=q25&&e<=q75).length/v2.looErrs.length;

  var dOdds=oddsSamples.filter(x=>x.listed_at!==null).sort((a,b)=>a.listed_at<b.listed_at?-1:a.listed_at>b.listed_at?1:bySlug(a.slug,b.slug)),oSplit=Math.floor(dOdds.length*0.5);
  function evalOdds(lbl,fns,useCat,st){
    var b5=0,p5=[];for(var f=0;f<5;f++){var m=fitTokenOddsModel(oddsSamples.filter((_,i)=>i%5!==f),fns,useCat,p);oddsSamples.filter((_,i)=>i%5===f).forEach(t=>{var pr=m.predictSample(t);b5+=Math.pow(pr-t.has_token,2);p5.push({y:t.has_token,p:pr});});}
    var bw=0,pw=[];for(var k=oSplit;k<dOdds.length;k+=25){var mw=fitTokenOddsModel(dOdds.slice(0,k),fns,useCat,p);dOdds.slice(k,Math.min(dOdds.length,k+25)).forEach(t=>{var pr=mw.predictSample(t);bw+=Math.pow(pr-t.has_token,2);pw.push({y:t.has_token,p:pr});});}
    return{target:'P(token)',feature:lbl,status:st,cv_auc:r3(aucOf(p5)),cv_brier:r4(b5/oddsSamples.length),wf_auc:r3(aucOf(pw)),wf_brier:r4(bw/pw.length)};
  }
  var o0=evalOdds('Base Rate',[],false,'BASELINE'),o1=evalOdds('Cat+Age+TVL+Chains',[x=>x.x_age,x=>x.x_tvl,x=>x.x_chains],true,'KEEP'),oP=evalOdds('+ Placebo (slug hash)',[x=>x.x_age,x=>x.x_tvl,x=>x.x_chains,x=>x.placebo],true,'FAIL_CTRL');
  var strip=o=>{var c=Object.assign({},o);delete c.looErrs;return c;};
  return{peer_count:cleanPeers.length,wf_val_n:dated.length-wfSplit,odds_n:oddsSamples.length,wf_odds_n:dOdds.length-oSplit,loo_bear_mult:r2(Math.pow(10,q25)),loo_bull_mult:r2(Math.pow(10,q75)),loo_iqr_cov_pct:r2(iqr*100),val_final:strip(v2),val_starter:strip(v0),val_placebo:strip(vP),odds_base:o0,odds_final:o1,odds_placebo:oP,ablation:[v0,v1,v2,v3,v4,v5,vP].map(strip).concat([o0,o1,oP])};
}

function runPlaceboControl(v){var vw=v.val_placebo.loo_r2<v.val_final.loo_r2&&v.val_placebo.wf_r2<v.val_final.wf_r2,ow=v.odds_placebo.cv_brier>=v.odds_final.cv_brier&&v.odds_placebo.wf_brier>=v.odds_final.wf_brier;return{passed:vw&&ow,val_placebo_rejected:vw,odds_placebo_rejected:ow};}
function selectNearestLivePeers(p,peers){var cat=p.category||'Other',lx=Math.log10(Math.max(1,p.tvl_usd));return peers.map(e=>({e,d:Math.abs(lx-e.x)+(e.category===cat?0:0.65)})).sort((a,b)=>a.d-b.d||bySlug(a.e.slug,b.e.slug)).slice(0,4).map(x=>{var e=x.e;return{slug:e.slug,name:e.name,symbol:e.symbol,category:e.category,tvl_usd:e.tvl_usd,mcap_usd:e.mcap_usd,ratio:e.ratio,same_cat:e.category===cat};});}
var gasOf=ch=>ch==='Ethereum'?{f:3,e:12,w:6,x:10,tier:'Ethereum L1'}:(ch==='Bitcoin'||ch==='Bittensor')?{f:2,e:4,w:2,x:4,tier:'L1 Network'}:{f:0.20,e:0.30,w:0.12,x:0.30,tier:'Low-Fee Chain'};
function pickChains(cs){if(!cs||!cs.length)return{p:'primary chain',s:null};var low=c=>c!=='Ethereum'&&c!=='Bitcoin'&&c!=='Bittensor',p=cs.find(low)||cs[0],s=cs.find(c=>c!==p&&low(c))||cs.find(c=>c!==p)||null;return{p,s};}

function catAction(p,ch,cap){
  var c=(p.category||'').toLowerCase(),n=p.name;
  if(c.includes('risk curator'))return{e:`Deposit $${cap} USDC into ${n}'s flagship curated vault on ${ch}.`,w1:`Compound accrued yield in ${n} vault on ${ch}.`,wN:`Rotate 10% between ${n} markets on ${ch} weekly.`,r:`Audit borrower utilization & caps on ${n}'s app.`};
  if(c.includes('lend')||c.includes('cdp')||c.includes('collateral'))return{e:`Supply $${cap} USDC collateral on ${n} (${ch}) & borrow 25%.`,w1:`Verify LTV < 40% and repay $15 slice on ${n} (${ch}).`,wN:`Cycle $15 borrow/repay weekly on ${n} (${ch}).`,r:`Keep health factor > 2.0; verify ${n} rewards page.`};
  if(c.includes('dex')||c.includes('liquidity manager'))return{e:`Provide $${cap} correlated LP on ${n} (${ch}) & stake receipt.`,w1:`Execute one $30 organic swap on ${n} (${ch}).`,wN:`Harvest & rebalance LP fees weekly on ${n} (${ch}).`,r:`Use correlated pairs to limit IL; check ${n} pools.`};
  if(c.includes('rwa'))return{e:`Mint $${cap} of ${n}'s tokenized yield asset on ${ch}.`,w1:`Verify yield accrual & receipt token on ${n} (${ch}).`,wN:`Compound distributions or post as collateral on ${ch}.`,r:`Check redemption queue & KYC terms on ${n} portal.`};
  if(c.includes('basis'))return{e:`Mint $${cap} of ${n}'s delta-neutral asset on ${ch} & stake.`,w1:`Confirm funding yield accrual on ${n} (${ch}).`,wN:`Execute partial claim/restake weekly on ${n} (${ch}).`,r:`Monitor reserve backing & funding risk on ${n}.`};
  if(c.includes('derivative')||c.includes('option'))return{e:`Deposit $${cap} USDC margin on ${n} (${ch}), open <=2x hedge.`,w1:`Place two maker limit orders on ${n} (${ch}).`,wN:`Settle realized PnL & rotate orders weekly on ${n}.`,r:`Cap leverage <=2x with stop-losses on ${n} app.`};
  if(c.includes('prediction'))return{e:`Fund $${cap} USDC on ${n} (${ch}), post 2 maker quotes.`,w1:`Monitor open order fills across active markets on ${n}.`,wN:`Settle resolved shares & add 2 weekly orders on ${n}.`,r:`Avoid thin binary tails; claim via ${n} official URL.`};
  return{e:`Deposit $${cap} USDC into ${n}'s core vault on ${ch} & hold shares.`,w1:`Verify snapshot receipt balance on ${n} (${ch}).`,wN:`Compound yield or run small deposit/claim on ${n}.`,r:`Audit timelocks & withdrawal queues on ${n} app.`};
}

function buildCostedFarmPlan(p,ageDays,impliedEv,pTok,params,capScale){
  var prm=params||DEFAULT_PARAMS,sc=capScale||1,cs=pickChains(p.chains),ch=cs.p,sec=cs.s,gas=gasOf(ch);
  var cap=Math.round((p.tvl_usd>=25e7?2500:p.tvl_usd>=5e7?1000:500)*sc);
  var hold=(ageDays!==null&&ageDays<180)||(p.change_7d||0)>=20?60:(ageDays!==null&&ageDays<365?45:30),wks=Math.max(4,Math.floor(hold/7)),rem=Math.max(2,wks-2);
  var totGas=r2(gas.f+gas.e+gas.w*wks+gas.x),cl=(p.category||'').toLowerCase();
  var nonY=cl.includes('prediction')||cl.includes('derivative')||cl.includes('payment')||cl.includes('insurance');
  var opp=r2(cap*(nonY?prm.idle_opp_apr:prm.yield_opp_apr)*(hold/365));
  var hiRisk=(ageDays!==null&&ageDays<365)||cl.includes('dex')||cl.includes('derivative');
  var risk=r2(cap*(hiRisk?prm.elevated_risk_apr:prm.base_risk_apr)*(hold/365));
  var cost=r2(totGas+opp+risk),gross=r2(cap*((impliedEv*prm.airdrop_pool_pct)/Math.max(1,p.tvl_usd))),net=r2(gross-cost);
  var mins=27+wks*5,nph=r2(net/(mins/60));
  var verd=net>=5&&nph>=8&&pTok>=0.45?'Strong Farm':(net>0||(net>=-2&&pTok>=0.45&&totGas<=3))?'Selective':'Skip';
  var a=catAction(p,ch,cap),secN=sec?` + $${Math.round(cap*0.2)} touchpoint on ${sec}`:'';
  var sched=[
    {day:'Day 0',action:`Isolate farming wallet & verify ${p.name} official contracts.`,tx:0,gas:0,cap:0,min:5},
    {day:'Day 0',action:`Fund $${cap} USDC + gas buffer on ${ch} (${gas.tier}).`,tx:1,gas:gas.f,cap:cap,min:5},
    {day:'Day 1',action:a.e,tx:2,gas:gas.e,cap:cap,min:12},
    {day:'Day 7',action:a.w1,tx:1,gas:gas.w,cap:cap,min:5},
    {day:'Day 14',action:a.wN.replace(' weekly','')+secN+'.',tx:sec?2:1,gas:gas.w,cap:cap,min:5},
    {day:`Days 21–${wks*7}`,action:`${a.wN} (${rem} more weekly cycles).`,tx:rem,gas:r2(gas.w*rem),cap:cap,min:rem*5},
    {day:`Day ${hold}`,action:`${a.r} Confirm ${p.name} points snapshot.`,tx:0,gas:0,cap:cap,min:10},
    {day:`Day ${hold+1}`,action:`Log tx ledger & $${cost.toFixed(2)} total cost; unwind.`,tx:1,gas:gas.x,cap:0,min:5}
  ];
  var steps=sched.map(st=>{var s=`${st.day} | ${st.action} (${st.tx} tx). Cost: $${st.gas.toFixed(2)} gas${st.cap>0?' + $'+st.cap+' cap':''}. Time: ${st.min}m.`;return s.length>600?s.slice(0,596)+'...':s.length<20?s+' Check official portal.':s;});
  return{meta:{verdict:verd,chain:ch,chain_tier:gas.tier,secondary_chain:sec,capital_usd:cap,hold_days:hold,weeks:wks,total_tx:sched.reduce((s,x)=>s+x.tx,0),total_gas_usd:totGas,opp_drag_usd:opp,risk_haircut_usd:risk,total_cost_usd:cost,gross_ev_usd:gross,net_ev_usd:net,net_per_hr:nph,active_minutes:mins,schedule:sched},steps};
}

function scoreSingleRow(row,curve,params,capScale){
  var prm=params||DEFAULT_PARAMS,g=clamp(row.change_7d===null?0:row.change_7d,prm.growth_floor,prm.growth_cap)/100;
  var cond=Math.max(1,Math.round(Math.pow(10,curve.intercept+curve.slope_tvl*Math.log10(Math.max(1,row.tvl_usd))+curve.slope_7d*g)));
  var imp=Math.max(1,Math.round(cond*row.p_token));
  return{cond_fdv_usd:cond,implied_value_usd:imp,farm:buildCostedFarmPlan(row,row.age_days,imp,row.p_token,prm,capScale||1).meta};
}

function buildRadar(snap,customParams){
  var params=Object.assign({},DEFAULT_PARAMS,customParams||{}),part=classifyUniverse758(snap),pr=cleanLivePeers(snap.protocols,snap.as_of,params),peers=pr.clean,curve=fitSizeCurveModel(peers,params),oSamples=[];
  snap.protocols.forEach(p=>{if(NON_WL[p.category||'']||VER_RE.test(p.name)||WRP_RE.test(p.name)||EXC_RE.test(p.name))return;var age=ageOf(snap.as_of,p.listed_at);oSamples.push({slug:p.slug,category:p.category||'Other',has_token:isNoTok(p)?0:1,listed_at:p.listed_at,x_age:Math.min(Math.max(age===null?params.unknown_age_days:age,0),1460)/365-1,x_tvl:Math.log10(Math.max(1,p.tvl_usd))-7.5,x_chains:Math.log2(Math.max(1,p.chains.length)),placebo:placeboHash(p.slug)});});
  var oFit=fitTokenOddsModel(oSamples,[x=>x.x_age,x=>x.x_tvl,x=>x.x_chains],true,params);
  var val=runDualHeldOutValidation(peers,oSamples,params),plc=runPlaceboControl(val);
  var scored=part.ranked.map(it=>{
    var p=it.p,age=ageOf(snap.as_of,p.listed_at);
    var pTok=r4(oFit.predictSample({category:p.category||'Other',x_age:Math.min(Math.max(age===null?params.unknown_age_days:age,0),1460)/365-1,x_tvl:Math.log10(Math.max(1,p.tvl_usd))-7.5,x_chains:Math.log2(Math.max(1,p.chains.length))}));
    var g=clamp(p.change_7d===null?0:p.change_7d,params.growth_floor,params.growth_cap)/100;
    var cond=Math.max(1,Math.round(Math.pow(10,curve.intercept+curve.slope_tvl*Math.log10(Math.max(1,p.tvl_usd))+curve.slope_7d*g)));
    var imp=Math.max(1,Math.round(cond*pTok));
    return{p,tier:it.tier,age,pToken:pTok,condFdv:cond,implied:imp,bear:Math.max(1,Math.round(imp*val.loo_bear_mult)),bull:Math.max(1,Math.round(imp*val.loo_bull_mult)),fp:buildCostedFarmPlan(p,age,imp,pTok,params,1),peers:selectNearestLivePeers(p,peers)};
  });
  scored.sort((a,b)=>b.implied-a.implied||bySlug(a.p.slug,b.p.slug));
  var board=scored.map((it,i)=>({rank:i+1,slug:it.p.slug,name:it.p.name,tier:it.tier,category:it.p.category,chains:it.p.chains,tvl_usd:it.p.tvl_usd,change_7d:it.p.change_7d,age_days:it.age,p_token:it.pToken,cond_fdv_usd:it.condFdv,implied_value_usd:it.implied,bear_value_usd:it.bear,bull_value_usd:it.bull,farm_verdict:it.fp.meta.verdict,net_ev_usd:it.fp.meta.net_ev_usd,net_per_hr:it.fp.meta.net_per_hr,farm_steps:it.fp.steps}));
  var liveSorted=part.live.slice().sort((a,b)=>(b.mcap_usd||-1)-(a.mcap_usd||-1)||b.tvl_usd-a.tvl_usd||bySlug(a.slug,b.slug)).slice(0,100).map(p=>({slug:p.slug,name:p.name,symbol:p.symbol,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,mcap_usd:p.mcap_usd,ratio:p.mcap_usd>0&&p.tvl_usd>0?r4(p.mcap_usd/p.tvl_usd):null}));
  var counts={total:snap.protocols.length,watchlist:board.filter(r=>r.tier==='watchlist').length,expanded:board.filter(r=>r.tier==='expanded').length,early:board.filter(r=>r.tier==='early').length,ranked:board.length,live:part.live.length,excluded:part.excluded.length,peers_raw:pr.rawCount,peers_clean:peers.length,peers_dropped:pr.droppedCount,verdict_strong:board.filter(r=>r.farm_verdict==='Strong Farm').length,verdict_selective:board.filter(r=>r.farm_verdict==='Selective').length,verdict_skip:board.filter(r=>r.farm_verdict==='Skip').length};
  var audit={model:params.version,as_of:snap.as_of,counts,exclusion_reasons:part.reasonCounts,peer_filter:{rule:'0.01 <= mcap/agg_tvl <= 10.0',raw:pr.rawCount,kept:peers.length,dropped:pr.droppedCount},curve:{intercept:curve.intercept,slope_tvl:curve.slope_tvl,slope_7d:curve.slope_7d},validation:val,placebo_control:plc};
  var payload={as_of:snap.as_of,source:snap.source,floor_usd:snap.floor_usd,params,curve:audit.curve,counts,validation:val,placebo_control:plc,scatter:peers.map(e=>[r3(e.x),r3(e.y),e.symbol]),rows:scored.map((it,i)=>({rank:i+1,slug:it.p.slug,name:it.p.name,tier:it.tier,category:it.p.category,chains:it.p.chains,tvl_usd:it.p.tvl_usd,change_7d:it.p.change_7d,age_days:it.age,p_token:it.pToken,cond_fdv_usd:it.condFdv,implied_value_usd:it.implied,bear_value_usd:it.bear,bull_value_usd:it.bull,farm:it.fp.meta,peers:it.peers})),live:liveSorted,excluded:part.excluded};
  return{board,payload,audit};
}

function verifyBoardIntegrity(board,snap){
  if(!Array.isArray(board)||board.length<100||board.length>4e3)return'row count out of range';
  var val={},seen={};snap.protocols.forEach(p=>{val[p.slug]=1;});
  for(var i=0;i<board.length;i++){
    var r=board[i];if(!val[r.slug]||seen[r.slug])return'bad slug '+r.slug;seen[r.slug]=1;
    if(r.rank!==i+1||!Number.isSafeInteger(r.implied_value_usd)||r.implied_value_usd<=0||r.implied_value_usd>1e14)return'bad row '+r.slug;
    if(i>0&&r.implied_value_usd>board[i-1].implied_value_usd)return'sort broken';
    if(!Array.isArray(r.farm_steps)||r.farm_steps.length<3||r.farm_steps.length>12)return'bad steps';
    for(var j=0;j<r.farm_steps.length;j++){var l=r.farm_steps[j].trim().length;if(l<20||l>600)return'bad step len';}
  }
  for(var k=0;k<snap.watchlist.length;k++)if(!seen[snap.watchlist[k]])return'missing watchlist';
  return board[0].implied_value_usd===board[board.length-1].implied_value_usd?'flat values':null;
}

return{DEFAULT_PARAMS,classifyUniverse758,cleanLivePeers,fitSizeCurveModel,fitTokenOddsModel,runDualHeldOutValidation,runPlaceboControl,selectNearestLivePeers,buildCostedFarmPlan,scoreSingleRow,buildRadar,verifyBoardIntegrity};
});
