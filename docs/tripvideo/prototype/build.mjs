import {readFileSync,writeFileSync} from 'node:fs';
// Run from the repository root: node docs/tripvideo/prototype/build.mjs
const R=new URL('../../../app/src/',import.meta.url).href;const at=(p)=>new URL(p,R);const here=(p)=>new URL(p,import.meta.url);
const {decodeRoadGraph}=await import(R+'matching/roadGraph.ts');
const {applyVideoPalette,applyVideoSatellite}=await import(R+'map/videoPalette.ts');
const raw=JSON.parse(readFileSync(at('../../content/roads.json'),'utf8'));
const g=decodeRoadGraph(raw);
const st=JSON.stringify(JSON.parse(readFileSync(at('../assets/map/light.json'),'utf8'))).replaceAll('{{TILES_PMTILES}}','pmtiles:///app/assets/map/madeira.pmtiles').replaceAll('{{TERRAIN_PMTILES}}','pmtiles:///app/assets/map/madeira-terrain.pmtiles').replaceAll('{{GLYPHS}}','/app/assets/map/fonts');
const style=applyVideoSatellite(applyVideoPalette(JSON.parse(st)),'pmtiles:///app/assets/map/madeira-satellite.pmtiles');
writeFileSync(here('style.json'),JSON.stringify(style));
const K=raw.edgeKind; const by={};let tot=0;const tl=new Float64Array(g.edgeCount);
for(let e=0;e<g.edgeCount;e++){const k=K[e].toLowerCase();by[k]=(by[k]||0)+g.edgeLength[e]/1000;}
console.log('km by kind',Object.fromEntries(Object.entries(by).map(([k,v])=>[k,Math.round(v)])));
const cost={m:.6,p:.7,r:.8,t:1.2,f:9,l:9,a:9};const wt=e=>g.edgeLength[e]*(cost[K[e].toLowerCase()]??3);
const main=(la,lo)=>{let b=-1,bd=1e9;for(let e=0;e<g.edgeCount;e++){if('mprt'.indexOf(K[e].toLowerCase())<0)continue;const i=g.pointStart[e];const d=Math.hypot(g.lat[i]-la,(g.lon[i]-lo)*.84);if(d<bd){bd=d;b=g.edgeFrom[e];}}return b;};
function route(a,b){const D=new Float64Array(g.nodeCount).fill(1e18),P=new Int32Array(g.nodeCount).fill(-1),Q=[[0,a]];D[a]=0;
 const push=x=>{Q.push(x);let i=Q.length-1;while(i){const p=i-1>>1;if(Q[p][0]<=Q[i][0])break;[Q[p],Q[i]]=[Q[i],Q[p]];i=p;}};const pop=()=>{const r=Q[0],l=Q.pop();if(Q.length){Q[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=Q.length)break;if(c+1<Q.length&&Q[c+1][0]<Q[c][0])c++;if(Q[i][0]<=Q[c][0])break;[Q[c],Q[i]]=[Q[i],Q[c]];i=c;}}return r;};
 while(Q.length){const[d,n]=pop();if(n===b)break;if(d>D[n])continue;for(let i=g.adjStart[n];i<g.adjStart[n+1];i++){const e=g.adjEdge[i],m=g.edgeFrom[e]===n?g.edgeTo[e]:g.edgeFrom[e],nd=d+wt(e);if(nd<D[m]){D[m]=nd;P[m]=e;push([nd,m]);}}}
 const out=[];let n=b;while(n!==a){const e=P[n];if(e<0)return out;const s=g.pointStart[e],t=g.pointStart[e+1],pts=[];for(let i=s;i<t;i++)pts.push([g.lon[i],g.lat[i]]);if(g.edgeTo[e]!==n)pts.reverse();out.unshift(...pts);n=g.edgeFrom[e]===n?g.edgeTo[e]:g.edgeFrom[e];}return out;}
const PL={funchal:[32.6500,-16.9080],canico:[32.6505,-16.8400],machico:[32.7180,-16.7660],santana:[32.8050,-16.8810],vicente:[32.8050,-17.0440],moniz:[32.8660,-17.1700],calheta:[32.7200,-17.1760],ribeira:[32.6720,-17.0630],poiso:[32.7140,-16.8880],camacha:[32.6790,-16.8440],caniçal:[32.7430,-16.7100]};
const nd=k=>main(...PL[k]);
const legs=[['funchal','canico',2.2,3.9],['canico','machico',3.9,4.6],['machico','santana',4.6,5.3],['funchal','ribeira',6.3,7],['machico','caniçal',6.3,7.2],['ribeira','vicente',6.8,8.1],['vicente','moniz',8.1,9.6],['ribeira','calheta',9.9,10.8],['funchal','poiso',9.9,10.4],['poiso','santana',10.3,10.9],['canico','camacha',9.9,10.6]];
const trip=legs.map(([a,b,s,t])=>({s,t,c:route(nd(a),nd(b)).filter((p,i,A)=>i%3===0||i===A.length-1).map(p=>p.map(v=>+v.toFixed(5)))}));
const reg=JSON.parse(readFileSync(at('../../content/regions.json'),'utf8'));
writeFileSync(here('trip.json'),JSON.stringify(trip));writeFileSync(here('regions.json'),JSON.stringify(reg));
