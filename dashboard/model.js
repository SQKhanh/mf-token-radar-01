// Token Launch Radar v10 — 758 Ledger, Blind Value + 515-Protocol Odds, Conformal CI & 200x Bootstrap.
(function(R,F){if(typeof module==='object'&&module.exports)module.exports=F();else R.RadarModel=F();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
var EX={Bridge:1,'Canonical Bridge':1,'Liquid Staking':1,'Liquid Restaking':1,'Restaked BTC':1,CEX:1},NC=Object.assign({'Cross Chain Bridge':1,'Stablecoin Wrapper':1},EX);
var VR=/\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/,WR=/\b(wrapped|staked|staking)\b/i,XR=/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i,SR=/\b(vault|vaults|curator|prime|core|earn|strategies|layer|hub|spot|perps|lending|fusion|basis)\b/i;
var SF='Strong Farm',SL='Selective',SK='Skip',WL='watchlist',OL='offlist',ER='early',OT='Other',EV='E[Val|tok]',PT='P(token)',BS='BASELINE',KP='KEEP',SE='SELECTED',FC='FAIL_CTRL',PL='Permuted Placebo (12s)';
var DP={version:'radar-v10',train_ratio_min:0.01,train_ratio_max:10,huber_delta:0.5,ridge_lambda:0.1,wf_min_train:30,placebo_seeds:[1,2,3,4,5,6,7,8,9,10,11,12],growth_floor:-50,growth_cap:120,odds_prior_k:4,odds_floor:0.03,odds_cap:0.97,unknown_age_days:365,airdrop_pool_pct:0.1,dil_sensitivity:0.35,tbill_apr:0.045,hurdle_per_hr:25,boot_reps:200,tier_caps_usd:[2500,10000,50000],default_cap_usd:10000};
var M=Math,L=M.log10,cl=(v,a,b)=>M.min(b,M.max(a,v)),rn=(v,k)=>M.round(v*k)/k,r2=v=>rn(v,100),r3=v=>rn(v,1e3),r4=v=>rn(v,1e4),cp=(o,x)=>Object.assign({},o,x),A_is=Array.isArray;
var byS=(a,b)=>a<b?-1:a>b?1:0,sig=z=>1/(1+M.exp(-cl(z,-20,20))),noT=p=>!p.mcap_usd&&p.mcap_usd!==0&&!p.gecko_id&&!p.symbol,gT=g=>M.tanh(cl(g===null?0:g,-50,120)/35);
var sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),dot=(v,w)=>v.reduce((s,x,i)=>s+x*w[i],0),p10=z=>M.max(1,M.pow(10,z)),byD=l=>l.filter(x=>x.listed_at!==null).sort((a,b)=>byS(a.listed_at,b.listed_at)||byS(a.slug,b.slug));
var med=a=>{if(!a.length)return 0;var s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
var ageOf=(a,d)=>{if(!d)return null;var e=Date.parse(a+'T00:00:00Z'),s=Date.parse(d+'T00:00:00Z');return isFinite(e)&&isFinite(s)?M.max(1,M.floor((e-s)/864e5)):null;};
var sectorOf=c=>{var s=c||OT;return s==='Privacy'?s:/Curator|Capital Allocator|Yield|Farm|Liquidity Manager|Indexes|Governance/.test(s)?'Curators & Yield':/Lending|CDP|Collateral|Insurance/.test(s)?'Lending & CDP':/Dexs|Derivative|Option|Prediction|Launchpad|Marketplace/.test(s)?'DEX & Derivatives':/RWA|Basis|Synthetic|Stable|Reserve|CeDeFi|Payment|Card/.test(s)?'RWA & Payments':'Infra & Chains';};
var perm=(n,sd)=>{var s=(2166136261^M.imul(sd,2654435761))>>>0,a=[],i=0,k,j,t;for(;i<n;i++)a.push(i);for(k=n-1;k>0;k--){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;j=s%(k+1);t=a[k];a[k]=a[j];a[j]=t;}return a;};
function solve(A,b){var n=b.length,G=A.map((r,i)=>r.concat([b[i]])),i,r,m,t,v,c,k,f;for(i=0;i<n;i++){m=i;for(r=i+1;r<n;r++)if(M.abs(G[r][i])>M.abs(G[m][i]))m=r;t=G[i];G[i]=G[m];G[m]=t;v=G[i][i]||1e-12;for(c=i;c<=n;c++)G[i][c]/=v;for(k=0;k<n;k++)if(k!==i){f=G[k][i];for(c=i;c<=n;c++)G[k][c]-=f*G[i][c];}}return G.map(x=>x[n]);}
var protocolCaveat=p=>{var c=p.category||'';return/Curator|Allocator/.test(c)?{label:'Curator vault',note:'Curated vault.'}:c==='CDP'||c==='Stablecoin Wrapper'?{label:'Unverified on DL',note:'DL records no token.'}:/^(Chain|Payments|CeDeFi)$/.test(c)?{label:'Infra / DL null',note:'Verify fee vs token.'}:null;};
function classifyUniverse758(sn){
var wl={},rt={},sc={},rk=[],lv=[],ex=[],rc={},ra={},rx={},sp=p=>p.slug.split('-')[0]||'';sn.watchlist.forEach(s=>{wl[s]=1;});
sn.protocols.forEach(p=>{var r=sp(p);if(r.length>=3)sc[r]=(sc[r]||0)+1;if(!noT(p)&&r.length>=4&&(!rt[r]||p.tvl_usd>rt[r].t))rt[r]={t:p.tvl_usd,s:p.symbol||p.gecko_id||p.slug};});
var ru=[[p=>(p.category||'')==='CEX'||XR.test(p.name),'CEX / Exchange'],[p=>/^(Bridge|Canonical Bridge|Cross Chain Bridge)$/.test(p.category||''),'Bridge / Canonical'],[p=>/^(Liquid Staking|Liquid Restaking|Restaked BTC)$/.test(p.category||''),'LST / Restaking'],[p=>(p.category||'')==='Stablecoin Wrapper'||WR.test(p.name),'Wrapped / Staked'],[p=>VR.test(p.name),'Versioned V2/V3']];
sn.protocols.forEach(p=>{if(wl[p.slug]){rk.push({p,tier:WL,parent:null});return;}if(!noT(p)){lv.push(p);return;}var m=ru.find(x=>x[0](p)),rs=m?m[1]:null,r=sp(p);if(rs){rc[rs]=(rc[rs]||0)+1;ra[rs]=(ra[rs]||0)+p.tvl_usd;(rx[rs]=rx[rs]||[]).push({name:p.name,tvl_usd:p.tvl_usd});ex.push({slug:p.slug,name:p.name,tvl_usd:p.tvl_usd,reason:rs});}else rk.push({p,tier:p.tvl_usd>=sn.floor_usd?OL:ER,parent:r.length>=4&&rt[r]?rt[r].s:null});});
return{ranked:rk,live:lv,excluded:ex,reasonCounts:rc,exclAudit:Object.keys(rc).map(rs=>({reason:rs,count:rc[rs],tvl_usd:ra[rs],examples:rx[rs].sort((a,b)=>b.tvl_usd-a.tvl_usd).slice(0,3)})).sort((a,b)=>b.tvl_usd-a.tvl_usd),roots:rt,slugCnt:sc};
}
function collectLivePeers(ps,asOf,prm){
var p=prm||DP,bs={},all=[],ib=0,ex=0,st=(a,b)=>b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug);ps.forEach(x=>{if(x.symbol)(bs[x.symbol.toUpperCase()]=bs[x.symbol.toUpperCase()]||[]).push(x);});
Object.keys(bs).sort().forEach(sy=>{var ms=bs[sy];if(!ms.some(m=>m.mcap_usd>0))return;var r0=ms.slice().sort(st)[0],ok=ms.filter(m=>!EX[m.category||'']&&m.tvl_usd>0).sort(st);if(!ok.length)return;var ld=ok[0],tv=sum(ms,m=>M.max(0,m.tvl_usd)),mc=M.max(...ms.map(m=>m.mcap_usd||0));if(tv<=0||mc<=0)return;var rt=mc/tv,bd=rt>=p.train_ratio_min&&rt<=p.train_ratio_max;bd?ib++:ex++;var ed=ms.map(m=>m.listed_at).filter(Boolean).sort()[0]||null;all.push({symbol:sy,slug:ld.slug,name:ld.name,category:ld.category||OT,sector:sectorOf(ld.category),px:Boolean(EX[r0.category||'']),tvl_usd:tv,mcap_usd:mc,ratio:r4(rt),band:bd,x:L(tv),y:L(mc),g:cl(ld.change_7d===null?0:ld.change_7d,p.growth_floor,p.growth_cap)/100,gt:gT(ld.change_7d),listed_at:ed,age:ed?ageOf(asOf,ed):null});});
all.sort(st);return{allPeers:all,inBandCount:ib,extremeCount:ex};
}
function fitRobustSizeCurve(tp,fns,prm,lams){
var p=prm||DP,t=tp.filter(e=>e.band);if(t.length<8)t=tp;
var n=t.length,ms=fns.map(f=>sum(t,f)/n),ss=fns.map((f,j)=>M.sqrt(sum(t,e=>M.pow(f(e)-ms[j],2))/n)||1),zv=e=>[1,...fns.map((f,j)=>(f(e)-ms[j])/ss[j])],d=1+fns.length,wt=t.map(()=>1),w=new Array(d).fill(0),dl=p.huber_delta,ls=lams||fns.map(()=>p.ridge_lambda),it,i,r,c,k;
for(it=0;it<12;it++){var XX=Array.from({length:d},()=>new Array(d).fill(0)),Xy=new Array(d).fill(0);for(i=0;i<n;i++){var e=t[i],v=zv(e),u=wt[i];for(r=0;r<d;r++){Xy[r]+=u*v[r]*e.y;for(c=0;c<d;c++)XX[r][c]+=u*v[r]*v[c];}}for(k=1;k<d;k++)XX[k][k]+=(ls[k-1]!==undefined?ls[k-1]:p.ridge_lambda);w=solve(XX,Xy);wt=t.map(e2=>{var rv=M.abs(e2.y-dot(zv(e2),w));return rv<=dl?1:dl/rv;});}
var sl=w.slice(1).map((wj,j)=>wj/ss[j]);return{intercept:w[0]-sl.reduce((s,bj,j)=>s+bj*ms[j],0),slopes:sl,predict:e=>p10(dot(zv(e),w))};
}
var fitSizeCurveModel=(ap,prm)=>{var p=prm||DP,f=fitRobustSizeCurve(ap,[e=>e.x],p,[p.ridge_lambda]);return{intercept:r4(f.intercept),slope_tvl:r4(f.slopes[0]),predict:f.predict};};
function fitTokenOddsModel(tr,fns,uc,prm,pens,w0){
var p=prm||DP,n=tr.length,bs=sum(tr,x=>x.has_token)/M.max(1,n);if(!fns.length&&!uc){var cs=cl(bs,p.odds_floor,p.odds_cap);return{weights:[0],baseRate:bs,predictSample:()=>cs};}
var tt={},cP={};tr.forEach(x=>{var o=tt[x.category]||(tt[x.category]=[0,0]);o[0]+=x.has_token;o[1]++;});Object.keys(tt).forEach(c=>{cP[c]=(tt[c][0]+p.odds_prior_k*bs)/(tt[c][1]+p.odds_prior_k);});
var lC=c=>{var pr=cl(cP[c]!==undefined?cP[c]:bs,0.03,0.97);return M.log(pr/(1-pr));},d=1+fns.length+(uc?1:0),w=w0?w0.slice():new Array(d).fill(0),pn=pens||fns.map(()=>1),epN=w0?30:480,vec=x=>{var v=[1,...fns.map(f=>f(x))];if(uc)v.push(lC(x.category));return v;},ep,i,j,k;
for(ep=0;ep<epN;ep++){var g=new Array(d).fill(0);for(i=0;i<n;i++){var v=vec(tr[i]),er=sig(dot(v,w))-tr[i].has_token;for(j=0;j<d;j++)g[j]+=er*v[j];}for(k=0;k<d;k++)w[k]-=(0.06/n)*(g[k]+(k===0?0:k<=fns.length?pn[k-1]:1)*w[k]);}
return{weights:w,baseRate:bs,predictSample:x=>cl(sig(dot(vec(x),w)),p.odds_floor,p.odds_cap)};
}
var aucOf=ps=>{var a=ps.filter(x=>x.y===1),b=ps.filter(x=>x.y===0);if(!a.length||!b.length)return 0.5;var w=0;a.forEach(x=>b.forEach(y=>{w+=x.p>y.p?1:x.p===y.p?0.5:0;}));return w/(a.length*b.length);};
var stPr=pr=>{var g=cl(pr.g*100,-60,120),ag=pr.age===null?365:pr.age;return M.max(1,0.25*pr.tvl_usd*(1+g*0.005)*(0.6+M.min(ag,1095)/1095*0.4));};
var avM=(rw,ks,d)=>{var o=cp(rw[0]);ks.forEach(k=>{o[k]=rn(sum(rw,x=>x[k])/rw.length,d||100);});return o;};
var qFin=(a,p)=>{var m=a.length;return p<0.5?a[M.max(0,M.floor((m+1)*p)-1)]:a[M.min(m-1,M.ceil((m+1)*p)-1)];};
function runDualHeldOutValidation(ap,os,prm){
var p=prm||DP,sds=p.placebo_seeds,dl=p.huber_delta,rl=p.ridge_lambda,dt=byD(ap),wfS=M.min(p.wf_min_train,M.floor(dt.length*0.5)),ys=ap.map(t=>t.y);
var cR=e=>{var my=sum(ys,v=>v)/ys.length;return 1-sum(e,x=>x*x)/sum(ys,v=>(v-my)*(v-my));},mF=e=>M.pow(10,sum(e,M.abs)/e.length),hL=e=>sum(e,x=>{var a=M.abs(x);return a<=dl?0.5*a*a:dl*(a-0.5*dl);})/e.length;
var evV=(lb,ls,st,mk)=>{var d=byD(ls),l=ls.map((t,i)=>t.y-L(M.max(1,mk(ls.filter((_,j)=>j!==i))(t)))),w=d.slice(wfS).map((tw,k)=>tw.y-L(M.max(1,mk(d.slice(0,wfS+k))(tw))));return{target:EV,feature:lb,status:st,loo_r2:r3(cR(l)),loo_medf:r2(p10(med(l.map(M.abs)))),loo_mae:r2(mF(l)),loo_huber:r3(hL(l)),wf_medf:r2(p10(med(w.map(M.abs)))),wf_mae:r2(mF(w)),wf_huber:r3(hL(w)),_e:l};};
var mkL=(f,l)=>tr=>fitRobustSizeCurve(tr,f,p,l).predict,mkS=tr=>{var f=fitRobustSizeCurve(tr,[e=>e.x],p,[rl]),bs={};tr.filter(e=>e.band).forEach(e=>{(bs[e.sector]=bs[e.sector]||[]).push(e.y-L(f.predict(e)));});return t=>{var a=bs[t.sector]||[];return M.pow(10,L(f.predict(t))+sum(a,v=>v)/(a.length+20));};};
var evE=[['Starter (0.25x*g*m)',BS,()=>stPr],['Intercept (median)',BS,mkL([],null)],['log10(TVL) Power-Law',SE,mkL([e=>e.x],[rl])],['+ Sector EB (k=20)','REJECT (WF MAE)',mkS],['+ tanh(7d) on EV','REJECT (Med/R2)',mkL([e=>e.x,e=>e.gt],[rl,40])]].map(a=>evV(a[0],ap,a[1],a[2]));
var vF=evE[2],vP=sds.map(sd=>{var ix=perm(ap.length,sd);return evV(PL,ap.map((e,i)=>cp(e,{x:ap[ix[i]].x})),FC,mkL([e=>e.x],[rl]));});
var vFC=vP.filter(r=>!(r.loo_mae<vF.loo_mae&&r.loo_medf<=vF.loo_medf&&r.loo_r2>vF.loo_r2&&r.wf_mae<vF.wf_mae&&r.wf_huber<vF.wf_huber)).length,vPl=avM(vP,['loo_medf','loo_mae','wf_medf','wf_mae'],100);['loo_r2','loo_huber','wf_huber'].forEach(k=>{vPl[k]=r3(sum(vP,r=>r[k])/vP.length);});
var c50=0,c80=0;ap.forEach((t,i)=>{var tr=ap.filter((_,j)=>j!==i),f=fitRobustSizeCurve(tr,[e=>e.x],p,[rl]),te=tr.map(e=>e.y-L(M.max(1,f.predict(e)))).sort((a,b)=>a-b),er=t.y-L(M.max(1,f.predict(t)));if(er>=qFin(te,0.25)&&er<=qFin(te,0.75))c50++;if(er>=qFin(te,0.10)&&er<=qFin(te,0.90))c80++;});
var sL=vF._e.slice().sort((a,b)=>a-b),evO=(lb,ls,fns,uc,pens,st)=>{
var dO=byD(ls),cut=M.floor(dO.length*0.7),b5=0,a5=0;for(var f=0;f<5;f++){var m=fitTokenOddsModel(ls.filter((_,i)=>i%5!==f),fns,uc,p,pens),fp=[];ls.filter((_,i)=>i%5===f).forEach(t=>{var pr=m.predictSample(t);b5+=M.pow(pr-t.has_token,2);fp.push({y:t.has_token,p:pr});});a5+=aucOf(fp)/5;}
var mw=fitTokenOddsModel(dO.slice(0,cut),fns,uc,p,pens),wp=dO.slice(cut).map(t=>({y:t.has_token,p:mw.predictSample(t)}));
return{target:PT,feature:lb,status:st,cv_auc:r4(a5),cv_brier:r4(b5/ls.length),wf_auc:r4(aucOf(wp)),wf_brier:r4(sum(wp,x=>M.pow(x.p-x.y,2))/wp.length)};
};
var oF=[x=>x.x_tvl,x=>x.x_ch,x=>x.l_age,x=>x.x_age,x=>x.x_fam,x=>x.x_sub,x=>x.x_gt],oP=[1,1,1,1,1,1,8];
var oE=[['Base Rate (const)',[],false,[],BS],['+ Category EB',[],true,[],KP],['+ TVL & Multi-Chain',oF.slice(0,2),true,[1,1],KP],['+ Age (listed_at)',oF.slice(0,4),true,[1,1,1,1],KP],['+ Family / Sub-Arm',oF.slice(0,6),true,[1,1,1,1,1,1],KP],['+ tanh(7d) Momentum',oF,true,oP,SE]].map(a=>evO(a[0],os,a[1],a[2],a[3],a[4]));
var oFn=oE[5],oPR=sds.map(sd=>{var ix=perm(os.length,sd);return evO(PL,os.map((o,i)=>cp(os[ix[i]],{slug:o.slug,has_token:o.has_token,listed_at:o.listed_at})),oF,true,oP,FC);});
var oFC=oPR.filter(r=>r.cv_auc<oFn.cv_auc&&r.cv_brier>oFn.cv_brier&&r.wf_brier>oFn.wf_brier).length,oPl=avM(oPR,['cv_auc','cv_brier','wf_auc','wf_brier'],1e4),stp=o=>{var c=cp(o);delete c._e;return c;},dOL=byD(os).length;
return{peer_count:ap.length,wf_val_n:dt.length-wfS,odds_n:os.length,wf_odds_n:dOL-M.floor(dOL*0.7),loo_p10_mult:r2(M.pow(10,qFin(sL,0.1))),loo_bear_mult:r2(M.pow(10,qFin(sL,0.25))),loo_bull_mult:r2(M.pow(10,qFin(sL,0.75))),loo_p90_mult:r2(M.pow(10,qFin(sL,0.9))),cov_50_hits:c50,cov_50_pct:r2(c50/ap.length*100),cov_80_hits:c80,cov_80_pct:r2(c80/ap.length*100),val_starter:stp(evE[0]),val_final:stp(vF),val_placebo:stp(vPl),val_seeds_failed:vFC,odds_final:oFn,odds_placebo:oPl,odds_seeds_failed:oFC,ablation:evE.concat([vPl]).map(stp).concat(oE,[oPl])};
}
var runPlaceboControl=v=>({passed:v.val_seeds_failed===12&&v.val_placebo.loo_mae>v.val_final.loo_mae&&v.odds_seeds_failed===12&&v.odds_placebo.cv_auc<v.odds_final.cv_auc,seeds:12,val_seeds_failed:v.val_seeds_failed,odds_seeds_failed:v.odds_seeds_failed});
function runBootstrapRanks(sc,peers,os,oF,oFns,prm){
var nR=sc.length,lo=new Array(nR).fill(nR),hi=new Array(nR).fill(1),s=20261114,rp=prm.boot_reps||200,pn=[1,1,1,1,1,1,8],rn2=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s;};
for(var b=0;b<rp;b++){
var bp=[],bo=[],i=0,j=0,rk;for(;i<peers.length;i++)bp.push(peers[rn2()%peers.length]);for(;j<os.length;j++)bo.push(os[rn2()%os.length]);
var cv=fitSizeCurveModel(bp,prm),om=fitTokenOddsModel(bo,oFns,true,prm,pn,oF.weights),vs=sc.map((it,ix)=>{var pr=om.predictSample(it.feat)*it.disc,pt=cl(it.parent?cl(pr,0.05,0.40):it.tier===OL?cl(pr,0.08,0.78):pr,0.05,0.92);return{ix,v:M.round(p10(cv.intercept+cv.slope_tvl*it.lx)*pt)};}).sort((a,b2)=>b2.v-a.v||a.ix-b2.ix);
for(rk=0;rk<nR;rk++){var k=vs[rk].ix;if(rk+1<lo[k])lo[k]=rk+1;if(rk+1>hi[k])hi[k]=rk+1;}
}
return{lo,hi};
}
var selectNearestLivePeers=(p,peers)=>{var c=p.category||OT,s=sectorOf(c),lx=L(M.max(1,p.tvl_usd));return peers.filter(e=>e.band&&!e.px&&(s==='Privacy'||e.sector!=='Privacy')).map(e=>({e,d:M.abs(lx-e.x)+(e.category===c?0:e.sector===s?0.35:2.5)})).sort((a,b)=>a.d-b.d||byS(a.e.slug,b.e.slug)).slice(0,4).map(x=>{var e=x.e;return{name:e.name,symbol:e.symbol,tvl_usd:e.tvl_usd,mcap_usd:e.mcap_usd,ratio:e.ratio,x:r3(e.x),y:r3(e.y),same_cat:e.category===c};});};
var gasOf=c=>c==='Ethereum'?{f:4,e:14,w:6,x:12,t:'Ethereum L1'}:(c==='Bitcoin'||c==='Bittensor')?{f:2.5,e:5,w:2,x:4.5,t:'L1'}:{f:0.35,e:0.6,w:0.25,x:0.5,t:'Low-Fee'};
var pickCh=cs=>{if(!cs||!cs.length)return{p:'primary',s:null};var lo=c=>c!=='Ethereum'&&c!=='Bitcoin'&&c!=='Bittensor',p=cs.find(lo)||cs[0],s=cs.find(c=>c!==p&&lo(c))||cs.find(c=>c!==p)||null;return{p,s};};
function catAct(p,ch,cap){var c=(p.category||'').toLowerCase(),n=p.name,z=` (${ch}).`,d=`$${cap}`,r=([[/curator|allocator/,`Deposit ${d} in ${n} vault|Verify receipt|Rotate 10% ${n} wk|Queue exit.`],[/lend|cdp|collateral/,`Supply ${d} USDC ${n}|Check HF>1.8|Cycle $25 borrow wk|Repay & exit.`],[/dex|liquidity/,`LP ${d} +/-5% ${n}|Swap $50|Rebalance LP wk|Remove LP.`],[/rwa/,`Mint ${d} ${n} RWA|Verify carry|Compound yield wk|Redeem par.`],[/basis/,`Stake ${d} ${n} basis|Verify carry|Restake wk|Unwind basis.`],[/derivative|option/,`Fund ${d} margin <=2x|Post 2 quotes|Settle wk|Close orders.`],[/prediction/,`Fund ${d} ${n}, 2 quotes|Track fills|Roll markets wk|Redeem shares.`]].find(x=>x[0].test(c))||[0,`Deposit ${d} USDC ${n}|Verify receipt|Compound wk|Exit ${n}.`])[1].split('|');return{e:r[0]+z,w1:r[1]+z,wN:r[2]+z,r:r[3]};}
function evalTier(p,age,imp,pT,prm,cap,gas){
var c7=p.change_7d,g7=c7===null?0:c7,out=c7!==null&&c7<=-10,mo=c7!==null&&c7>-10&&c7<=-3,cL=(p.category||'').toLowerCase(),ny=/prediction|derivative|payment|insurance/.test(cL);
var df=r3(1+(cl(g7,0,60)/100)*prm.dil_sensitivity),hd=age!==null&&age<180?45:30,wk=M.max(4,M.floor(hd/7)),tg=r2(gas.f+gas.e+gas.w*wk+gas.x);
var dr=r2(cap*(0.0004+M.min(0.0055,(cap/M.max(5e6,p.tvl_usd))*18)+(ny?prm.tbill_apr:prm.tbill_apr*0.12)*(hd/365))),flt=c7!==null&&c7<-3?M.min(0.008,(-g7-3)*0.0004):0;
var rk=r2(cap*((age!==null&&age<365||out||/dex|derivative/.test(cL)?0.0065:0.003)*(hd/365)+flt)),sh=cap/M.max(1,p.tvl_usd*df+30e6*M.max(0,1-p.tvl_usd/50e6)+cap),gr=r2(imp*prm.airdrop_pool_pct*sh),tc=r2(tg+dr+rk),ne=r2(gr-tc),am=27+wk*5,nh=r2(ne/(am/60));
var vd=ne>=20&&nh>=(prm.hurdle_per_hr||25)&&pT>=0.45&&c7!==null&&c7>=0?SF:(ne>0?SL:SK);if(out&&ne<25)vd=SK;
return{cap,hold_days:hd,weeks:wk,active_minutes:am,outflow_watch:out,mild_outflow:mo,outflow_tag:out?'WAIT <=-10%':(mo?'OUTFLOW WATCH':null),gross_ev_usd:gr,total_gas_usd:tg,drag_usd:dr,risk_usd:rk,total_cost_usd:tc,net_ev_usd:ne,net_per_hr:nh,verdict:vd,share_bps:r2(sh*1e4)};
}
var rowDriver=(p,ag,pT,fm,par)=>par?'Parent: '+par:fm.outflow_watch?'WAIT <=-10%':fm.mild_outflow?'Outflow '+p.change_7d.toFixed(1)+'%':fm.verdict===SF&&fm.net_per_hr>=50?'Top $/hr · '+fm.chain:fm.verdict===SF?'Strong ROI · '+fm.chain:p.tvl_usd>=1e9?'Mega-TVL':fm.verdict===SK&&fm.total_gas_usd>=15?fm.chain+' gas':fm.chain+' · '+fm.growth_regime;
function buildCostedFarmPlan(p,age,imp,pT,params,capSc){
var prm=params||DP,cs=pickCh(p.chains),ch=cs.p,sec=cs.s,gas=gasOf(ch),c7=p.change_7d,g7=c7===null?0:c7;
var ts=prm.tier_caps_usd.map(c=>evalTier(p,age,imp,pT,prm,M.round(c*(capSc||1)),gas)),m=ts[1],rm=M.max(2,m.weeks-2),a=catAct(p,ch,m.cap),sN=sec?` + $${M.round(m.cap*0.2)} ${sec}`:'';
var reg=c7===null?'No 7d':g7>=20?'Surge':g7>=3?'Inflow':m.outflow_watch?'Outflow <=-10%':m.mild_outflow?'7d Dip':'Steady';
var sd=[['Day 0',`Isolate wallet; check ${p.name}.`,0,0,0,5],['Day 1',`Fund $${m.cap} on ${ch} (${gas.t}).`,1,gas.f,m.cap,5],['Day 2',a.e,2,gas.e,m.cap,12],['Day 7',a.w1,1,gas.w,m.cap,5],['Day 14',a.wN.replace(' wk','')+sN+'.',sec?2:1,gas.w,m.cap,5],[`Days 21–${m.weeks*7}`,`${a.wN} (${rm}x).`,rm,r2(gas.w*rm),m.cap,rm*5],[`Day ${m.hold_days}`,`${a.r} Confirm.`,0,0,m.cap,10],[`Day ${m.hold_days+1}`,`Log $${m.total_cost_usd.toFixed(2)} cost ($${m.total_gas_usd.toFixed(2)}g+$${m.drag_usd.toFixed(2)}d+$${m.risk_usd.toFixed(2)}r).`,1,gas.x,0,5]].map(x=>({day:x[0],action:x[1],tx:x[2],gas:x[3],cap:x[4],min:x[5]}));
var st=sd.map(x=>{var s=`${x.day} | ${x.action} (${x.tx} tx) $${x.gas.toFixed(2)} gas${x.cap>0?' + $'+x.cap:''}, ${x.min}m.`;return s.length>600?s.slice(0,596)+'...':s.length<20?s+' Confirm portal.':s;});
return{meta:cp(m,{chain:ch,growth_regime:reg,tiers:ts,schedule:sd}),steps:st};
}
var scoreSingleRow=(r,cv,prm,cs)=>{var pr=prm||DP,cd=M.round(p10(cv.intercept+cv.slope_tvl*L(M.max(1,r.tvl_usd)))),im=M.max(1,M.round(cd*r.p_token));return{cond_fdv_usd:cd,implied_value_usd:im,farm:buildCostedFarmPlan(r,r.age_days,im,r.p_token,pr,cs||1).meta};};
function buildRadar(sn,cpP){
var prm=cp(DP,cpP||{}),pt=classifyUniverse758(sn),pr=collectLivePeers(sn.protocols,sn.as_of,prm),pe=pr.allPeers,cv=fitSizeCurveModel(pe,prm),oS=[],K=sn.as_of;
var mkF=(p,ag)=>{var r=p.slug.split('-')[0]||'';return{slug:p.slug,category:p.category||OT,has_token:noT(p)?0:1,listed_at:p.listed_at,l_age:L(ag||365)-2.7,x_age:cl(ag||365,0,2e3)/365-2,x_tvl:L(M.max(1,p.tvl_usd))-7.5,x_ch:M.log2(M.max(1,(p.chains||[]).length))-1,x_fam:r.length>=3&&pt.slugCnt[r]>1?1:0,x_sub:SR.test(p.name)?1:0,x_gt:gT(p.change_7d)};};
sn.protocols.forEach(p=>{if(p.listed_at!==null&&(!noT(p)||(!NC[p.category||'']&&!VR.test(p.name)&&!WR.test(p.name)&&!XR.test(p.name))))oS.push(mkF(p,ageOf(K,p.listed_at)));});
var oFns=[x=>x.x_tvl,x=>x.x_ch,x=>x.l_age,x=>x.x_age,x=>x.x_fam,x=>x.x_sub,x=>x.x_gt],oF=fitTokenOddsModel(oS,oFns,true,prm,[1,1,1,1,1,1,8]),val=runDualHeldOutValidation(pe,oS,prm),plc=runPlaceboControl(val);
var sc=pt.ranked.map(it=>{
var p=it.p,ag=ageOf(K,p.listed_at),ft=mkF(p,ag),lx=L(M.max(1,p.tvl_usd)),ds=it.parent?0.22:it.tier===OL?0.68:1,pR=oF.predictSample(ft);
var pT=r4(it.parent?cl(pR*ds,0.05,0.40):it.tier===OL?cl(pR*ds,0.08,0.78):cl(pR,0.08,0.92)),cd=M.round(p10(cv.intercept+cv.slope_tvl*lx)),im=M.max(1,M.round(cd*pT)),fp=buildCostedFarmPlan(p,ag,im,pT,prm,1);
return{p,tier:it.tier,parent:it.parent,lx,age:ag,pT,cd,im,disc:ds,feat:ft,p10:M.max(1,M.round(im*val.loo_p10_mult)),bear:M.max(1,M.round(im*val.loo_bear_mult)),bull:M.max(1,M.round(im*val.loo_bull_mult)),p90:M.max(1,M.round(im*val.loo_p90_mult)),fp,drv:rowDriver(p,ag,pT,fp.meta,it.parent),peers:selectNearestLivePeers(p,pe),caveat:protocolCaveat(p)};
}).sort((a,b)=>b.im-a.im||byS(a.p.slug,b.p.slug));
var bt=runBootstrapRanks(sc,pe,oS,oF,oFns,prm),bs=sc.map((it,i)=>{var p=it.p;return{rank:i+1,rank_lo:bt.lo[i],rank_hi:bt.hi[i],slug:p.slug,name:p.name,tier:it.tier,parent:it.parent,sector:sectorOf(p.category),category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,age_days:it.age,p_token:it.pT,cond_fdv_usd:it.cd,implied_value_usd:it.im,p10_value_usd:it.p10,bear_value_usd:it.bear,bull_value_usd:it.bull,p90_value_usd:it.p90};});
var bd=sc.map((it,i)=>{var m=it.fp.meta;return cp(bs[i],{caveat_label:it.caveat?it.caveat.label:null,outflow_watch:m.outflow_watch,outflow_tag:m.outflow_tag,farm_verdict:m.verdict,net_ev_usd:m.net_ev_usd,net_per_hr:m.net_per_hr,farm_steps:it.fp.steps});});
var lv=pt.live.slice().sort((a,b)=>(b.mcap_usd||-1)-(a.mcap_usd||-1)||b.tvl_usd-a.tvl_usd||byS(a.slug,b.slug)).slice(0,25).map(p=>({name:p.name,symbol:p.symbol,category:p.category,chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,mcap_usd:p.mcap_usd,ratio:p.mcap_usd>0&&p.tvl_usd>0?r4(p.mcap_usd/p.tvl_usd):null}));
var cn=(k,v)=>bd.filter(r=>r[k]===v).length,cts={total:sn.protocols.length,watchlist:cn('tier',WL),offlist:cn('tier',OL),early:cn('tier',ER),ranked:bd.length,live:pt.live.length,excluded:pt.excluded.length,verdict_strong:cn('farm_verdict',SF),verdict_selective:cn('farm_verdict',SL),verdict_skip:cn('farm_verdict',SK)};
return{board:bd,audit:{model:prm.version,as_of:K,counts:cts,curve:cv,cv:{loo_n:val.peer_count,odds_n:val.odds_n,cov50:val.cov_50_pct,cov80:val.cov_80_pct},plc},payload:{as_of:K,source:sn.source,floor_usd:sn.floor_usd,params:prm,curve:cv,counts:cts,validation:val,placebo_control:plc,excl_audit:pt.exclAudit,scatter:pe.map(e=>[r3(e.x),r3(e.y),e.symbol,e.band?1:0]),rows:sc.map((it,i)=>cp(bs[i],{driver:it.drv,caveat:it.caveat,farm:it.fp.meta,peers:it.peers})),live:lv}};
}
function verifyBoardIntegrity(bd,sn){
if(!A_is(bd)||bd.length<100||bd.length>4e3)return'n';
var vl={},se={};sn.protocols.forEach(p=>{vl[p.slug]=1;});
for(var i=0;i<bd.length;i++){var r=bd[i],st=r.farm_steps;if(!vl[r.slug]||se[r.slug]||r.rank!==i+1||!Number.isSafeInteger(r.implied_value_usd)||r.implied_value_usd<=0||(i>0&&r.implied_value_usd>bd[i-1].implied_value_usd)||!A_is(st)||st.length<3||st.length>12||st.some(s=>s.trim().length<20||s.trim().length>600))return'bad '+r.slug;se[r.slug]=1;}
return sn.watchlist.some(s=>!se[s])?'wl':bd[0].implied_value_usd===bd[bd.length-1].implied_value_usd?'flat':null;
}
return{DEFAULT_PARAMS:DP,sectorOf,protocolCaveat,rowDriver,classifyUniverse758,collectLivePeers,fitRobustSizeCurve,fitSizeCurveModel,fitTokenOddsModel,runDualHeldOutValidation,runPlaceboControl,runBootstrapRanks,selectNearestLivePeers,buildCostedFarmPlan,scoreSingleRow,buildRadar,verifyBoardIntegrity};
});
