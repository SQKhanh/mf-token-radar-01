// Token Launch Radar v9 — 758 Ledger, Blind Signed-Quantile LOO-95/WF-47, 12-Seed Placebo & Crowding-Adjusted Farm Economics.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.RadarModel=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
var EXCL={Bridge:1,'Canonical Bridge':1,'Liquid Staking':1,'Liquid Restaking':1,'Restaked BTC':1,CEX:1};
var NON_WL=Object.assign({'Cross Chain Bridge':1,'Stablecoin Wrapper':1},EXCL);
var VER_RE=/\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/,WRP_RE=/\b(wrapped|staked|staking)\b/i,EXC_RE=/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
var DEFAULT_PARAMS={version:'radar-v9',train_ratio_min:0.01,train_ratio_max:10,huber_delta:0.5,ridge_lambda:0.1,wf_min_train:30,placebo_seeds:[1,2,3,4,5,6,7,8,9,10,11,12],growth_floor:-50,growth_cap:120,odds_prior_k:8,odds_floor:0.08,odds_cap:0.92,unknown_age_days:365,airdrop_pool_pct:0.10,dil_sensitivity:0.35,tier_caps_usd:[2500,10000,50000],default_cap_usd:10000};
var cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1e3)/1e3,r4=v=>Math.round(v*1e4)/1e4,cp=(o,x)=>Object.assign({},o,x);
var byS=(a,b)=>a<b?-1:a>b?1:0,sig=z=>1/(1+Math.exp(-cl(z,-20,20))),isNoTok=p=>p.mcap_usd===null&&p.gecko_id===null&&p.symbol===null,gTanh=g=>Math.tanh(cl(g===null?0:g,-50,120)/35);
var sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),dot=(v,w)=>v.reduce((s,x,i)=>s+x*w[i],0),pow10=z=>Math.max(1,Math.pow(10,z)),byDate=l=>l.filter(x=>x.listed_at!==null).sort((a,b)=>byS(a.listed_at,b.listed_at)||byS(a.slug,b.slug));
var med=a=>{if(!a.length)return 0;var s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
var ageOf=(asOf,dt)=>{if(!dt)return null;var e=Date.parse(asOf+'T00:00:00Z'),s=Date.parse(dt+'T00:00:00Z');return isFinite(e)&&isFinite(s)?Math.max(0,Math.floor((e-s)/864e5)):null;};
var xAge=(a,u)=>cl(a===null?u:a,0,1460)/365-1;
function sectorOf(cat){
  var c=cat||'Other';if(c==='Privacy')return c;
  if(/Curator|Capital Allocator|Yield|Farm|Liquidity Manager|Indexes|Governance/.test(c))return'Curators & Yield';
  if(/Lending|CDP|Collateral|Insurance/.test(c))return'Lending & CDP';
  if(/Dexs|Derivative|Option|Prediction|Launchpad|Marketplace/.test(c))return'DEX & Derivatives';
  if(/RWA|Basis|Synthetic|Stable|Reserve|CeDeFi|Payment|Card/.test(c))return'RWA & Payments';
  return'Infra & Chains';
}
function permuteIdx(n,sd){var a=[],s=(2166136261^Math.imul(sd,2654435761))>>>0;for(var i=0;i<n;i++)a.push(i);for(var k=n-1;k>0;k--){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;var j=s%(k+1),t=a[k];a[k]=a[j];a[j]=t;}return a;}
function solveLin(A,b){var n=b.length,M=A.map((r,i)=>r.concat([b[i]]));for(var i=0;i<n;i++){var mr=i;for(var r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[mr][i]))mr=r;var t=M[i];M[i]=M[mr];M[mr]=t;var pv=M[i][i]||1e-12;for(var c=i;c<=n;c++)M[i][c]/=pv;for(var k=0;k<n;k++)if(k!==i){var f=M[k][i];for(var c2=i;c2<=n;c2++)M[k][c2]-=f*M[i][c2];}}return M.map(r=>r[n]);}
function protocolCaveat(p){var c=p.category||'';if(c==='Risk Curators'||c==='Onchain Capital Allocator')return{label:'Curator vault',note:'Curated vault; DL records no token.'};if(c==='CDP'||c==='Stablecoin Wrapper')return{label:'Unverified on DL',note:'DL records no token (gecko_id=null); verify externally.'};if(c==='Chain'||c==='Payments'||c==='CeDeFi')return{label:'Infra / DL null',note:'DL records no token; verify fee-only vs token.'};return null;}
function classifyUniverse758(snap){
  var wl={},roots={},ranked=[],live=[],excl=[],rc={};snap.watchlist.forEach(s=>{wl[s]=1;});
  snap.protocols.forEach(p=>{if(isNoTok(p))return;var r=p.slug.split('-')[0]||'';if(r.length>=4&&!roots[r])roots[r]=p.symbol||p.gecko_id||p.slug;});
  var rules=[[p=>(p.category||'')==='CEX'||EXC_RE.test(p.name),()=>'CEX / Exchange-branded'],[p=>/^(Bridge|Canonical Bridge|Cross Chain Bridge)$/.test(p.category||''),()=>'Bridge / Canonical Bridge'],[p=>/^(Liquid Staking|Liquid Restaking|Restaked BTC)$/.test(p.category||''),()=>'Liquid Staking / Restaking'],[p=>(p.category||'')==='Stablecoin Wrapper'||WRP_RE.test(p.name),()=>'Wrapped / Staked'],[p=>VER_RE.test(p.name),()=>'Versioned V2/V3'],[p=>{var r=p.slug.split('-')[0]||'';return r.length>=4&&roots[r];},p=>'Live sibling ('+roots[p.slug.split('-')[0]]+')'],[p=>p.tvl_usd>=snap.floor_usd,()=>'Off-watchlist >=$50M (parent / sub-vault)']];
  snap.protocols.forEach(p=>{if(wl[p.slug]){ranked.push({p,tier:'watchlist'});return;}if(!isNoTok(p)){live.push(p);return;}var m=rules.find(r=>r[0](p)),rs=m?m[1](p):null;if(rs){rc[rs]=(rc[rs]||0)+1;excl.push({slug:p.slug,name:p.name,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,reason:rs});}else ranked.push({p,tier:'early'});});
  excl.sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug));
  return{ranked,live,excluded:excl,reasonCounts:rc};
}
function collectLivePeers(ps,asOf,prm){
  var p=prm||DEFAULT_PARAMS,bySym={},all=[],inB=0,ext=0;
  ps.forEach(x=>{if(!x.symbol)return;var k=x.symbol.toUpperCase();(bySym[k]=bySym[k]||[]).push(x);});
  Object.keys(bySym).sort().forEach(sym=>{
    var ms=bySym[sym];if(!ms.some(m=>m.mcap_usd>0))return;
    var r0=ms.slice().sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug))[0],ok=ms.filter(m=>!EXCL[m.category||'']&&m.tvl_usd>0).sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug));
    if(!ok.length)return;var ld=ok[0],tvl=sum(ms,m=>Math.max(0,m.tvl_usd)),mc=Math.max(...ms.map(m=>m.mcap_usd||0));if(tvl<=0||mc<=0)return;
    var rat=mc/tvl,band=rat>=p.train_ratio_min&&rat<=p.train_ratio_max;band?inB++:ext++;var dts=ms.map(m=>m.listed_at).filter(Boolean).sort(),ed=dts.length?dts[0]:null;
    all.push({symbol:sym,slug:ld.slug,name:ld.name,category:ld.category||'Other',sector:sectorOf(ld.category),px:Boolean(EXCL[r0.category||'']),tvl_usd:tvl,mcap_usd:mc,ratio:r4(rat),band,x:Math.log10(tvl),y:Math.log10(mc),g:cl(ld.change_7d===null?0:ld.change_7d,p.growth_floor,p.growth_cap)/100,gt:gTanh(ld.change_7d),listed_at:ed,age:ed?ageOf(asOf,ed):null});
  });
  all.sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug));
  return{allPeers:all,inBandCount:inB,extremeCount:ext};
}
function fitRobustSizeCurve(tp,fns,prm,lams){
  var p=prm||DEFAULT_PARAMS,t=tp.filter(e=>e.band);if(t.length<8)t=tp;
  var ms=fns.map(f=>sum(t,f)/t.length),ss=fns.map((f,j)=>Math.sqrt(sum(t,e=>Math.pow(f(e)-ms[j],2))/t.length)||1),zv=e=>[1,...fns.map((f,j)=>(f(e)-ms[j])/ss[j])],d=1+fns.length,wts=t.map(()=>1),w=new Array(d).fill(0),dl=p.huber_delta,ls=lams||fns.map(()=>p.ridge_lambda);
  for(var it=0;it<15;it++){
    var XtX=Array.from({length:d},()=>new Array(d).fill(0)),Xty=new Array(d).fill(0);
    t.forEach((e,i)=>{var v=zv(e),wt=wts[i];for(var r=0;r<d;r++){Xty[r]+=wt*v[r]*e.y;for(var c=0;c<d;c++)XtX[r][c]+=wt*v[r]*v[c];}});
    for(var k=1;k<d;k++)XtX[k][k]+=(ls[k-1]!==undefined?ls[k-1]:p.ridge_lambda);w=solveLin(XtX,Xty);wts=t.map(e=>{var r=Math.abs(e.y-dot(zv(e),w));return r<=dl?1:dl/r;});
  }
  var slopes=w.slice(1).map((wj,j)=>wj/ss[j]),intercept=w[0]-slopes.reduce((s,bj,j)=>s+bj*ms[j],0);
  return{intercept,slopes,predict:e=>pow10(dot(zv(e),w))};
}
function fitSizeCurveModel(ap,prm){var p=prm||DEFAULT_PARAMS,f=fitRobustSizeCurve(ap,[e=>e.x],p,[p.ridge_lambda]);return{intercept:r4(f.intercept),slope_tvl:r4(f.slopes[0]),predict:f.predict};}
function fitTokenOddsModel(tr,fns,useCat,prm,pens){
  var p=prm||DEFAULT_PARAMS,base=sum(tr,x=>x.has_token)/Math.max(1,tr.length);
  if(!fns.length&&!useCat){var cst=cl(base,p.odds_floor,p.odds_cap);return{weights:[0],baseRate:base,predictSample:()=>cst};}
  var tot={},cP={};tr.forEach(x=>{var o=tot[x.category]||(tot[x.category]=[0,0]);o[0]+=x.has_token;o[1]++;});
  Object.keys(tot).forEach(c=>{cP[c]=(tot[c][0]+p.odds_prior_k*base)/(tot[c][1]+p.odds_prior_k);});
  var lC=c=>{var pr=cl(cP[c]!==undefined?cP[c]:base,0.05,0.95);return Math.log(pr/(1-pr));},d=1+fns.length+(useCat?1:0),w=new Array(d).fill(0),pn=pens||fns.map(()=>2),vec=x=>{var v=[1,...fns.map(f=>f(x))];if(useCat)v.push(lC(x.category));return v;};
  for(var ep=0;ep<300;ep++){var g=new Array(d).fill(0);for(var i=0;i<tr.length;i++){var v=vec(tr[i]),er=sig(dot(v,w))-tr[i].has_token;for(var j=0;j<d;j++)g[j]+=er*v[j];}for(var k=0;k<d;k++){var l2=k===0?0:(k<=fns.length?pn[k-1]:2);w[k]-=(0.03/tr.length)*(g[k]+l2*w[k]);}}
  return{weights:w,baseRate:base,predictSample:x=>cl(sig(dot(vec(x),w)),p.odds_floor,p.odds_cap)};
}
function aucOf(pairs){var pos=pairs.filter(x=>x.y===1),neg=pairs.filter(x=>x.y===0);if(!pos.length||!neg.length)return 0.5;var w=0;pos.forEach(a=>neg.forEach(b=>{w+=a.p>b.p?1:a.p===b.p?0.5:0;}));return w/(pos.length*neg.length);}
var starterPred=pr=>{var g=cl(pr.g*100,-60,120),age=pr.age===null?365:pr.age;return Math.max(1,0.25*pr.tvl_usd*(1+(g/100)*0.5)*(0.6+(Math.min(age,1095)/1095)*0.4));};
function avgM(rows,ks){var o=cp(rows[0]);ks.forEach(k=>{o[k]=sum(rows,x=>x[k])/rows.length;});return o;}
function runDualHeldOutValidation(ap,os,prm){
  var p=prm||DEFAULT_PARAMS,sds=p.placebo_seeds,dl=p.huber_delta,dated=byDate(ap),wfS=Math.min(p.wf_min_train,Math.floor(dated.length*0.5));
  var cR2=(es,ys)=>{var my=sum(ys,v=>v)/ys.length;return 1-sum(es,e=>e*e)/sum(ys,v=>(v-my)*(v-my));},maeF=es=>Math.pow(10,sum(es,e=>Math.abs(e))/es.length),hubL=es=>sum(es,e=>{var a=Math.abs(e);return a<=dl?0.5*a*a:dl*(a-0.5*dl);})/es.length;
  function evV(lbl,list,fns,ls,st,cu){
    var dL=byDate(list),lE=list.map((t,i)=>t.y-Math.log10(Math.max(1,cu?cu(t):fitRobustSizeCurve(list.filter((_,j)=>j!==i),fns,p,ls).predict(t)))),ys=list.map(t=>t.y);
    var wE=dL.slice(wfS).map((tw,k)=>tw.y-Math.log10(Math.max(1,cu?cu(tw):fitRobustSizeCurve(dL.slice(0,wfS+k),fns,p,ls).predict(tw))));
    return{target:'E[Val|tok]',feature:lbl,status:st,loo_r2:r3(cR2(lE,ys)),loo_medf:r2(pow10(med(lE.map(Math.abs)))),loo_mae:r2(maeF(lE)),loo_huber:r3(hubL(lE)),wf_medf:r2(pow10(med(wE.map(Math.abs)))),wf_mae:r2(maeF(wE)),wf_huber:r3(hubL(wE)),looErrs:lE};
  }
  var evE=[['Starter (0.25x*g*m)',[],null,'BASELINE',starterPred],['Intercept (median)',[],null,'BASELINE'],['log10(TVL) Power-Law',[e=>e.x],[p.ridge_lambda],'SELECTED'],['+ tanh(7d) on EV',[e=>e.x,e=>e.gt],[p.ridge_lambda,40],'REJECT (Med/R2)'],['+ Age on EV',[e=>e.x,e=>xAge(e.age,p.unknown_age_days)],[p.ridge_lambda,20],'REJECT (LOO/WF)']].map(a=>evV(a[0],ap,a[1],a[2],a[3],a[4]));
  var vSt=evE[0],vInt=evE[1],vFin=evE[2],vPR=sds.map(sd=>{var idx=permuteIdx(ap.length,sd);return evV('Permuted Placebo (12s)',ap.map((e,i)=>cp(e,{x:ap[idx[i]].x})),[e=>e.x],[p.ridge_lambda],'FAIL_CTRL');});
  var vFC=vPR.filter(r=>!(r.loo_mae<vFin.loo_mae&&r.loo_medf<=vFin.loo_medf&&r.loo_r2>vFin.loo_r2&&r.wf_mae<vFin.wf_mae&&r.wf_huber<vFin.wf_huber)).length;
  var vPlc=avgM(vPR,['loo_r2','loo_medf','loo_mae','loo_huber','wf_medf','wf_mae','wf_huber']);['loo_r2','loo_huber','wf_huber'].forEach(k=>{vPlc[k]=r3(vPlc[k]);});['loo_medf','loo_mae','wf_medf','wf_mae'].forEach(k=>{vPlc[k]=r2(vPlc[k]);});
  var sL=vFin.looErrs.slice().sort((a,b)=>a-b),q25=sL[Math.floor(sL.length*0.25)],q75=sL[Math.floor(sL.length*0.75)],iqr=vFin.looErrs.filter(e=>e>=q25&&e<=q75).length/vFin.looErrs.length;
  function evO(lbl,list,fns,uc,pens,st){
    var dO=byDate(list),oS=Math.floor(dO.length*0.5),b5=0,a5=0,bw=0,pw=[];
    for(var f=0;f<5;f++){var m=fitTokenOddsModel(list.filter((_,i)=>i%5!==f),fns,uc,p,pens),fp=[];list.filter((_,i)=>i%5===f).forEach(t=>{var pr=m.predictSample(t);b5+=Math.pow(pr-t.has_token,2);fp.push({y:t.has_token,p:pr});});a5+=aucOf(fp)/5;}
    for(var k=oS;k<dO.length;k+=25){var mw=fitTokenOddsModel(dO.slice(0,k),fns,uc,p,pens);dO.slice(k,Math.min(dO.length,k+25)).forEach(t=>{var pr=mw.predictSample(t);bw+=Math.pow(pr-t.has_token,2);pw.push({y:t.has_token,p:pr});});}
    return{target:'P(token)',feature:lbl,status:st,cv_auc:r4(a5),cv_brier:r4(b5/list.length),wf_brier:r4(bw/pw.length)};
  }
  var oE=[['Base Rate (const)',[],false,[],'BASELINE'],['+ Category EB',[],true,[],'KEEP'],['+ Age (listed_at)',[x=>x.x_age],true,[2],'KEEP'],['+ log10(TVL)',[x=>x.x_age,x=>x.x_tvl],true,[2,2],'KEEP'],['+ tanh(7d) Momentum',[x=>x.x_age,x=>x.x_tvl,x=>x.x_gt],true,[2,2,30],'SELECTED']].map(a=>evO(a[0],os,a[1],a[2],a[3],a[4]));
  var o0=oE[0],o4=oE[4],oPR=sds.map(sd=>{var idx=permuteIdx(os.length,sd);return evO('Permuted Placebo (12s)',os.map((o,i)=>cp(o,{category:os[idx[i]].category,x_age:os[idx[i]].x_age,x_tvl:os[idx[i]].x_tvl,x_gt:os[idx[i]].x_gt})),[x=>x.x_age,x=>x.x_tvl,x=>x.x_gt],true,[2,2,30],'FAIL_CTRL');});
  var oFC=oPR.filter(r=>r.cv_auc<o4.cv_auc&&r.cv_brier>o4.cv_brier&&r.wf_brier>o4.wf_brier).length,oPlc=avgM(oPR,['cv_auc','cv_brier','wf_brier']);['cv_auc','cv_brier','wf_brier'].forEach(k=>{oPlc[k]=r4(oPlc[k]);});
  var strip=o=>{var c=cp(o);delete c.looErrs;return c;},dOL=byDate(os).length;
  return{peer_count:ap.length,train_band_count:ap.filter(x=>x.band).length,wf_val_n:dated.length-wfS,odds_n:os.length,wf_odds_n:dOL-Math.floor(dOL*0.5),loo_bear_mult:r2(Math.pow(10,q25)),loo_bull_mult:r2(Math.pow(10,q75)),loo_iqr_cov_pct:r2(iqr*100),val_starter:strip(vSt),val_intercept:strip(vInt),val_final:strip(vFin),val_placebo:strip(vPlc),val_seeds_failed:vFC,odds_base:o0,odds_final:o4,odds_placebo:oPlc,odds_seeds_failed:oFC,ablation:evE.concat([vPlc]).map(strip).concat(oE,[oPlc])};
}
function runPlaceboControl(v){return{passed:v.val_seeds_failed===12&&v.val_placebo.loo_mae>v.val_final.loo_mae&&v.val_placebo.wf_mae>v.val_final.wf_mae&&v.odds_seeds_failed===12&&v.odds_placebo.cv_auc<v.odds_final.cv_auc&&v.odds_placebo.cv_brier>v.odds_final.cv_brier&&v.odds_placebo.wf_brier>v.odds_final.wf_brier,seeds:12,val_seeds_failed:v.val_seeds_failed,odds_seeds_failed:v.odds_seeds_failed};}
function selectNearestLivePeers(p,peers){
  var cat=p.category||'Other',sec=sectorOf(cat),lx=Math.log10(Math.max(1,p.tvl_usd));
  return peers.filter(e=>e.band&&!e.px&&(sec==='Privacy'||e.sector!=='Privacy')).map(e=>({e,d:Math.abs(lx-e.x)+(e.category===cat?0:e.sector===sec?0.35:2.5)})).sort((a,b)=>a.d-b.d||byS(a.e.slug,b.e.slug)).slice(0,4).map(x=>{var e=x.e;return{slug:e.slug,name:e.name,symbol:e.symbol,category:e.category,sector:e.sector,tvl_usd:e.tvl_usd,mcap_usd:e.mcap_usd,ratio:e.ratio,x:r3(e.x),y:r3(e.y),same_cat:e.category===cat,same_sec:e.sector===sec};});
}
var gasOf=ch=>ch==='Ethereum'?{f:4,e:14,w:6,x:12,tier:'Ethereum L1'}:(ch==='Bitcoin'||ch==='Bittensor')?{f:2.5,e:5,w:2,x:4.5,tier:'L1 Network'}:{f:0.35,e:0.6,w:0.25,x:0.5,tier:'Low-Fee Chain'};
var pickChains=cs=>{if(!cs||!cs.length)return{p:'primary chain',s:null};var low=c=>c!=='Ethereum'&&c!=='Bitcoin'&&c!=='Bittensor',p=cs.find(low)||cs[0],s=cs.find(c=>c!==p&&low(c))||cs.find(c=>c!==p)||null;return{p,s};};
function catAction(p,ch,cap){
  var c=(p.category||'').toLowerCase(),n=p.name,end=` (${ch}).`;
  var tbl=[[/curator|allocator/,`Deposit $${cap} USDC in ${n} vault`,'Verify receipt boost',`Rotate 10% across ${n} weekly`,`Queue exit on ${n}.`],[/lend|cdp|collateral/,`Supply $${cap} USDC on ${n}`,'Check HF>1.8, repay $25','Cycle $25 borrow/repay weekly',`Repay debt & exit ${n}.`],[/dex|liquidity/,`LP $${cap} +/-5% band on ${n}`,'Swap $50 organically','Rebalance LP ticks weekly',`Withdraw LP on ${n}.`],[/rwa/,`Mint $${cap} ${n} par RWA`,'Verify carry accrual','Compound yield & points',`Redeem at par on ${n}.`],[/basis/,`Mint & stake $${cap} ${n} basis`,'Confirm funding carry','Claim/restake weekly',`Unwind basis on ${n}.`],[/derivative|option/,`Deposit $${cap} margin, <=2x hedge`,'Post 2 maker quotes','Settle & rotate weekly',`Close orders on ${n}.`],[/prediction/,`Fund $${cap} USDC on ${n}, 2 quotes`,'Track mid-odds fills','Roll settled markets weekly',`Redeem shares on ${n}.`]];
  var r=tbl.find(x=>x[0].test(c))||[0,`Deposit $${cap} USDC in ${n}`,'Verify receipt','Compound/claim weekly',`Audit exit on ${n}.`];
  return{e:r[1]+end,w1:r[2]+end,wN:r[3]+end,r:r[4]};
}
function evalFarmTier(p,ageDays,imp,pTok,prm,cap,gas){
  var g7=p.change_7d===null?0:p.change_7d,out=p.change_7d!==null&&p.change_7d<=-10,mo=p.change_7d!==null&&p.change_7d>-10&&p.change_7d<=-3;
  var df=r3(1+(cl(g7,0,60)/100)*prm.dil_sensitivity),hd=ageDays!==null&&ageDays<180?45:30,wk=Math.max(4,Math.floor(hd/7)),tg=r2(gas.f+gas.e+gas.w*wk+gas.x),cL=(p.category||'').toLowerCase(),ny=/prediction|derivative|payment|insurance/.test(cL);
  var dr=r2(cap*(0.0004+Math.min(0.0055,(cap/Math.max(5e6,p.tvl_usd))*18)+(ny?0.018:0.0065)*(hd/365))),flt=p.change_7d!==null&&p.change_7d<-3?Math.min(0.008,(-g7-3)*0.0004):0;
  var rk=r2(cap*((ageDays!==null&&ageDays<365||out||/dex|derivative/.test(cL)?0.0065:0.0030)*(hd/365)+flt)),crowd=30e6*Math.max(0,1-p.tvl_usd/50e6);
  var sh=cap/Math.max(1,p.tvl_usd*df+crowd+cap),gr=r2(imp*prm.airdrop_pool_pct*sh),tc=r2(tg+dr+rk),ne=r2(gr-tc),am=27+wk*5,nph=r2(ne/(am/60));
  var vd=ne>=15&&nph>=20&&pTok>=0.45&&p.change_7d!==null&&p.change_7d>=0?'Strong Farm':(ne>0?'Selective':'Skip');
  if(out&&ne<25)vd='Skip';
  return{cap,hold_days:hd,weeks:wk,active_minutes:am,dil_factor:df,outflow_watch:out,mild_outflow:mo,outflow_tag:out?'WAIT <=-10%':(mo?'OUTFLOW WATCH':null),gross_ev_usd:gr,total_gas_usd:tg,drag_usd:dr,risk_usd:rk,total_cost_usd:tc,net_ev_usd:ne,net_per_hr:nph,verdict:vd,share_bps:r2(sh*1e4)};
}
function rowDriver(p,ageDays,pTok,fm){
  if(fm.outflow_watch)return'WAIT · Outflow <=-10%';if(fm.mild_outflow)return'Outflow Watch ('+p.change_7d.toFixed(1)+'%)';
  if(fm.verdict==='Strong Farm'&&fm.net_per_hr>=35)return'Top $/hr · '+(pTok>=0.65?'High odds':fm.chain);
  if(fm.verdict==='Strong Farm')return'Strong ROI · '+fm.chain;if(p.tvl_usd>=1e9)return'Mega-TVL dilution';
  if(fm.verdict==='Skip'&&fm.total_gas_usd>=15)return fm.chain+' gas drag';if(ageDays!==null&&ageDays<120)return'Early ('+ageDays+'d)';
  return fm.chain+' · '+fm.growth_regime;
}
function buildCostedFarmPlan(p,ageDays,imp,pTok,params,capScale){
  var prm=params||DEFAULT_PARAMS,sc=capScale||1,cs=pickChains(p.chains),ch=cs.p,sec=cs.s,gas=gasOf(ch),g7=p.change_7d===null?0:p.change_7d;
  var tiers=prm.tier_caps_usd.map(c=>evalFarmTier(p,ageDays,imp,pTok,prm,Math.round(c*sc),gas)),m=tiers[1],rem=Math.max(2,m.weeks-2),a=catAction(p,ch,m.cap),secN=sec?` + $${Math.round(m.cap*0.2)} on ${sec}`:'';
  var reg=p.change_7d===null?'No 7d feed':g7>=20?'Surge (60d hold)':g7>=3?'Healthy inflow':m.outflow_watch?'Outflow <=-10%':m.mild_outflow?'7d Outflow Dip':'Steady';
  var sched=[['Day 0',`Isolate wallet; check ${p.name} contracts.`,0,0,0,5],['Day 1',`Fund $${m.cap} USDC on ${ch} (${gas.tier}).`,1,gas.f,m.cap,5],['Day 2',a.e,2,gas.e,m.cap,12],['Day 7',a.w1,1,gas.w,m.cap,5],['Day 14',a.wN.replace(' weekly','')+secN+'.',sec?2:1,gas.w,m.cap,5],[`Days 21–${m.weeks*7}`,`${a.wN} (${rem} cycles).`,rem,r2(gas.w*rem),m.cap,rem*5],[`Day ${m.hold_days}`,`${a.r} Confirm snapshot.`,0,0,m.cap,10],[`Day ${m.hold_days+1}`,`Log $${m.total_cost_usd.toFixed(2)} total friction ($${m.total_gas_usd.toFixed(2)} gas + $${m.drag_usd.toFixed(2)} drag + $${m.risk_usd.toFixed(2)} risk); reconcile claim.`,1,gas.x,0,5]].map(x=>({day:x[0],action:x[1],tx:x[2],gas:x[3],cap:x[4],min:x[5]}));
  var steps=sched.map(st=>{var s=`${st.day} | ${st.action} (${st.tx} tx). Cost: $${st.gas.toFixed(2)} gas${st.cap>0?' + $'+st.cap+' cap':''}. Time: ${st.min}m.`;return s.length>600?s.slice(0,596)+'...':s.length<20?s+' Verify portal.':s;});
  return{meta:cp(m,{chain:ch,chain_tier:gas.tier,secondary_chain:sec,capital_usd:m.cap,total_tx:sum(sched,x=>x.tx),growth_regime:reg,tiers,schedule:sched}),steps};
}
function scoreSingleRow(row,curve,params,capScale){
  var prm=params||DEFAULT_PARAMS,cond=Math.round(pow10(curve.intercept+curve.slope_tvl*Math.log10(Math.max(1,row.tvl_usd)))),imp=Math.max(1,Math.round(cond*row.p_token));
  return{cond_fdv_usd:cond,implied_value_usd:imp,farm:buildCostedFarmPlan(row,row.age_days,imp,row.p_token,prm,capScale||1).meta};
}
function buildRadar(snap,customParams){
  var prm=cp(DEFAULT_PARAMS,customParams||{}),part=classifyUniverse758(snap),pr=collectLivePeers(snap.protocols,snap.as_of,prm),peers=pr.allPeers,curve=fitSizeCurveModel(peers,prm),oS=[];
  snap.protocols.forEach(p=>{if(!NON_WL[p.category||'']&&!VER_RE.test(p.name)&&!WRP_RE.test(p.name)&&!EXC_RE.test(p.name))oS.push({slug:p.slug,category:p.category||'Other',has_token:isNoTok(p)?0:1,listed_at:p.listed_at,x_age:xAge(ageOf(snap.as_of,p.listed_at),prm.unknown_age_days),x_tvl:Math.log10(Math.max(1,p.tvl_usd))-7.5,x_gt:gTanh(p.change_7d)});});
  var oF=fitTokenOddsModel(oS,[x=>x.x_age,x=>x.x_tvl,x=>x.x_gt],true,prm,[2,2,30]),val=runDualHeldOutValidation(peers,oS,prm),plc=runPlaceboControl(val);
  var sc=part.ranked.map(it=>{
    var p=it.p,age=ageOf(snap.as_of,p.listed_at),pTok=r4(oF.predictSample({category:p.category||'Other',x_age:xAge(age,prm.unknown_age_days),x_tvl:Math.log10(Math.max(1,p.tvl_usd))-7.5,x_gt:gTanh(p.change_7d)}));
    var cond=Math.round(pow10(curve.intercept+curve.slope_tvl*Math.log10(Math.max(1,p.tvl_usd)))),imp=Math.max(1,Math.round(cond*pTok)),fp=buildCostedFarmPlan(p,age,imp,pTok,prm,1);
    return{p,tier:it.tier,age,pToken:pTok,condFdv:cond,implied:imp,bear:Math.max(1,Math.round(imp*val.loo_bear_mult)),bull:Math.max(1,Math.round(imp*val.loo_bull_mult)),fp,drv:rowDriver(p,age,pTok,fp.meta),peers:selectNearestLivePeers(p,peers),caveat:protocolCaveat(p)};
  }).sort((a,b)=>b.implied-a.implied||byS(a.p.slug,b.p.slug));
  var base=sc.map((it,i)=>({rank:i+1,slug:it.p.slug,name:it.p.name,tier:it.tier,sector:sectorOf(it.p.category),category:it.p.category,chains:it.p.chains,tvl_usd:it.p.tvl_usd,change_7d:it.p.change_7d,age_days:it.age,p_token:it.pToken,cond_fdv_usd:it.condFdv,implied_value_usd:it.implied,bear_value_usd:it.bear,bull_value_usd:it.bull}));
  var board=sc.map((it,i)=>cp(base[i],{caveat_label:it.caveat?it.caveat.label:null,outflow_watch:it.fp.meta.outflow_watch,outflow_tag:it.fp.meta.outflow_tag,farm_verdict:it.fp.meta.verdict,net_ev_usd:it.fp.meta.net_ev_usd,net_per_hr:it.fp.meta.net_per_hr,farm_steps:it.fp.steps}));
  var liveSorted=part.live.slice().sort((a,b)=>(b.mcap_usd||-1)-(a.mcap_usd||-1)||b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug)).slice(0,100).map(p=>({slug:p.slug,name:p.name,symbol:p.symbol,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,mcap_usd:p.mcap_usd,ratio:p.mcap_usd>0&&p.tvl_usd>0?r4(p.mcap_usd/p.tvl_usd):null}));
  var cnt=(k,v)=>board.filter(r=>r[k]===v).length,counts={total:snap.protocols.length,watchlist:cnt('tier','watchlist'),early:cnt('tier','early'),ranked:board.length,live:part.live.length,excluded:part.excluded.length,excluded_reasons:part.reasonCounts,peers_total:peers.length,peers_in_band:pr.inBandCount,peers_extreme:pr.extremeCount,verdict_strong:cnt('farm_verdict','Strong Farm'),verdict_selective:cnt('farm_verdict','Selective'),verdict_skip:cnt('farm_verdict','Skip')};
  var audit={model:prm.version,as_of:snap.as_of,counts:{total:counts.total,wl:counts.watchlist,early:counts.early,live:counts.live,excl:counts.excluded},curve,cv:{loo_n:val.peer_count,wf_n:val.wf_val_n,odds_n:val.odds_n,bear:val.loo_bear_mult,bull:val.loo_bull_mult},placebo:plc,ablation:val.ablation.map(a=>`${a.feature} | ${a.target} | ${a.status} | ${a.loo_mae||a.cv_auc} | ${a.wf_mae||a.wf_brier}`)};
  var payload={as_of:snap.as_of,source:snap.source,floor_usd:snap.floor_usd,params:prm,curve,counts,validation:val,placebo_control:plc,scatter:peers.map(e=>[r3(e.x),r3(e.y),e.symbol,e.band?1:0]),rows:sc.map((it,i)=>cp(base[i],{driver:it.drv,caveat:it.caveat,farm:it.fp.meta,peers:it.peers})),live:liveSorted,excluded:part.excluded};
  return{board,payload,audit};
}
function verifyBoardIntegrity(board,snap){
  if(!Array.isArray(board)||board.length<100||board.length>4e3)return'row count';
  var val={},seen={};snap.protocols.forEach(p=>{val[p.slug]=1;});
  for(var i=0;i<board.length;i++){
    var r=board[i];if(!val[r.slug]||seen[r.slug])return'bad slug '+r.slug;seen[r.slug]=1;
    if(r.rank!==i+1||!Number.isSafeInteger(r.implied_value_usd)||r.implied_value_usd<=0||r.implied_value_usd>1e14)return'bad row '+r.slug;
    if(i>0&&r.implied_value_usd>board[i-1].implied_value_usd)return'sort';
    if(!Array.isArray(r.farm_steps)||r.farm_steps.length<3||r.farm_steps.length>12)return'steps';
    for(var j=0;j<r.farm_steps.length;j++){var l=r.farm_steps[j].trim().length;if(l<20||l>600)return'step len';}
  }
  for(var k=0;k<snap.watchlist.length;k++)if(!seen[snap.watchlist[k]])return'watchlist';
  return board[0].implied_value_usd===board[board.length-1].implied_value_usd?'flat':null;
}
return{DEFAULT_PARAMS,sectorOf,protocolCaveat,rowDriver,classifyUniverse758,collectLivePeers,fitRobustSizeCurve,fitSizeCurveModel,fitTokenOddsModel,runDualHeldOutValidation,runPlaceboControl,selectNearestLivePeers,buildCostedFarmPlan,scoreSingleRow,buildRadar,verifyBoardIntegrity};
});
