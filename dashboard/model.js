// Token Launch Radar v7 — 4-Lane 758 Ledger, Dual Held-Out TVL+CatEB+7d+Age & Sector-Aware Peers.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.RadarModel=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
var EXCL={Bridge:1,'Canonical Bridge':1,'Liquid Staking':1,'Liquid Restaking':1,'Restaked BTC':1,CEX:1};
var NON_WL={Bridge:1,'Canonical Bridge':1,'Liquid Staking':1,'Liquid Restaking':1,'Restaked BTC':1,CEX:1,'Cross Chain Bridge':1,'Stablecoin Wrapper':1};
var VER_RE=/\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/,WRP_RE=/\b(wrapped|staked|staking)\b/i,EXC_RE=/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
var DEFAULT_PARAMS={version:'radar-v7',train_ratio_min:0.01,train_ratio_max:10,huber_delta:0.5,ridge_lambda:0.1,growth_lambda:140,cat_prior_k:80,wf_min_train:30,placebo_seeds:[11,29,47,73,97,131,173,211,257],growth_floor:-50,growth_cap:120,odds_prior_k:8,odds_floor:0.08,odds_cap:0.92,unknown_age_days:365,airdrop_pool_pct:0.10,dil_sensitivity:0.35,yield_opp_apr:0.01,idle_opp_apr:0.025,base_risk_apr:0.0035,elevated_risk_apr:0.0075};
var clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1e3)/1e3,r4=v=>Math.round(v*1e4)/1e4;
var byS=(a,b)=>a<b?-1:a>b?1:0,sig=z=>1/(1+Math.exp(-clamp(z,-20,20))),isNoTok=p=>p.mcap_usd===null&&p.gecko_id===null&&p.symbol===null;
var med=a=>{if(!a.length)return 0;var s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
var ageOf=(asOf,dt)=>{if(!dt)return null;var e=Date.parse(asOf+'T00:00:00Z'),s=Date.parse(dt+'T00:00:00Z');return isFinite(e)&&isFinite(s)?Math.max(0,Math.floor((e-s)/864e5)):null;};
var xAge=(a,u)=>clamp(a===null?u:a,0,1460)/365-1,gTanh=g=>Math.tanh(clamp(g===null?0:g,-50,120)/35);
function sectorOf(cat){
  var c=cat||'Other';if(c==='Privacy')return c;
  if(/Curator|Capital Allocator|Yield|Farm|Liquidity Manager|Indexes|Governance/.test(c))return 'Curators & Yield';
  if(/Lending|CDP|Collateral|Insurance/.test(c))return 'Lending & CDP';
  if(/Dexs|Derivative|Option|Prediction|Launchpad|Marketplace/.test(c))return 'DEX & Derivatives';
  if(/RWA|Basis|Synthetic|Stable|Reserve|CeDeFi|Payment|Card/.test(c))return 'RWA & Payments';
  return 'Infra & Chains';
}
function hashSeed(s,sd){var h=(2166136261^sd)>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return((h%20001)/1e4)-1;}
function solveLin(A,b){var n=b.length,M=A.map((r,i)=>r.concat([b[i]]));for(var i=0;i<n;i++){var mr=i;for(var r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[mr][i]))mr=r;var t=M[i];M[i]=M[mr];M[mr]=t;var pv=M[i][i]||1e-12;for(var c=i;c<=n;c++)M[i][c]/=pv;for(var k=0;k<n;k++)if(k!==i){var f=M[k][i];for(var c2=i;c2<=n;c2++)M[k][c2]-=f*M[i][c2];}}return M.map(r=>r[n]);}
function protocolCaveat(p){var c=p.category||'';if(c==='Risk Curators'||c==='Onchain Capital Allocator')return{label:'Curator vault',note:'Curated vault; launch depends on curator entity.'};if(c==='CDP'||c==='Stablecoin Wrapper')return{label:'Unverified on DL',note:'DefiLlama gecko_id=null; verify externally.'};if(c==='Chain'||c==='Payments'||c==='CeDeFi')return{label:'Infra / DL null',note:'Verify if fee-only infra or token-backed.'};return null;}
function classifyUniverse758(snap){
var wl={},roots={};snap.watchlist.forEach(s=>{wl[s]=1;});
snap.protocols.forEach(p=>{if(isNoTok(p))return;var r=p.slug.split('-')[0]||'';if(r.length>=4&&!roots[r])roots[r]=p.symbol||p.gecko_id||p.slug;});
var ranked=[],live=[],excl=[],rc={};
snap.protocols.forEach(p=>{
if(wl[p.slug]){ranked.push({p,tier:'watchlist'});return;}
if(!isNoTok(p)){live.push(p);return;}
var c=p.category||'',rt=p.slug.split('-')[0]||'',rs=null;
if(c==='CEX'||EXC_RE.test(p.name))rs='CEX / Exchange-branded';
else if(c==='Bridge'||c==='Canonical Bridge'||c==='Cross Chain Bridge')rs='Bridge / Canonical Bridge';
else if(c==='Liquid Staking'||c==='Liquid Restaking'||c==='Restaked BTC')rs='Liquid Staking / Restaking';
else if(c==='Stablecoin Wrapper'||WRP_RE.test(p.name))rs='Wrapped / Staked';
else if(VER_RE.test(p.name))rs='Versioned V2/V3';
else if(rt.length>=4&&roots[rt])rs='Live sibling ('+roots[rt]+')';
else if(p.tvl_usd>=snap.floor_usd)rs='Off-watchlist >=$50M (parent protocol / sub-vault on DefiLlama)';
if(rs){rc[rs]=(rc[rs]||0)+1;excl.push({slug:p.slug,name:p.name,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,reason:rs});}
else ranked.push({p,tier:'early'});
});
excl.sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug));return{ranked,live,excluded:excl,reasonCounts:rc};
}
function collectLivePeers(protocols,asOf,params){
var prm=params||DEFAULT_PARAMS,bySym={},all=[],inBand=0,ext=0;
protocols.forEach(p=>{if(!p.symbol)return;var k=p.symbol.toUpperCase();(bySym[k]=bySym[k]||[]).push(p);});
Object.keys(bySym).sort().forEach(sym=>{
var ms=bySym[sym];if(!ms.some(m=>m.mcap_usd>0))return;
var raw0=ms.slice().sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug))[0];
var ok=ms.filter(m=>!EXCL[m.category||'']&&m.tvl_usd>0).sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug));
if(!ok.length)return;
var ld=ok[0],tvl=ms.reduce((s,m)=>s+Math.max(0,m.tvl_usd),0),mc=Math.max(...ms.map(m=>m.mcap_usd||0));
if(tvl<=0||mc<=0)return;
var ratio=mc/tvl,band=ratio>=prm.train_ratio_min&&ratio<=prm.train_ratio_max;band?inBand++:ext++;
var dts=ms.map(m=>m.listed_at).filter(Boolean).sort(),ed=dts.length?dts[0]:null,cs={};ms.forEach(m=>m.chains.forEach(c=>{cs[c]=1;}));
all.push({symbol:sym,slug:ld.slug,name:ld.name,category:ld.category||'Other',sector:sectorOf(ld.category),primary_excl:Boolean(EXCL[raw0.category||'']),tvl_usd:tvl,mcap_usd:mc,ratio:r4(ratio),in_train_band:band,modules:ms.length,x:Math.log10(tvl),y:Math.log10(mc),g:clamp(ld.change_7d===null?0:ld.change_7d,prm.growth_floor,prm.growth_cap)/100,gt:gTanh(ld.change_7d),listed_at:ed,age:ed?ageOf(asOf,ed):null,chains:Object.keys(cs).length});
});
all.sort((a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug));return{allPeers:all,inBandCount:inBand,extremeCount:ext};
}
function fitRobustSizeCurve(trainPeers,fns,params,catK,lams){
var prm=params||DEFAULT_PARAMS,t=trainPeers.filter(p=>p.in_train_band);if(t.length<8)t=trainPeers;
var ms=fns.map(f=>t.reduce((s,p)=>s+f(p),0)/t.length),ss=fns.map((f,j)=>Math.sqrt(t.reduce((s,p)=>s+Math.pow(f(p)-ms[j],2),0)/t.length)||1);
var zv=p=>[1,...fns.map((f,j)=>(f(p)-ms[j])/ss[j])],d=1+fns.length,wts=t.map(()=>1),w=new Array(d).fill(0),dl=prm.huber_delta,ck=catK===true?prm.cat_prior_k:(catK||0),ls=lams||fns.map(()=>prm.ridge_lambda);
for(var it=0;it<15;it++){
var XtX=Array.from({length:d},()=>new Array(d).fill(0)),Xty=new Array(d).fill(0);
t.forEach((p,idx)=>{var v=zv(p),wt=wts[idx];for(var r=0;r<d;r++){Xty[r]+=wt*v[r]*p.y;for(var c=0;c<d;c++)XtX[r][c]+=wt*v[r]*v[c];}});
for(var k=1;k<d;k++)XtX[k][k]+=(ls[k-1]!==undefined?ls[k-1]:prm.ridge_lambda);
w=solveLin(XtX,Xty);
wts=t.map(p=>{var e=Math.abs(p.y-zv(p).reduce((s,x,i)=>s+x*w[i],0));return e<=dl?1:dl/e;});
}
var off={};if(ck>0){var byC={};t.forEach((p,idx)=>{var pd=zv(p).reduce((s,x,i)=>s+x*w[i],0),o=byC[p.category]||(byC[p.category]=[0,0,0]);o[0]+=wts[idx]*clamp(p.y-pd,-0.45,0.45);o[1]+=wts[idx];o[2]++;});Object.keys(byC).forEach(c=>{if(byC[c][2]>=3&&c!=='Privacy')off[c]=r4((byC[c][1]/(byC[c][1]+ck))*(byC[c][0]/byC[c][1]));});}
var slopes=w.slice(1).map((wj,j)=>wj/ss[j]),intercept=w[0]-slopes.reduce((s,bj,j)=>s+bj*ms[j],0);
return{intercept,slopes,cat_offsets:off,predict:p=>Math.max(1,Math.pow(10,zv(p).reduce((s,x,i)=>s+x*w[i],0)+(off[p.category]||0)))};
}
function fitSizeCurveModel(allPeers,prm){var p=prm||DEFAULT_PARAMS,f=fitRobustSizeCurve(allPeers,[e=>e.x,e=>e.gt],p,p.cat_prior_k,[p.ridge_lambda,p.growth_lambda]);return{intercept:r4(f.intercept),slope_tvl:r4(f.slopes[0]),slope_7d:r4(f.slopes[1]),cat_offsets:f.cat_offsets,predict:f.predict};}
function fitTokenOddsModel(tr,fns,useCat,prm,pens){
var p=prm||DEFAULT_PARAMS,base=tr.reduce((s,x)=>s+x.has_token,0)/Math.max(1,tr.length);
if(!fns.length&&!useCat){var cst=clamp(base,p.odds_floor,p.odds_cap);return{weights:[0],baseRate:base,predictSample:()=>cst};}
var tot={},cp={};tr.forEach(x=>{var o=tot[x.category]||(tot[x.category]=[0,0]);o[0]+=x.has_token;o[1]++;});
Object.keys(tot).forEach(c=>{cp[c]=(tot[c][0]+p.odds_prior_k*base)/(tot[c][1]+p.odds_prior_k);});
var cl=c=>{var pr=clamp(cp[c]!==undefined?cp[c]:base,0.05,0.95);return Math.log(pr/(1-pr));},d=1+fns.length+(useCat?1:0),w=new Array(d).fill(0),pn=pens||fns.map(()=>2);
var vec=x=>{var v=[1,...fns.map(f=>f(x))];if(useCat)v.push(cl(x.category));return v;};
for(var ep=0;ep<300;ep++){var g=new Array(d).fill(0);for(var i=0;i<tr.length;i++){var v=vec(tr[i]),err=sig(v.reduce((s,a,j)=>s+a*w[j],0))-tr[i].has_token;for(var j=0;j<d;j++)g[j]+=err*v[j];}for(var k=0;k<d;k++){var l2=k===0?0:(k<=fns.length?pn[k-1]:2);w[k]-=(0.03/tr.length)*(g[k]+l2*w[k]);}}
return{weights:w,baseRate:base,predictSample:x=>clamp(sig(vec(x).reduce((s,a,i)=>s+a*w[i],0)),p.odds_floor,p.odds_cap)};
}
function aucOf(pairs){var pos=pairs.filter(x=>x.y===1),neg=pairs.filter(x=>x.y===0);if(!pos.length||!neg.length)return 0.5;var w=0;pos.forEach(a=>neg.forEach(b=>{w+=a.p>b.p?1:a.p===b.p?0.5:0;}));return w/(pos.length*neg.length);}
var starterPred=pr=>{var g=clamp(pr.g*100,-60,120),age=pr.age===null?365:pr.age;return Math.max(1,0.25*pr.tvl_usd*(1+g/100*0.5)*(0.6+Math.min(age,1095)/1095*0.4));};
function avgM(rows,ks){var o=Object.assign({},rows[0]);ks.forEach(k=>{o[k]=rows.reduce((s,x)=>s+x[k],0)/rows.length;});return o;}
function runDualHeldOutValidation(allPeers,oddsSamples,params){
var p=params||DEFAULT_PARAMS,seeds=p.placebo_seeds,dl=p.huber_delta,dated=allPeers.filter(e=>e.listed_at!==null).sort((a,b)=>byS(a.listed_at,b.listed_at)||byS(a.slug,b.slug)),wfS=Math.min(p.wf_min_train,Math.floor(dated.length*0.5));
var calcR2=(es,ys)=>{var my=ys.reduce((s,v)=>s+v,0)/ys.length;return 1-es.reduce((s,e)=>s+e*e,0)/ys.reduce((s,v)=>s+(v-my)*(v-my),0);};
var maeF=es=>Math.pow(10,es.reduce((s,e)=>s+Math.abs(e),0)/es.length),huberL=es=>es.reduce((s,e)=>{var a=Math.abs(e);return s+(a<=dl?0.5*a*a:dl*(a-0.5*dl));},0)/es.length;
function evV(lbl,fns,ck,ls,st,cu){
var lE=[],ys=[];for(var i=0;i<allPeers.length;i++){var t=allPeers[i],pd=cu?cu(t):fitRobustSizeCurve(allPeers.filter((_,j)=>j!==i),fns,p,ck,ls).predict(t);lE.push(t.y-Math.log10(Math.max(1,pd)));ys.push(t.y);}
var wE=[];for(var k=wfS;k<dated.length;k++){var tw=dated[k],pw=cu?cu(tw):fitRobustSizeCurve(dated.slice(0,k),fns,p,ck,ls).predict(tw);wE.push(tw.y-Math.log10(Math.max(1,pw)));}
return{target:'E[Val|tok]',feature:lbl,status:st,loo_r2:r3(calcR2(lE,ys)),loo_medf:r2(Math.pow(10,med(lE.map(Math.abs)))),loo_mae:r2(maeF(lE)),loo_huber:r3(huberL(lE)),wf_medf:r2(Math.pow(10,med(wE.map(Math.abs)))),wf_mae:r2(maeF(wE)),wf_huber:r3(huberL(wE)),looErrs:lE};
}
var vSt=evV('Starter (0.25x*g*m)',[],0,null,'BASELINE',starterPred),vInt=evV('Intercept (median)',[],0,null,'BASELINE'),vTvl=evV('log10(TVL) Power-Law',[e=>e.x],0,[p.ridge_lambda],'ACTIVE'),vFinal=evV('+ Cat EB + tanh(7d)',[e=>e.x,e=>e.gt],p.cat_prior_k,[p.ridge_lambda,p.growth_lambda],'SELECTED');
var vPlc=avgM(seeds.map(sd=>evV('+ Placebo (9-seed)',[e=>e.x,e=>e.gt,e=>hashSeed(e.slug,sd)],p.cat_prior_k,[p.ridge_lambda,p.growth_lambda,2.0],'FAIL_CTRL')),['loo_r2','loo_medf','loo_mae','loo_huber','wf_medf','wf_mae','wf_huber']);
['loo_r2','loo_huber','wf_huber'].forEach(k=>{vPlc[k]=r3(vPlc[k]);});['loo_medf','loo_mae','wf_medf','wf_mae'].forEach(k=>{vPlc[k]=r2(vPlc[k]);});
var sL=vFinal.looErrs.slice().sort((a,b)=>a-b),q25=sL[Math.floor(sL.length*0.25)],q75=sL[Math.floor(sL.length*0.75)],iqr=vFinal.looErrs.filter(e=>e>=q25&&e<=q75).length/vFinal.looErrs.length;
var dO=oddsSamples.filter(x=>x.listed_at!==null).sort((a,b)=>byS(a.listed_at,b.listed_at)||byS(a.slug,b.slug)),oS=Math.floor(dO.length*0.5);
function evO(lbl,fns,uc,pens,st){
var b5=0,a5=0;for(var f=0;f<5;f++){var m=fitTokenOddsModel(oddsSamples.filter((_,i)=>i%5!==f),fns,uc,p,pens),fp=[];oddsSamples.filter((_,i)=>i%5===f).forEach(t=>{var pr=m.predictSample(t);b5+=Math.pow(pr-t.has_token,2);fp.push({y:t.has_token,p:pr});});a5+=aucOf(fp)/5;}
var bw=0,pw=[];for(var k=oS;k<dO.length;k+=25){var mw=fitTokenOddsModel(dO.slice(0,k),fns,uc,p,pens);dO.slice(k,Math.min(dO.length,k+25)).forEach(t=>{var pr=mw.predictSample(t);bw+=Math.pow(pr-t.has_token,2);pw.push({y:t.has_token,p:pr});});}
return{target:'P(token)',feature:lbl,status:st,cv_auc:r4(a5),cv_brier:r4(b5/oddsSamples.length),wf_brier:r4(bw/pw.length)};
}
var o0=evO('Base Rate (const)',[],false,[],'BASELINE'),o1=evO('+ Category EB',[],true,[],'ACTIVE'),o2=evO('+ Age (listed_at)',[x=>x.x_age],true,[2],'ACTIVE'),o3=evO('+ TVL + tanh(7d)',[x=>x.x_age,x=>x.x_tvl,x=>x.x_gt],true,[2,2,30],'SELECTED');
var oPlc=avgM(seeds.map(sd=>evO('+ Placebo (9-seed)',[x=>x.x_age,x=>x.x_tvl,x=>x.x_gt,x=>hashSeed(x.slug,sd)],true,[2,2,30,2],'FAIL_CTRL')),['cv_auc','cv_brier','wf_brier']);
['cv_auc','cv_brier','wf_brier'].forEach(k=>{oPlc[k]=r4(oPlc[k]);});
var strip=o=>{var c=Object.assign({},o);delete c.looErrs;return c;};
return{peer_count:allPeers.length,train_band_count:allPeers.filter(x=>x.in_train_band).length,wf_val_n:dated.length-wfS,odds_n:oddsSamples.length,wf_odds_n:dO.length-oS,loo_bear_mult:r2(Math.pow(10,q25)),loo_bull_mult:r2(Math.pow(10,q75)),loo_iqr_cov_pct:r2(iqr*100),val_starter:strip(vSt),val_intercept:strip(vInt),val_final:strip(vFinal),val_placebo:strip(vPlc),odds_base:o0,odds_final:o3,odds_placebo:oPlc,ablation:[vSt,vInt,vTvl,vFinal,vPlc].map(strip).concat([o0,o1,o2,o3,oPlc])};
}
function runPlaceboControl(v){
  var vw=v.val_placebo.loo_mae>v.val_final.loo_mae&&v.val_placebo.wf_mae>v.val_final.wf_mae;
  var ow=v.odds_placebo.cv_auc<v.odds_final.cv_auc&&v.odds_placebo.cv_brier>v.odds_final.cv_brier&&v.odds_placebo.wf_brier>v.odds_final.wf_brier;
  return{passed:vw&&ow,seeds:9,val_placebo_rejected:vw,odds_placebo_rejected:ow};
}
function selectNearestLivePeers(p,peers){
var cat=p.category||'Other',sec=sectorOf(cat),lx=Math.log10(Math.max(1,p.tvl_usd));
return peers.filter(e=>e.in_train_band&&!e.primary_excl&&(sec==='Privacy'||e.sector!=='Privacy')).map(e=>({e,d:Math.abs(lx-e.x)+(e.category===cat?0:e.sector===sec?0.35:2.5)})).sort((a,b)=>a.d-b.d||byS(a.e.slug,b.e.slug)).slice(0,4).map(x=>{var e=x.e;return{slug:e.slug,name:e.name,symbol:e.symbol,category:e.category,sector:e.sector,tvl_usd:e.tvl_usd,mcap_usd:e.mcap_usd,ratio:e.ratio,x:r3(e.x),y:r3(e.y),same_cat:e.category===cat,same_sec:e.sector===sec};});
}
var gasOf=ch=>ch==='Ethereum'?{f:3,e:12,w:6,x:10,tier:'Ethereum L1'}:(ch==='Bitcoin'||ch==='Bittensor')?{f:2,e:4,w:2,x:4,tier:'L1 Network'}:{f:0.20,e:0.30,w:0.12,x:0.30,tier:'Low-Fee Chain'};
function pickChains(cs){if(!cs||!cs.length)return{p:'primary chain',s:null};var low=c=>c!=='Ethereum'&&c!=='Bitcoin'&&c!=='Bittensor',p=cs.find(low)||cs[0],s=cs.find(c=>c!==p&&low(c))||cs.find(c=>c!==p)||null;return{p,s};}
function catAction(p,ch,cap){
  var c=(p.category||'').toLowerCase(),n=p.name,x=(e,w1,wN,r)=>({e,w1,wN,r});
  if(/curator|allocator/.test(c))return x(`Deposit $${cap} USDC in ${n} vault (${ch}).`,`Verify receipt boost (${ch}).`,`Rotate 10% across ${n} weekly.`,`Queue exit on ${n}.`);
  if(/lend|cdp|collateral/.test(c))return x(`Supply $${cap} USDC on ${n} (${ch}), 35% LTV.`,`Check HF>1.8, repay $20 (${ch}).`,`Cycle $20 borrow/repay weekly.`,`Repay debt & exit ${n}.`);
  if(/dex|liquidity/.test(c))return x(`LP $${cap} +/-5% band on ${n} (${ch}).`,`Swap $40 organically (${ch}).`,`Rebalance LP ticks weekly.`,`Withdraw LP on ${n}.`);
  if(/rwa/.test(c))return x(`Mint $${cap} ${n} par RWA (${ch}).`,`Verify carry accrual (${ch}).`,`Compound yield & points (${ch}).`,`Redeem at par on ${n}.`);
  if(/basis/.test(c))return x(`Mint & stake $${cap} ${n} basis (${ch}).`,`Confirm funding carry (${ch}).`,`Claim/restake weekly (${ch}).`,`Unwind basis on ${n}.`);
  if(/derivative|option/.test(c))return x(`Deposit $${cap} margin (${ch}), <=2x hedge.`,`Post 2 maker quotes (${ch}).`,`Settle & rotate weekly (${ch}).`,`Close orders on ${n}.`);
  if(/prediction/.test(c))return x(`Fund $${cap} USDC on ${n} (${ch}), 2 quotes.`,`Track mid-odds fills on ${n}.`,`Roll settled markets weekly.`,`Redeem shares on ${n}.`);
  return x(`Deposit $${cap} USDC in ${n} (${ch}).`,`Verify receipt (${ch}).`,`Compound/claim weekly (${ch}).`,`Audit exit on ${n}.`);
}
function rowDriver(p,ageDays,pTok,fm){
  if(fm.outflow_watch)return'WAIT · Outflow Watch';
  if(fm.verdict==='Strong Farm'&&fm.net_per_hr>=12)return'Top $/hr · '+(pTok>=0.65?'High odds':'Low-fee '+fm.chain);
  if(fm.verdict==='Strong Farm')return'Strong ROI · '+fm.chain;
  if(p.tvl_usd>=1e9)return'Mega-TVL dilution';
  if(fm.verdict==='Skip'&&fm.total_gas_usd>=10)return fm.chain+' gas drag';
  if(ageDays!==null&&ageDays<120)return'Early ('+ageDays+'d)';
  return fm.chain+' · '+fm.growth_regime;
}
function buildCostedFarmPlan(p,ageDays,impliedEv,pTok,params,capScale){
var prm=params||DEFAULT_PARAMS,sc=capScale||1,cs=pickChains(p.chains),ch=cs.p,sec=cs.s,gas=gasOf(ch),g7=p.change_7d===null?0:p.change_7d,gPos=clamp(g7,0,60),dil=r3(1+(gPos/100)*prm.dil_sensitivity),outflow=p.change_7d!==null&&p.change_7d<=-10;
var reg=p.change_7d===null?'No 7d feed':g7>=20?'Surge (60d hold)':g7>=3?'Healthy inflow':outflow?'WAIT / Outflow Watch':'Steady';
var cap=Math.round((p.tvl_usd>=25e7?2500:p.tvl_usd>=5e7?1000:500)*sc),hold=(ageDays!==null&&ageDays<180)||g7>=20?60:(ageDays!==null&&ageDays<365?45:30),wks=Math.max(4,Math.floor(hold/7)),rem=Math.max(2,wks-2);
var totGas=r2(gas.f+gas.e+gas.w*wks+gas.x),cl=(p.category||'').toLowerCase(),nonY=/prediction|derivative|payment|insurance/.test(cl);
var opp=r2(cap*(nonY?prm.idle_opp_apr:prm.yield_opp_apr)*(hold/365)),risk=r2(cap*(((ageDays!==null&&ageDays<365)||outflow||/dex|derivative/.test(cl))?prm.elevated_risk_apr:prm.base_risk_apr)*(hold/365));
var cost=r2(totGas+opp+risk),gross=r2(cap*((impliedEv*prm.airdrop_pool_pct)/Math.max(1,p.tvl_usd*dil))),net=r2(gross-cost),mins=27+wks*5,nph=r2(net/(mins/60));
var verd=net>=5&&nph>=8&&pTok>=0.45?'Strong Farm':(net>0||(net>=-2&&pTok>=0.45&&totGas<=3))?'Selective':'Skip';
if(outflow&&verd==='Strong Farm')verd='Selective';
var a=catAction(p,ch,cap),secN=sec?` + $${Math.round(cap*0.2)} on ${sec}`:'';
var sched=[
{day:'Day 0',action:`Isolate wallet & verify ${p.name} contracts.`,tx:0,gas:0,cap:0,min:5},
{day:'Day 0',action:`Fund $${cap} USDC + gas on ${ch} (${gas.tier}).`,tx:1,gas:gas.f,cap:cap,min:5},
{day:'Day 1',action:a.e,tx:2,gas:gas.e,cap:cap,min:12},{day:'Day 7',action:a.w1,tx:1,gas:gas.w,cap:cap,min:5},
{day:'Day 14',action:a.wN.replace(' weekly','')+secN+'.',tx:sec?2:1,gas:gas.w,cap:cap,min:5},
{day:`Days 21–${wks*7}`,action:`${a.wN} (${rem} cycles).`,tx:rem,gas:r2(gas.w*rem),cap:cap,min:rem*5},
{day:`Day ${hold}`,action:`${a.r} Confirm ${p.name} snapshot.`,tx:0,gas:0,cap:cap,min:10},
{day:`Day ${hold+1}`,action:`Log txs & $${cost.toFixed(2)} cost; unwind.`,tx:1,gas:gas.x,cap:0,min:5}
];
var steps=sched.map(st=>{var s=`${st.day} | ${st.action} (${st.tx} tx). Cost: $${st.gas.toFixed(2)} gas${st.cap>0?' + $'+st.cap+' cap':''}. Time: ${st.min}m.`;return s.length>600?s.slice(0,596)+'...':s.length<20?s+' Check official portal.':s;});
return{meta:{verdict:verd,outflow_watch:outflow,chain:ch,chain_tier:gas.tier,secondary_chain:sec,capital_usd:cap,hold_days:hold,weeks:wks,total_tx:sched.reduce((s,x)=>s+x.tx,0),total_gas_usd:totGas,opp_drag_usd:opp,risk_haircut_usd:risk,total_cost_usd:cost,gross_ev_usd:gross,net_ev_usd:net,net_per_hr:nph,active_minutes:mins,dil_factor:dil,growth_regime:reg,schedule:sched},steps};
}
function scoreSingleRow(row,curve,params,capScale){
  var prm=params||DEFAULT_PARAMS,gt=gTanh(row.change_7d),catOff=(curve.cat_offsets&&curve.cat_offsets[row.category||'Other'])||0;
  var cond=Math.max(1,Math.round(Math.pow(10,curve.intercept+curve.slope_tvl*Math.log10(Math.max(1,row.tvl_usd))+(curve.slope_7d||0)*gt+catOff))),imp=Math.max(1,Math.round(cond*row.p_token));
  return{cond_fdv_usd:cond,implied_value_usd:imp,farm:buildCostedFarmPlan(row,row.age_days,imp,row.p_token,prm,capScale||1).meta};
}
function buildRadar(snap,customParams){
var params=Object.assign({},DEFAULT_PARAMS,customParams||{}),part=classifyUniverse758(snap),pr=collectLivePeers(snap.protocols,snap.as_of,params),peers=pr.allPeers,curve=fitSizeCurveModel(peers,params),oSamples=[];
snap.protocols.forEach(p=>{if(NON_WL[p.category||'']||VER_RE.test(p.name)||WRP_RE.test(p.name)||EXC_RE.test(p.name))return;oSamples.push({slug:p.slug,category:p.category||'Other',has_token:isNoTok(p)?0:1,listed_at:p.listed_at,x_age:xAge(ageOf(snap.as_of,p.listed_at),params.unknown_age_days),x_tvl:Math.log10(Math.max(1,p.tvl_usd))-7.5,x_gt:gTanh(p.change_7d)});});
var oFit=fitTokenOddsModel(oSamples,[x=>x.x_age,x=>x.x_tvl,x=>x.x_gt],true,params,[2,2,30]),val=runDualHeldOutValidation(peers,oSamples,params),plc=runPlaceboControl(val);
var scored=part.ranked.map(it=>{
var p=it.p,age=ageOf(snap.as_of,p.listed_at),gt=gTanh(p.change_7d),cat=p.category||'Other',catOff=curve.cat_offsets[cat]||0;
var pTok=r4(oFit.predictSample({category:cat,x_age:xAge(age,params.unknown_age_days),x_tvl:Math.log10(Math.max(1,p.tvl_usd))-7.5,x_gt:gt}));
var cond=Math.max(1,Math.round(Math.pow(10,curve.intercept+curve.slope_tvl*Math.log10(Math.max(1,p.tvl_usd))+curve.slope_7d*gt+catOff))),imp=Math.max(1,Math.round(cond*pTok)),fp=buildCostedFarmPlan(p,age,imp,pTok,params,1);
return{p,tier:it.tier,age,catOff,pToken:pTok,condFdv:cond,implied:imp,bear:Math.max(1,Math.round(imp*val.loo_bear_mult)),bull:Math.max(1,Math.round(imp*val.loo_bull_mult)),fp,drv:rowDriver(p,age,pTok,fp.meta),peers:selectNearestLivePeers(p,peers),caveat:protocolCaveat(p)};
});
scored.sort((a,b)=>b.implied-a.implied||byS(a.p.slug,b.p.slug));
  var base=(it,i)=>({rank:i+1,slug:it.p.slug,name:it.p.name,tier:it.tier,sector:sectorOf(it.p.category),category:it.p.category,chains:it.p.chains,tvl_usd:it.p.tvl_usd,change_7d:it.p.change_7d,age_days:it.age,cat_off:it.catOff,p_token:it.pToken,cond_fdv_usd:it.condFdv,implied_value_usd:it.implied,bear_value_usd:it.bear,bull_value_usd:it.bull});
  var board=scored.map((it,i)=>Object.assign(base(it,i),{caveat_label:it.caveat?it.caveat.label:null,outflow_watch:it.fp.meta.outflow_watch,farm_verdict:it.fp.meta.verdict,net_ev_usd:it.fp.meta.net_ev_usd,net_per_hr:it.fp.meta.net_per_hr,farm_steps:it.fp.steps}));
  var liveSorted=part.live.slice().sort((a,b)=>(b.mcap_usd||-1)-(a.mcap_usd||-1)||b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug)).slice(0,100).map(p=>({slug:p.slug,name:p.name,symbol:p.symbol,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,mcap_usd:p.mcap_usd,ratio:p.mcap_usd>0&&p.tvl_usd>0?r4(p.mcap_usd/p.tvl_usd):null}));
  var cnt=(k,v)=>board.filter(r=>r[k]===v).length,counts={total:snap.protocols.length,watchlist:cnt('tier','watchlist'),early:cnt('tier','early'),ranked:board.length,live:part.live.length,excluded:part.excluded.length,excluded_reasons:part.reasonCounts,peers_total:peers.length,peers_in_band:pr.inBandCount,peers_extreme:pr.extremeCount,verdict_strong:cnt('farm_verdict','Strong Farm'),verdict_selective:cnt('farm_verdict','Selective'),verdict_skip:cnt('farm_verdict','Skip')};
  var audit={model:params.version,as_of:snap.as_of,counts:{total:counts.total,wl:counts.watchlist,early:counts.early,live:counts.live,excl:counts.excluded},curve:{i:curve.intercept,tvl:curve.slope_tvl,g7:curve.slope_7d},cv:{wf:val.wf_val_n,on:val.odds_n,bear:val.loo_bear_mult,bull:val.loo_bull_mult},plc:plc.passed,ab:val.ablation.map(a=>[a.feature,a.target,a.status,a.loo_mae||a.cv_auc,a.wf_mae||a.wf_brier])};
  var payload={as_of:snap.as_of,source:snap.source,floor_usd:snap.floor_usd,params,curve:{intercept:curve.intercept,slope_tvl:curve.slope_tvl,slope_7d:curve.slope_7d,cat_offsets:curve.cat_offsets},counts,validation:val,placebo_control:plc,scatter:peers.map(e=>[r3(e.x),r3(e.y),e.symbol,e.in_train_band?1:0]),rows:scored.map((it,i)=>Object.assign(base(it,i),{driver:it.drv,caveat:it.caveat,farm:it.fp.meta,peers:it.peers})),live:liveSorted,excluded:part.excluded};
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
