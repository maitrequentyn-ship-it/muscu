'use strict';
// Muscu : carnet de musculation personnel. D = données enregistrées sur l'appareil, S = état de l'écran.
const VERSION=1,KEY='muscu';
const COL={Pectoraux:'#ffc2a8',Dos:'#a9d3f5',Jambes:'#b5e6c8','Épaules':'#f6e3a1',Bras:'#f5b5d0',Abdos:'#93dbd8'};
const EQS=['Barre','Haltères','Poulie','Machine','Poids du corps','Kettlebell','Élastique','Autre'];
const SC=['#ffc2a8','#a9d3f5','#b5e6c8','#f6e3a1','#f5b5d0'],ACC=['#cdbcf7','#a9d3f5','#b5e6c8','#ffc2a8','#f5b5d0'];
const MO=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],WD=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const PER=[['1 sem',7],['1 mois',30],['3 mois',91],['6 mois',182],['Max',1e6]],MET=['Charge','Max estimé','Volume'];
const DAY=864e5,REST=4*36e5; // une séance commencée reste ouverte 4 h après minuit

/* ---------- Outils ---------- */
const $=i=>document.getElementById(i),A=$('app'),LI=matchMedia('(prefers-color-scheme:light)');
const E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nrm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/œ/g,'oe').toLowerCase().trim();
const sum=a=>a.reduce((x,y)=>x+y,0),wd=d=>(new Date(d).getUTCDay()+6)%7,moOf=d=>new Date(d).getUTCFullYear()*12+new Date(d).getUTCMonth();
const f=x=>(Math.round(x*100)/100||0).toLocaleString('fr-FR',{maximumFractionDigits:2}),sg=x=>{x=Math.round(x*100)/100;return(x>0?'+':x<0?'−':'')+f(Math.abs(x))};
const inp=x=>String(Math.round(x*100)/100).replace('.',',');
const parse=t=>{t=String(t).replace(/\s/g,'').replace(',','.');return /^\d+(\.\d*)?$|^\.\d+$/.test(t)&&+t<100000?+t:NaN};
const dt=d=>new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',timeZone:'UTC',...(new Date(d).getUTCFullYear()!==new Date(NOW).getUTCFullYear()&&{year:'2-digit'})});
const U=()=>D.P.u==='lb'?2.20462:1,W=x=>f(x*U())+' '+D.P.u,W0=x=>f(Math.round(x*U()))+' '+D.P.u,SW=x=>sg(x*U())+' '+D.P.u,SW0=x=>sg(Math.round(x*U()))+' '+D.P.u;
const WK=k=>k?W(k):'sans poids',toKg=x=>Math.round(x/U()*1000)/1000;
const vol=h=>h.k*sum(h.r),one=h=>Math.round(h.k*(1+Math.max(...h.r)/30));

/* ---------- Données ---------- */
const real=()=>{const n=new Date();return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())};
let NOW=real(),D,FULL=false,HC=null;
const PDEF={th:'sombre',col:0,an:1,up:1,sg:3,nb:4,lo:8,hi:10,n:5,u:'kg',per:2,goal:3,bk:7};
const fresh=()=>({v:1,seq:1,since:NOW,last:null,P:{...PDEF},ses:[],plan:{},ov:{},hist:[],own:[],fav:{},ob:{},bw:[],cur:null,again:null});
// Remet au propre des données lues (téléphone ou fichier de sauvegarde) : rien d'inattendu ne passe.
function clean(o){
  if(!o||typeof o!=='object'||!Array.isArray(o.ses)||!Array.isArray(o.hist))throw Error('format');
  const n=(x,d,a=0,b=1e5)=>typeof x==='number'&&isFinite(x)?Math.min(b,Math.max(a,x)):d,int=(x,d,a,b)=>Math.round(n(x,d,a,b)),day=x=>Math.round(n(x,NOW,0,8e12)/DAY)*DAY;
  const id=x=>String(x??'').replace(/[^\w-]/g,'').slice(0,80),tx=(x,d)=>String(x??'').slice(0,60)||d,arr=x=>Array.isArray(x)?x.filter(y=>y&&typeof y==='object'):[],obj=x=>x&&typeof x==='object'?x:{},one=(x,l,d)=>l.includes(x)?x:d;
  const p=obj(o.P),r=fresh(),reps=x=>Array.isArray(x)?x.map(y=>int(y,0,0,9999)):[];
  r.seq=int(o.seq,1,1,1e9);r.since=day(o.since);r.last=o.last==null?null:day(o.last);
  r.P={th:one(p.th,['sombre','clair','auto'],'sombre'),col:int(p.col,0,0,4),an:p.an?1:0,up:p.up?1:0,sg:one(p.sg,[3,5],3),nb:int(p.nb,4,1,10),lo:int(p.lo,8,1,50),hi:int(p.hi,10,1,50),n:one(p.n,[3,5,10],5),u:one(p.u,['kg','lb'],'kg'),per:int(p.per,2,0,4),goal:int(p.goal,3,1,7),bk:one(p.bk,[7,30,0],7)};
  r.ses=arr(o.ses).map((s,i)=>({id:id(s.id),name:tx(s.name,'Séance'),col:int(s.col,i%5,0,4),it:arr(s.it).map(x=>({c:id(x.c),nb:int(x.nb,4,1,20),lo:int(x.lo,8,1,999),hi:int(x.hi,10,1,999)}))}));
  r.own=arr(o.own).map(x=>({id:id(x.id),n:tx(x.n,'Exo'),m:one(x.m,Object.keys(COL),'Dos'),eq:EQS.includes(x.eq)?x.eq:'',del:x.del?1:0}));
  const has=s=>r.ses.some(x=>x.id===s);
  for(let i=0;i<7;i++){const s=obj(o.plan)[i];if(has(s))r.plan[i]=s}
  for(const[k,s]of Object.entries(obj(o.ov)))if(+k>0&&(s===-1||has(s)))r.ov[day(+k)]=s;
  r.hist=arr(o.hist).map(h=>({id:id(h.id),d:day(h.d),s:id(h.s),n:tx(h.n,'Séance'),col:int(h.col,0,0,4),x:arr(h.x).map(x=>({c:id(x.c),nb:int(x.nb,1,1,20),lo:int(x.lo,1,1,999),hi:int(x.hi,1,1,999),k:n(x.k,0),r:reps(x.r)}))})).sort((a,b)=>a.d-b.d);
  for(const k in obj(o.fav))r.fav[id(k)]=1;
  for(const[k,x]of Object.entries(obj(o.ob)))if(n(x,0)>0)r.ob[id(k)]=n(x,0);
  r.bw=arr(o.bw).filter(b=>n(b.v,0)>0).map(b=>({d:day(b.d),v:n(b.v,0)})).sort((a,b)=>a.d-b.d);
  const c=o.cur;if(c&&Array.isArray(c.x))r.cur={d:day(c.d),t:n(c.t,0,0,8e15),s:id(c.s),n:tx(c.n,'Séance'),col:int(c.col,0,0,4),sig:String(c.sig??''),x:arr(c.x).map(x=>({c0:id(x.c0),c:id(x.c),nb:int(x.nb,1,1,20),lo:int(x.lo,1,1,999),hi:int(x.hi,1,1,999),k:x.k==null?null:n(x.k,0),r:int(x.r,1,1,999),done:reps(x.done)}))};
  if(o.again&&has(o.again.s))r.again={d:day(o.again.d),s:o.again.s};
  // Les identifiants doivent rester uniques après une restauration
  for(const x of[...r.ses,...r.own,...r.hist]){const m=/^[a-z](\d+)$/.exec(x.id);if(m)r.seq=Math.max(r.seq,+m[1]+1)}
  return r}
function load(){let t=null;try{t=localStorage.getItem(KEY)}catch{FULL=true}
  if(t==null)return fresh();
  try{return clean(JSON.parse(t))}catch{try{localStorage.setItem(KEY+'-illisible-'+Date.now(),t)}catch{}return fresh()}}
function save(){HC=null;try{localStorage.setItem(KEY,JSON.stringify(D));FULL=false}catch{FULL=true}}
const uid=p=>p+D.seq++;

const BASE=new Map(EXOS.map(([id,n,m,eq,sub,kw])=>[id,{id,n,m,eq,sub,kw}]));
const X=c=>D.own.find(o=>o.id===c)||BASE.get(c)||{id:c,n:'Exo inconnu',m:'Dos',eq:''};
const H=c=>{if(!HC){HC=new Map();for(const h of D.hist)for(const x of h.x)if(x.r.length){if(!HC.has(x.c))HC.set(x.c,[]);HC.get(x.c).push({d:h.d,k:x.k,r:x.r})}}return HC.get(c)||[]};
const ses=i=>D.ses.find(s=>s.id===i),on=d=>D.hist.filter(h=>h.d===d),began=()=>!!D.cur&&D.cur.x.some(x=>x.done.length);
const fut=d=>{if(d<NOW||on(d).length)return null;const s=D.ov[d]??D.plan[wd(d)]??null;return s===-1||!ses(s)?null:s};
const act=()=>began()?D.cur.s:D.again?.d===NOW&&ses(D.again.s)?D.again.s:fut(NOW);
const sN=s=>E(s.name),sX=s=>s.it.map(o=>E(X(o.c).n)).join(', ');
const lastK=c=>H(c).at(-1)?.k??(X(c).eq==='Poids du corps'?0:null);
const pre=x=>{const r=H(x.c).at(-1)?.r;return Math.max(1,r?r[Math.min(x.done.length,r.length-1)]:x.done.at(-1)??x.lo)};
const slot=(c0,c,o)=>{const x={c0,c,nb:o.nb,lo:o.lo,hi:o.hi,k:lastK(c),r:1,done:[]};x.r=pre(x);return x};
const ok=x=>x.done.length>=x.nb;
function tick(){const r=real();NOW=began()&&r>D.cur.d&&Date.now()-D.cur.t<REST?D.cur.d:r}
// Range la séance en cours dans l'historique
function close(){const c=D.cur;D.hist.push({id:uid('h'),d:c.d,s:c.s,n:ses(c.s)?.name??c.n,col:ses(c.s)?.col??c.col,x:c.x.map(x=>({c:x.c,nb:x.nb,lo:x.lo,hi:x.hi,k:x.k??0,r:x.done}))});D.hist.sort((a,b)=>a.d-b.d);D.cur=null;D.again=null;for(const k in D.ov)if(+k<NOW-7*DAY)delete D.ov[k];save()}
// Prépare la séance du jour, et range celle d'hier si elle n'a pas été terminée
function sync(){if(began()){if(D.cur.d===NOW)return;close();root()}
  const s=ses(act());if(!s){if(D.cur){D.cur=null;save()}return}
  const sig=NOW+JSON.stringify([s.id,s.it]);if(D.cur?.sig===sig)return;
  S.ex=S.rp=S.bl=null;D.cur={d:NOW,t:0,s:s.id,n:s.name,col:s.col,sig,x:s.it.map(o=>slot(o.c,o.c,o))};save()}

/* ---------- État de l'écran ---------- */
const SUB=['ch','nx','pe','pm','ex','st','mk','rp','pl','ed','bl','dp','wb'];
const S={tab:0,p:2,t:0,rn:'',err:'',err2:'',err3:'',err4:'',msg:'',wp:0,dl:null,sd:0,dr:[],rq:null,rst:null,lim:40,day:NOW,mo:moOf(NOW)};
const root=()=>{for(const q of SUB)S[q]=null;S.rn=S.err=S.err2=S.err3=S.err4=S.msg='';S.wp=S.sd=0;S.dl=S.rst=null};root();
let POP=false,Y={},STILL=false,plot=null;
const light=()=>D.P.th==='clair'||D.P.th==='auto'&&LI.matches;
const skin=()=>{const b=document.body;b.classList.toggle('li',light());b.classList.toggle('no',!D.P.an);b.style.setProperty('--acc',ACC[D.P.col])};
const k=m=>`style="--k:${COL[m]}"`,col=s=>SC[s.col%5];
const inP=(a,p)=>a.filter(h=>NOW-h.d<=PER[p][1]*DAY);
const back=(a,t)=>`<button class="back" data-a="${a}" data-v="">‹ ${t}</button>`;
const alert_=t=>t?`<p role="alert" style="margin:10px 0"><b>${t}</b></p>`:'';

/* ---------- Choix d'exos ---------- */
const all=()=>[...D.own.filter(o=>!o.del),...BASE.values()];
const info=x=>x.m+(x.sub?' ('+x.sub+')':'')+(x.eq?', '+x.eq:'');
function match(q,m,e,skip){const w=nrm(q).split(/\s+/).filter(Boolean),whole=w.join(' ');
  return all().filter(x=>(!m||x.m===m)&&(!e||x.eq===e)&&!skip?.includes(x.id)).map(x=>{const n=nrm(x.n),h=n+' '+nrm(info(x)+' '+(x.kw||''));return{x,ok:w.every(t=>h.includes(t)),s:(D.fav[x.id]?1000:0)+(whole&&n===whole?500:0)+(whole&&n.startsWith(whole)?200:0)+(whole&&n.includes(whole)?100:0)+(H(x.id).length?50:0)+(x.id.startsWith('o')&&!BASE.has(x.id)?20:0)}}).filter(y=>y.ok).sort((a,b)=>b.s-a.s).map(y=>y.x)}
const more=(l,h)=>!l.length?'<p class="s">Aucun exo trouvé. Tu peux le créer juste en dessous.</p>':l.slice(0,S.lim).map(h).join('')+(l.length>S.lim?`<button class="sec w" style="margin:0 0 10px" data-a="lim">Voir plus (${l.length-S.lim} autres)</button>`:'');
const found=()=>more(match(S.mk.q,S.mk.m,S.mk.e),x=>{const o=S.mk.it.some(i=>i.c===x.id),v=!!D.fav[x.id];return `<div class="c r" style="padding:6px 6px 6px 16px;--k:${COL[x.m]}"><button class="r grow" style="justify-content:flex-start;text-align:left;min-height:60px;padding:0" data-a="add" data-v="${x.id}" aria-pressed="${o}"><span class="dot">${o?'<span class="pop">✓</span>':'+'}</span><span class="grow"><b>${E(x.n)}</b><br><span class="s">${info(x)}${BASE.has(x.id)?'':', créé par toi'}</span></span></button><button style="width:48px;text-align:center;font-size:24px;color:${v?'var(--at)':'var(--mut)'}" data-a="fav" data-v="${x.id}" aria-pressed="${v}" aria-label="Favori, ${E(x.n)}">${v?'★':'☆'}</button></div>`});
const found2=()=>{const c=D.cur.x[S.rp],l=match(S.rq.q,X(c.c0).m,S.rq.e,D.cur.x.map(x=>x.c));return more(l,x=>`<button class="c" ${k(x.m)} data-a="sub" data-v="${x.id}"><span class="r"><span class="dot" aria-hidden="true"></span><span class="grow"><b>${E(x.n)}${D.fav[x.id]?' ★':''}</b><br><span class="s">${x.id===c.c0?'Ton exo prévu':H(x.id).length?'Dernière fois '+WK(H(x.id).at(-1).k):info(x)}</span></span><span aria-hidden="true">›</span></span></button>`)};
const NEW='<button class="c" data-a="nx" data-v="1"><span class="r"><span class="dot" style="--k:var(--acc)">+</span><span class="grow"><b>Créer un exo</b><br><span class="s">Pour une machine de ta salle, par exemple</span></span><span aria-hidden="true">›</span></span></button>';
const search=q=>`<input class="tx" id="cherche" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" aria-label="Rechercher un exo" placeholder="Rechercher un exo" value="${E(q)}">`;
const eqs=v=>`<div class="chips sc" role="group" aria-label="Matériel">${EQS.map(e=>`<button data-a="eqf" data-m="${e}" aria-pressed="${v===e}">${e}</button>`).join('')}</div>`;
const chips=(g,l,v)=>`<div class="chips">${l.map(m=>`<button ${COL[m]?k(m):''} data-a="pick" data-f="${g}" data-m="${m}" aria-pressed="${v===m}">${m}</button>`).join('')}</div>`;
const newex=()=>{const N=S.nx;return `${back('nx','Retour')}<h1>Nouvel exo</h1><input class="tx" id="exo" autocomplete="off" aria-label="Nom de l’exo" placeholder="Nom de l’exo" maxlength="40" value="${E(N.name)}"><h2>Muscle</h2>${chips('m',Object.keys(COL),N.m)}<h2>Matériel (facultatif)</h2>${chips('eq',EQS,N.eq)}${alert_(N.err)}<button class="go w" data-a="sx">${S.rp!=null?'Créer et faire cet exo':S.mk?'Créer et ajouter à la séance':'Créer cet exo'}</button>`};

/* ---------- Séances ---------- */
const make=()=>{const M=S.mk,sm=(i,g,l,y)=>`<button class="st" data-a="set" data-v="${i}" data-f="${g}" data-y="${y}" aria-label="${l}, ${y<0?'moins':'plus'}">${y<0?'−':'+'}</button>`,line=(i,g,l,o,mt)=>`<div class="r" style="margin-top:${mt}px"><span class="s">${l}</span><span class="r">${sm(i,g,l,-1)}<b style="min-width:20px;text-align:center">${o[g]}</b>${sm(i,g,l,1)}</span></div>`;
return `${back('mk','Mes séances')}<h1>${M.id?'Modifier la séance':'Nouvelle séance'}</h1><input class="tx" id="nom" autocomplete="off" aria-label="Nom de la séance" placeholder="Nom de la séance" maxlength="40" value="${E(M.name)}">
${M.it.map((o,i)=>{const x=X(o.c),n=E(x.n);return `<div class="c" ${k(x.m)}><div class="r"><span class="dot">${i+1}</span><b class="grow">${n}</b>${i?`<button class="st" data-a="up" data-v="${i}" aria-label="Monter ${n}">↑</button>`:''}<button class="st" data-a="add" data-v="${o.c}" aria-label="Retirer ${n}">×</button></div>${line(i,'nb','Séries',o,10)}${line(i,'lo','Reps minimum',o,8)}${line(i,'hi','Reps maximum',o,8)}</div>`}).join('')}
${M.it.length?'<button class="go w" data-a="save">Enregistrer la séance</button>':''}${M.id?`<button class="back" style="display:block;margin:6px auto 0" data-a="rmv">${S.sd?'Confirmer la suppression':'Supprimer cette séance'}</button>${S.sd?'<p class="s" style="text-align:center">Tes séances déjà faites restent dans l’historique.</p>':''}`:''}
<h2>Ajouter des exos</h2>${search(M.q)}<div class="chips">${Object.keys(COL).map(m=>`<button ${k(m)} data-a="mus" data-m="${m}" aria-pressed="${M.m===m}">${m}</button>`).join('')}</div>${eqs(M.e)}<div id="res">${found()}</div>${NEW}`};
const when=s=>{const l=WD.filter((_,i)=>D.plan[i]===s);return l.length===1?'tous les '+l[0]+'s':l.map(x=>x.slice(0,3)+'.').join(', ')};
const PEN='<svg style="width:20px;height:20px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>';
function nom(s,w,c){const n=sN(s);return S.rn===w+s.id?`<span class="r grow" style="gap:8px;margin:4px 0"><input class="tx grow" style="margin:0;width:auto;background:var(--bg);color:var(--ink)" id="rnm" autocomplete="off" enterkeyhint="done" maxlength="40" aria-label="Nom de la séance" value="${n}"><button class="go" style="flex:none${w==='h'?';background:#1d1b25;color:#f3f0f8':''}" data-a="rk" data-v="${s.id}">OK</button></span>`:`<span class="r" style="gap:2px;justify-content:flex-start"><b class="${c||''}" style="${c?'':'font-size:20px'}">${n}</b><button style="flex:none;width:44px;display:grid;place-items:center" data-a="rn" data-w="${w+s.id}" aria-label="Renommer ${n}">${PEN}</button></span>`}
const IOS=/iPhone|iPod/.test(navigator.userAgent),APP=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
const age=()=>Math.round((NOW-(D.last??D.since))/DAY),old=()=>D.last==null?'aucune':age()<1?'aujourd’hui':'il y a '+age()+' jour'+(age()>1?'s':'');
const late=()=>D.P.bk&&D.hist.length&&age()>=D.P.bk;
function home(){const a=act(),s=ses(a),dn=on(NOW).at(-1),nd=Array.from({length:14},(_,i)=>NOW+(i+1)*DAY).find(d=>fut(d)!=null),nx=nd?sN(ses(fut(nd)))+' '+WD[wd(nd)]+' '+dt(nd):'',go=began();
const p0=ses(D.plan[wd(NOW)]),other=p0&&s&&!dn&&p0!==s,sd=other&&!go?Array.from({length:6},(_,i)=>NOW+(i+1)*DAY).find(d=>fut(d)===a):null,n=D.cur?D.cur.x.filter(ok).length:0;
const hero=s?`<div class="c t" style="--k:${col(s)};padding:20px"><span class="s">Aujourd’hui${other?', à la place de '+sN(p0):dn?', en plus':''}</span>${nom(s,'h','big')}<p class="s" style="margin:4px 0 12px">${sX(s)}</p><div class="r" style="justify-content:flex-start;flex-wrap:wrap"><button class="go" style="background:#1d1b25;color:#f3f0f8" data-a="tab" data-v="1">${go?'Reprendre, '+n+' exo'+(n>1?'s':'')+' sur '+D.cur.x.length:'Commencer'}</button><button style="font-weight:600;text-decoration:underline" data-a="ch" data-v="1">Changer de séance</button></div></div>${sd?`<div class="c"><b>${sN(s)} était prévue ${WD[wd(sd)]} ${dt(sd)}</b><p class="s">Tu peux y mettre ${sN(p0)} pour les échanger.</p><button class="sec" data-a="ech" data-v="${sd}">Échanger les deux</button></div>`:''}`:
dn?`<div class="c t" style="--k:${SC[dn.col]};padding:20px"><span class="s">Aujourd’hui</span><div class="big">${E(dn.n)}</div><p class="s" style="margin:4px 0 12px">Terminée, bravo.${nx?' Prochaine : '+nx+'.':''}</p><button style="font-weight:600;text-decoration:underline;padding:0" data-a="ch" data-v="1">Faire une autre séance</button></div>`:
D.ses.length?`<div class="c"><span class="s">Aujourd’hui</span><div class="big">Rien de prévu</div><p class="s">${nx?'Prochaine : '+nx:'Planifie tes séances dans Calendrier'}</p><button class="go" data-a="ch" data-v="1">Choisir une séance</button></div>`:
`<div class="c" style="padding:20px"><div class="big">Crée ta première séance</div><p class="s" style="margin:6px 0 14px">Donne-lui un nom, ajoute tes exos dans l’ordre, puis choisis ses jours dans Calendrier.</p><button class="go" data-a="mk" data-v="1">Créer une séance</button></div>`;
return `<h1>Mes séances</h1>${IOS&&!APP?'<div class="c warn"><b>Installe l’app avant de commencer</b><br><span class="s">Touche Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite Muscu avec son icône : ce que tu saisis ici, dans le navigateur, n’y serait pas repris.</span></div>':''}${late()?`<button class="c r" data-a="pm" data-v="1"><span><b>Pense à sauvegarder</b><br><span class="s">Dernière copie : ${old()}</span></span><span aria-hidden="true">›</span></button>`:''}${hero}${D.ses.length?`<h2>Toutes mes séances</h2>${D.ses.map(x=>`<div class="c"><div class="r">${nom(x,'l')}${S.rn==='l'+x.id?'':`<button class="back" style="flex:none" data-a="mod" data-v="${x.id}" aria-label="Modifier ${sN(x)}">Modifier</button>`}</div><span class="s">${sX(x)}</span><div class="r"><span class="s" style="color:var(--ink)">${when(x.id)||'pas planifiée'}</span><button class="back" style="flex:none" data-a="dup" data-v="${x.id}" aria-label="Dupliquer ${sN(x)}">Dupliquer</button></div></div>`).join('')}<button class="go w" data-a="mk" data-v="1">Créer une séance</button>`:''}`}
function choix(){const c=act(),p0=D.plan[wd(NOW)],dn=on(NOW).length;return `${back('ch','Retour')}<h1>Quelle séance aujourd’hui ?</h1><p class="s">${began()?'Les séries déjà validées de '+E(D.cur.n)+' seront gardées dans ton historique.':'Seul aujourd’hui change, ton planning habituel reste le même.'}</p>${D.ses.map(x=>{const l=D.hist.filter(h=>h.s===x.id).at(-1);return `<button class="c${x.id===c?' t':''}" style="--k:${col(x)}" data-a="pk" data-v="${x.id}"><span class="r"><b style="font-size:20px">${sN(x)}</b><span class="s">${x.id===p0&&!dn?'prévue aujourd’hui':l?'faite le '+dt(l.d):'jamais faite'}</span></span><span class="s">${sX(x)}</span></button>`}).join('')||'<p>Tu n’as pas encore de séance.</p><button class="go w" data-a="mk" data-v="1">Créer une séance</button>'}`}

/* ---------- En séance ---------- */
const rows=h=>`<div class="c"><table>${h.map(x=>`<tr><td>${dt(x.d)}</td><td><b>${WK(x.k)}</b></td><td>${x.r.join(', ')}</td></tr>`).join('')}</table></div>`;
const streak=h=>{let n=0;for(let j=h.length-1;j>=0&&h[j].k===h.at(-1).k;j--)n++;return n};
function live(){const c=D.cur;if(!c)return `<h1>En séance</h1><p>${on(NOW).length?'Séance du jour terminée.':D.ses.length?'Rien de prévu aujourd’hui.':'Crée d’abord une séance, elle apparaîtra ici le jour prévu.'}</p>${D.ses.length?`<button class="go w" data-a="ch" data-v="1">${on(NOW).length?'Faire une autre séance':'Choisir une séance'}</button>`:'<button class="go w" data-a="mk" data-v="1">Créer une séance</button>'}`;
const nx=c.x.findIndex(x=>!ok(x));
return `<h1>${E(ses(c.s)?.name??c.n)}</h1><p class="s">Machine occupée ? Touche n’importe quel exo, l’ordre de ta séance ne change pas.</p>${c.x.map((x,j)=>{const e=X(x.c),d=x.done.length;return `<button class="c${j===nx?' t':''}" ${k(e.m)} data-a="ex" data-v="${j}"><span class="r"><span class="dot"${j===nx?' style="background:#1d1b25;color:var(--k)"':''}>${ok(x)?'✓':j+1}</span><span class="grow"><b>${E(e.n)}</b><br><span class="s">${ok(x)?'Terminé':d?d+(d>1?' séries':' série')+' sur '+x.nb:x.nb+' × '+x.lo+'-'+x.hi+(x.k==null?'':', '+WK(x.k))}${x.c!==x.c0?'<br>remplace '+E(X(x.c0).n)+' aujourd’hui':''}</span></span><span aria-hidden="true">›</span></span></button>`}).join('')}${began()?`<button class="${nx<0?'go':'sec'} w" data-a="bl" data-v="1">${nx<0?'Voir le bilan':'Terminer la séance'}</button>`:''}`}
function exo(i){const x=D.cur.x[i],e=X(x.c),h=H(x.c),sk=streak(h),up=D.P.up&&sk>=D.P.sg&&h.at(-1).k>0,nx=D.cur.x.findIndex(y=>!ok(y)),d=x.done.length;
return `${back('ex',E(ses(D.cur.s)?.name??D.cur.n))}<h1>${E(e.n)}</h1><p class="s">Objectif ${x.nb} × ${x.lo}-${x.hi}</p>${h.length?rows(h.slice(-D.P.n).reverse()):'<div class="c s">Première fois sur cet exo : choisis ta charge, elle servira de repère ensuite.</div>'}
${up?`<div class="c t" ${k(e.m)}><b>Tu peux augmenter la charge</b><br><span class="s">${sk} fois de suite à ${W(h.at(-1).k)}. Saisis la charge que tu veux.</span></div>`:''}
<div class="c"><div class="r"><label for="kg"><b>Charge du jour</b></label><span><input id="kg" inputmode="decimal" autocomplete="off" placeholder="?" value="${x.k==null?'':inp(x.k*U())}"> ${D.P.u}</span></div><div id="ke">${alert_(S.err3)}</div></div>
<div class="c">${Array.from({length:x.nb},(_,j)=>`<div class="r" style="min-height:52px"><span>Série ${j+1}</span>${j<d?`<b>${x.done[j]} reps <span${j===d-1&&POP?' class="pop"':''}>✓</span></b>`:j===d?`<span class="r" style="gap:8px"><button class="st" data-a="rep" data-v="-1" aria-label="Une rep de moins">−</button><b class="big" style="min-width:34px;text-align:center">${x.r}</b><button class="st" data-a="rep" data-v="1" aria-label="Une rep de plus">+</button><button class="go" data-a="ok">Valider</button></span>`:'<span class="s">à faire</span>'}</div>`).join('')}</div>
${d?'<button class="back" data-a="undo">Annuler la dernière série</button>':''}${ok(x)?`<button class="go w" data-a="${nx<0?'bl':'ex'}" data-v="${nx<0?1:nx}">${nx<0?'Voir le bilan':'Exo suivant : '+E(X(D.cur.x[nx].c).n)}</button>`:''}${d||!h.length?'':'<p class="s">Les reps de la dernière fois sont déjà remplies : touche juste Valider si tu fais pareil.</p>'}${d?'':`<button class="back" data-a="rp" data-v="${i}">Machine prise ? Remplacer pour aujourd’hui</button>`}`}
function repl(i){const c=D.cur.x[i];return `${back('rp',E(X(c.c).n))}<h1>Remplacer pour aujourd’hui</h1><p class="s">Ta séance type garde ${E(X(c.c0).n)}. Tes séries comptent dans les stats de l’exo que tu fais vraiment.</p>${search(S.rq.q)}${eqs(S.rq.e)}<div id="res">${found2()}</div>${NEW}`}
const swap=c=>{const i=S.rp,x=D.cur.x[i];D.cur.x[i]=slot(x.c0,c,x);S.rp=null;S.err3='';save()};
function bilan(){const c=D.cur,T=c.x.map(x=>{const h=H(x.c),l=h.at(-1),v=(x.k||0)*sum(x.done);return{x,e:X(x.c),v,l,rec:h.length&&x.done.length&&x.k>Math.max(...h.map(y=>y.k))}}),v=sum(T.map(t=>t.v)),R=T.filter(t=>t.rec),p=D.hist.filter(h=>h.s===c.s).at(-1),pv=p&&sum(p.x.map(vol));
const diff=t=>!t.x.done.length?'<span class="s">pas fait</span>':!t.l?'<span class="s">première fois</span>':t.l.k||t.x.k?SW0(t.v-vol(t.l)):sg(sum(t.x.done)-sum(t.l.r))+' reps';
return `${back('bl',E(ses(c.s)?.name??c.n))}<h1>Bilan de la séance</h1><div class="c t" style="--k:${SC[c.col]}"><span class="s">Poids soulevé</span><div class="big" style="font-size:40px">${W0(v)}</div><span class="s">${p?SW0(v-pv)+' par rapport au '+dt(p.d):'Première fois que tu fais cette séance'}</span></div>
<div class="g"><div class="c"><span class="s">Séries</span><div class="big">${sum(T.map(t=>t.x.done.length))} sur ${sum(T.map(t=>t.x.nb))}</div></div><div class="c"><span class="s">Records</span><div class="big">${R.length}</div></div></div>
${R.map(t=>`<div class="c warn"><b>Nouveau record</b><br><span class="s">${E(t.e.n)}, ${W(t.x.k)}</span></div>`).join('')}
<div class="c">${T.map(t=>`<div style="padding:7px 0"><div class="r"><b>${E(t.e.n)}</b><span style="flex:none">${diff(t)}</span></div>${t.x.done.length?`<div class="r s"><span>${WK(t.x.k)}</span><span>${t.x.done.join(', ')} reps</span></div>`:''}</div>`).join('')}<p class="s" style="margin:8px 0 0">À droite : écart de poids soulevé avec la dernière fois.</p></div>
<button class="go w" data-a="end">Terminer</button>`}

/* ---------- Stats ---------- */
const per=()=>`<div class="seg" role="group" aria-label="Période">${PER.map((x,i)=>`<button data-a="p" data-v="${i}" aria-pressed="${i===S.p}">${x[0]}</button>`).join('')}</div>`;
const chart=(pts,c,w)=>{plot={pts,c,w};return '<svg id="plot" role="img" aria-label="Courbe d’évolution sur la période"></svg>'};
function draw(s=A.querySelector('#plot')){if(!s||!plot)return;const w=s.clientWidth,pts=plot.pts,c=light()?`color-mix(in srgb,${plot.c} 65%,#4a3550)`:plot.c,v=pts.map(p=>p.v),a=Math.min(...v),b=Math.max(...v),d0=pts[0].d,dd=pts.at(-1).d-d0,X=i=>12+(w-24)*(dd?(pts[i].d-d0)/dd:i/(pts.length-1)),Y=y=>b===a?75:112-(y-a)/(b-a)*78,P=pts.map((p,i)=>X(i)+','+Y(p.v)).join(' ');
s.innerHTML=`<polygon points="12,125 ${P} ${w-12},125" style="fill:${c}" opacity=".16"/><polyline pathLength="1" points="${P}" fill="none" style="stroke:${c}" stroke-width="3" stroke-linejoin="round"/>${pts.length<14?pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" style="fill:${c}"/>`).join(''):''}
<text x="12" y="145">${dt(d0)} : ${plot.w(v[0])}</text><text x="${w-12}" y="145" text-anchor="end" style="fill:var(--ink);font-weight:800">${dt(pts.at(-1).d)} : ${plot.w(v.at(-1))}</text>`}
const wk=()=>D.hist.filter(h=>h.d>=NOW-wd(NOW)*DAY&&h.d<=NOW).length;
function gen(){const hs=inP(D.hist,S.p),a=hs.flatMap(h=>h.x.filter(x=>x.r.length).map(x=>({k:x.k,r:x.r,m:X(x.c).m}))),ms=Object.keys(COL).map(m=>[m,sum(a.filter(h=>h.m===m).map(h=>h.r.length))]).sort((x,y)=>y[1]-x[1]),mx=ms[0][1]||1,bw=inP(D.bw,S.p),L=D.bw.at(-1),v=sum(a.map(vol)),used=[...new Set(D.hist.flatMap(h=>h.x.filter(x=>x.r.length).map(x=>x.c)))].sort((x,y)=>H(y).at(-1).d-H(x).at(-1).d);
return `<h1>Stats</h1><div class="c"><div class="r"><span class="s">Objectif de la semaine</span><b>${wk()} sur ${D.P.goal}</b></div><div class="bar" style="--k:var(--acc);margin-bottom:0"><i style="width:${Math.min(100,wk()/D.P.goal*100)}%"></i></div></div>${per()}<div class="g"><div class="c"><span class="s">Séances</span><div class="big">${hs.length}</div></div><div class="c"><span class="s">Poids soulevé</span><div class="big">${D.P.u==='lb'?f(Math.round(v*U()/1000))+'\u00a0k\u00a0lb':v<1000?W0(v):f(Math.round(v/100)/10)+' t'}</div></div></div>
<div class="c"><div class="r"><span class="s">Poids de corps</span>${bw.length>1?`<b>${SW(bw.at(-1).v-bw[0].v)}</b>`:L?`<b>${dt(L.d)}</b>`:''}</div>${bw.length>1?chart(bw,COL.Bras,W):L?`<div class="big">${W(L.v)}</div>`:'<p class="s" style="margin:4px 0 10px">Note ton poids quand tu veux, la courbe se dessine dès la deuxième pesée.</p>'}<div class="r" style="margin-top:10px"><span><input id="bw" inputmode="decimal" autocomplete="off" aria-label="Ton poids aujourd’hui" placeholder="?"> ${D.P.u}</span><button class="go" data-a="sw">Enregistrer</button></div>${alert_(S.err4)}${L?'<button class="back" data-a="wb" data-v="1">Voir mes pesées</button>':''}</div>
<div class="c"><p class="s">Séries par muscle</p>${ms.map(([m,n])=>`<div class="r"><span>${m}</span><b>${n}</b></div><div class="bar" ${k(m)}><i style="width:${n/mx*100}%"></i></div>`).join('')}</div>
<h2>Stats par exo</h2>${used.map(c=>`<button class="c" ${k(X(c).m)} data-a="st" data-v="${c}"><span class="r"><span class="dot" aria-hidden="true"></span><span class="grow"><b>${E(X(c).n)}</b><br><span class="s">${X(c).m}, ${WK(H(c).at(-1).k)}</span></span><span aria-hidden="true">›</span></span></button>`).join('')||'<p class="s">Tes exos apparaîtront ici après ta première séance terminée.</p>'}`}
const weigh=()=>`${back('wb','Stats')}<h1>Mes pesées</h1>${D.bw.length?`<div class="c">${[...D.bw].reverse().map(b=>`<div class="r"><span>${dt(b.d)}</span><span class="r"><b>${W(b.v)}</b><button class="st" data-a="dw" data-v="${b.d}" aria-label="Supprimer la pesée du ${dt(b.d)}">×</button></span></div>`).join('<div style="height:8px"></div>')}</div>`:'<p class="s">Aucune pesée.</p>'}`;
function stat(c){const e=X(c),a=H(c),h=inP(a,S.p),L=a.at(-1),B=a.at(-2),z=a.every(x=>!x.k),val=x=>z?sum(x.r):[x.k,one(x),vol(x)][S.t],w=z?x=>f(x)+' reps':S.t?W0:W,dif=x=>z?sg(x)+' reps':SW(x),best=z?Math.max(...a.map(val)):Math.max(...a.map(x=>x.k)),ob=D.ob[c],last=z?sum(L.r):L.k;
return `${back('st','Toutes les stats')}<h1>${E(e.n)}</h1>${per()}${z?'':`<div class="seg" role="group" aria-label="Mesure">${MET.map((x,j)=>`<button data-a="t" data-v="${j}" aria-pressed="${j===S.t}">${x}</button>`).join('')}</div>`}
<div class="c">${h.length>1?`<span class="s">${z?'Total de reps par séance':['Charge utilisée','Max estimé sur 1 rep','Volume : charge × reps'][S.t]}</span>`+chart(h.map(x=>({d:x.d,v:val(x)})),COL[e.m],w):`<span class="s">${h.length?'Fait une seule fois sur cette période':'Pas fait sur cette période'}. Le ${dt(L.d)}${B?' comparé au '+dt(B.d):''}</span><div class="big">${w(val(L))}</div>${B?`<b>${dif(val(L)-val(B))}</b>`:''}`}</div>
<div class="g"><div class="c t" ${k(e.m)}><span class="s">Record</span><div class="big">${z?f(best)+' reps':W(best)}</div><span class="s">depuis le début</span></div><div class="c"><span class="s">Progression</span><div class="big">${h.length>1?z?dif(val(h.at(-1))-val(h[0])):SW(h.at(-1).k-h[0].k):'–'}</div><span class="s">${z?'reps':'charge'}, sur la période</span></div></div>
${z?'':`<div class="c"><div class="r"><b>Mon objectif</b>${ob?`<span class="s">${last>=ob?'Atteint':'encore '+W(ob-last)}</span>`:''}</div>${ob?`<div class="bar" ${k(e.m)}><i style="width:${Math.min(100,last/ob*100)}%"></i></div>`:'<p class="s">Fixe une charge à atteindre sur cet exo.</p>'}<div class="r"><span><input id="ob" inputmode="decimal" autocomplete="off" aria-label="Charge visée" value="${ob?inp(ob*U()):''}"> ${D.P.u}</span><button class="go" data-a="so">Enregistrer</button></div>${alert_(S.err2)}</div>`}
${h.length?'<h2>Historique</h2>'+rows([...h].reverse()):''}`}

/* ---------- Calendrier ---------- */
function cal(){const m=S.mo%12,y=Math.floor(S.mo/12),n=new Date(Date.UTC(y,m+1,0)).getUTCDate(),ds=Array.from({length:n},(_,i)=>Date.UTC(y,m,i+1)),c=sum(ds.map(d=>on(d).length)),pc=ds.filter(d=>fut(d)!=null).length,x=on(S.day),q=ses(fut(S.day)),lo=Math.min(moOf(NOW),moOf(D.hist[0]?.d??NOW)),hi=moOf(NOW)+12;
return `<h1>Calendrier</h1><button class="go w" data-a="pl" data-v="1" style="margin:0 0 14px">Planifier mes séances</button><div class="r" style="margin-bottom:12px"><button class="st" data-a="mo" data-v="${S.mo-1}" aria-label="Mois précédent"${S.mo<=lo?' disabled style="opacity:.3"':''}>‹</button><b style="font-size:20px">${MO[m]} ${y}</b><button class="st" data-a="mo" data-v="${S.mo+1}" aria-label="Mois suivant"${S.mo>=hi?' disabled style="opacity:.3"':''}>›</button></div>
<div class="c cal" style="display:grid">${['L','M','M','J','V','S','D'].map(d=>`<span class="h">${d}</span>`).join('')}${'<span></span>'.repeat(wd(ds[0]))}${ds.map((d,i)=>{const z=on(d)[0],u=ses(fut(d));return z||u?`<button${z?'':' class="pl"'} style="--k:${z?SC[z.col]:col(u)}" data-a="day" data-v="${d}" aria-pressed="${d===S.day}" aria-label="${i+1} ${MO[m]}, ${z?E(z.n)+' faite':sN(u)+' prévue'}">${i+1}</button>`:`<span${d===NOW?' class="now"':''}>${i+1}</span>`}).join('')}</div>
<p class="s">${[c?c+(c>1?' séances faites':' séance faite'):'',pc?pc+(pc>1?' prévues':' prévue')+' (en pointillés)':''].filter(Boolean).join(', ')||'Rien de prévu ce mois-ci'}.</p>
${!ds.includes(S.day)?'':x.length?x.map(h=>`<h2>${E(h.n)}, le ${dt(h.d)}</h2><div class="c">${h.x.map(e=>`<div style="padding:7px 0"><b>${E(X(e.c).n)}</b><div class="r s"><span>${e.r.length?WK(e.k):'pas fait'}</span><span>${e.r.length?e.r.join(', ')+' reps':''}</span></div></div>`).join('')}</div><button class="go w" data-a="ed" data-v="${h.id}">Corriger cette séance</button>`).join(''):q?`<h2>${sN(q)}, prévue ${WD[wd(S.day)]} ${dt(S.day)}</h2><div class="c">${q.it.map(e=>`<div class="r" style="padding:7px 0"><b>${E(X(e.c).n)}</b><span class="s" style="flex:none">${e.nb} × ${e.lo}-${e.hi}</span></div>`).join('')}</div>${S.day===NOW&&began()?'':`<button class="go w" data-a="dp" data-v="${S.day}">Déplacer cette séance</button>`}`:''}`}
function plan(){return `${back('pl','Calendrier')}<h1>Planifier mes séances</h1>${D.ses.length?`<p class="s">Choisis les jours de chaque séance, elle revient toutes les semaines. Un jour déjà pris change de séance.</p>${D.ses.map(x=>`<div class="c" style="--k:${col(x)}"><div class="r"><b>${sN(x)}</b><span class="s">${when(x.id)||'pas planifiée'}</span></div><div class="day">${WD.map((d,i)=>`<button data-a="wd" data-v="${i}" data-s="${x.id}" aria-pressed="${D.plan[i]===x.id}" aria-label="${sN(x)} le ${d}">${d[0].toUpperCase()}</button>`).join('')}</div></div>`).join('')}`:'<p class="s">Crée d’abord une séance dans l’onglet Séances, tu pourras ensuite choisir ses jours ici.</p>'}`}
function edit(){const h=D.hist.find(x=>x.id===S.ed);return `${back('ed','Annuler')}<h1>Corriger la séance du ${dt(h.d)}</h1><p class="s">Laisse une case de reps vide si tu n’as pas fait la série.</p>${S.dr.map((o,n)=>{const e=E(X(o.c).n);return `<div class="c"><div class="r"><b>${e}</b><span style="flex:none"><input class="sm" style="width:76px" id="fk-${n}" inputmode="decimal" autocomplete="off" aria-label="Charge ${e}" value="${E(o.k)}"> ${D.P.u}</span></div><div class="r" style="margin-top:10px;justify-content:flex-start;flex-wrap:wrap"><span class="s">Reps</span>${o.r.map((r,j)=>`<input class="sm" id="fr-${n}-${j}" inputmode="numeric" autocomplete="off" aria-label="Reps série ${j+1}, ${e}" value="${E(r)}">`).join('')}</div></div>`}).join('')}${alert_(S.err)}<button class="go w" data-a="sv">Enregistrer la correction</button><button class="back" style="display:block;margin:6px auto 0" data-a="rmh">${S.sd?'Confirmer la suppression':'Supprimer cette séance'}</button>`}
function move(){const d0=S.dp,mon=d0-wd(d0)*DAY,s=ses(fut(d0));return `${back('dp','Calendrier')}<h1>Déplacer ${s?sN(s):'la séance'}</h1><p class="s">Juste pour cette semaine, ton planning habituel ne change pas.</p>${Array.from({length:7},(_,i)=>mon+i*DAY).filter(d=>d>=NOW&&d!==d0).map(d=>{const t=ses(fut(d)),no=t||on(d).length;return `<button class="c r${no?' off':''}" data-a="mvt" data-v="${d}"${no?' disabled':''}><b>${WD[wd(d)][0].toUpperCase()+WD[wd(d)].slice(1)} ${dt(d)}</b><span class="s">${no?'déjà pris'+(t?', '+sN(t):''):'libre'}</span></button>`}).join('')||'<p>Il ne reste aucun autre jour cette semaine.</p>'}`}

/* ---------- Paramètres ---------- */
const seg=(q,l)=>`<div class="seg">${l.map(([v,n])=>`<button data-a="P" data-k="${q}" data-j='${JSON.stringify(v)}' aria-pressed="${D.P[q]===v}">${n}</button>`).join('')}</div>`;
const sw=(q,n,s)=>`<div class="c r"><span><b>${n}</b><br><span class="s">${s}</span></span><button class="sw" data-a="P" data-k="${q}" data-j="${D.P[q]?0:1}" aria-pressed="${!!D.P[q]}" aria-label="${n}"></button></div>`;
const stp=(q,n)=>`<div class="r"><span class="s">${n}</span><span class="r"><button class="st" data-a="Q" data-k="${q}" data-v="-1" aria-label="Moins, ${n}">−</button><b>${D.P[q]}</b><button class="st" data-a="Q" data-k="${q}" data-v="1" aria-label="Plus, ${n}">+</button></span></div>`;
const box=(n,x)=>`<div class="c"><b>${n}</b>${x}</div>`;
const sets=()=>`${back('pm','Retour')}<h1>Paramètres</h1><div class="set"><h2>Apparence</h2>${box('Thème',seg('th',[['sombre','Sombre'],['clair','Clair'],['auto','Automatique']]))}${box('Couleur principale',`<div class="co">${['Lilas','Bleu','Vert','Pêche','Rose'].map((n,i)=>`<button style="--k:${ACC[i]}" data-a="P" data-k="col" data-j="${i}" aria-pressed="${D.P.col===i}" aria-label="${n}"></button>`).join('')}</div>`)}${sw('an','Animations','Glissements et effets au toucher')}
<h2>Entraînement</h2>${sw('up','Suggérer d’augmenter',`Au bout de ${D.P.sg} fois de suite à la même charge`)}${D.P.up?box('Suggérer au bout de',seg('sg',[[3,'3 fois'],[5,'5 fois']])):''}${box('Objectif d’un nouvel exo',`<div style="height:10px"></div>${stp('nb','Séries')}${stp('lo','Reps minimum')}${stp('hi','Reps maximum')}`)}${box('Dernières fois affichées',seg('n',[[3,'3'],[5,'5'],[10,'10']]))}${box('Unité',seg('u',[['kg','kg'],['lb','lb']]))}
<h2>Stats</h2>${box('Période à l’ouverture',seg('per',PER.map((x,i)=>[i,x[0]])))}<div class="c">${stp('goal','Objectif de séances par semaine')}</div>
<h2>Données</h2><div class="c"><b>Sauvegarde</b><p class="s">Dernière copie : ${old()}. À ranger dans Fichiers, iCloud Drive, dossier « Muscu ».</p><button class="go" style="width:100%" data-a="bk">Sauvegarder maintenant</button><button class="sec w" data-a="rs">Restaurer une copie</button>${S.rst?`<p style="margin:12px 0 0"><b>Copie du ${dt(S.rst.d)}</b><br>${S.rst.o.ses.length} séance${S.rst.o.ses.length>1?'s':''} créée${S.rst.o.ses.length>1?'s':''}, ${S.rst.o.hist.length} séance${S.rst.o.hist.length>1?'s':''} faite${S.rst.o.hist.length>1?'s':''}. Elle remplacera tout ce qui est dans l’app.</p><button class="go w" data-a="rok">Remplacer par cette copie</button><button class="back" data-a="rno">Annuler</button>`:''}${S.msg?`<p role="status" style="margin:12px 0 0">${S.msg}</p>`:''}</div>${box('Me rappeler de sauvegarder',seg('bk',[[7,'Chaque semaine'],[30,'Chaque mois'],[0,'Jamais']]))}
<button class="c r" data-a="pe" data-v="1"><span><b>Mes exos créés</b><br><span class="s">${D.own.filter(o=>!o.del).length||'Aucun'} pour l’instant</span></span><span aria-hidden="true">›</span></button>
<div class="c"><b>Tout effacer</b><p class="s">${['Séances, historique, exos créés et réglages.','Tu vas perdre tout ton historique. Continuer ?','Dernière confirmation : c’est définitif.'][S.wp]}</p><button class="sec" style="width:100%" data-a="wp" data-v="${S.wp+1}">${['Tout effacer','Oui, continuer','Effacer définitivement'][S.wp]}</button>${S.wp?'<button class="back" data-a="wp" data-v="0">Annuler</button>':''}</div></div><p class="s">Version ${VERSION}</p>`;
const own=()=>`${back('pe','Paramètres')}<h1>Mes exos créés</h1>${D.own.map((o,i)=>o.del?'':`<div class="c" ${k(o.m)}><div class="r"><span class="dot" aria-hidden="true"></span><input class="tx grow" style="margin:0;width:auto;background:var(--bg)" id="mx-${i}" autocomplete="off" maxlength="40" aria-label="Nom de l’exo" value="${E(o.n)}"></div><div class="r"><span class="s">${info(o)}</span><button class="back" data-a="dl" data-v="${i}">${S.dl===i?'Confirmer la suppression':'Supprimer'}</button></div></div>`).join('')||'<p class="s">Tu n’as pas encore créé d’exo.</p>'}<p class="s">Supprimer un exo le retire du choix. Tes anciennes séances le gardent.</p>${NEW}`;
const WHERE='<b>Où l’enregistrer</b><br>1. Touche « Enregistrer dans Fichiers ».<br>2. Choisis « iCloud Drive », puis le dossier « Muscu » (la première fois, crée-le avec l’icône de dossier en haut).<br>3. Touche « Enregistrer ».';
const FIND='<b>Où retrouver ta copie</b><br>Fichiers, iCloud Drive, dossier « Muscu ». Prends le fichier avec la date la plus récente.';
async function backup(){const day=new Date(NOW).toISOString().slice(0,10),name=`muscu-${day}.json`,txt=JSON.stringify({app:'muscu',d:NOW,data:{...D,last:NOW}}),file=new File([txt],name,{type:'application/json'});
  const end=(okk,m)=>{if(okk){D.last=NOW;save()}S.msg=m;if(S.pm)show()};
  if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return end(1,`<b>Copie faite</b><br>Fichier « ${name} ». Pour la retrouver : Fichiers, iCloud Drive, dossier « Muscu ».`)}catch(e){if(e.name==='AbortError')return end(0,'<b>Copie non enregistrée</b><br>Tu as fermé le menu avant la fin. Touche « Sauvegarder maintenant » pour recommencer.')}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
  end(1,`<b>Copie téléchargée</b><br>Fichier « ${name} », dans tes téléchargements. Range-le dans iCloud Drive, dossier « Muscu ».`)}
$('file').addEventListener('change',async ev=>{const x=ev.target.files[0];ev.target.value='';if(!x)return;
  try{const o=JSON.parse(await x.text());if(o?.app!=='muscu')throw 0;S.rst={d:Number.isFinite(o.d)?o.d:NOW,o:clean(o.data)};S.msg=''}catch{S.rst=null;S.msg='<b>Ce fichier n’est pas une copie de Muscu</b><br>Choisis un fichier dont le nom commence par « muscu- ». Rien n’a été modifié.'}
  if(S.pm)show()});

/* ---------- Affichage ---------- */
const GEAR='<button class="gear" data-a="pm" data-v="1" aria-label="Paramètres"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg></button>';
function VW(){if(S.nx)return newex();if(S.mk)return make();if(S.ch)return choix();if(S.pe)return own();if(S.pm)return sets();
  if(S.tab===0)return GEAR+home();
  if(S.tab===1)return D.cur&&S.bl?bilan():D.cur&&S.rp!=null?repl(S.rp):D.cur&&S.ex!=null?exo(S.ex):GEAR+live();
  if(S.tab===2)return S.wb?weigh():S.st!=null&&H(S.st).length?stat(S.st):GEAR+gen();
  return S.pl?plan():S.ed!=null?edit():S.dp!=null?move():GEAR+cal()}
function show(top,dir,y=0){tick();sync();skin();plot=null;
  A.innerHTML=(FULL?'<div class="c warn" role="alert"><b>Enregistrement impossible</b><br><span class="s">Le navigateur refuse d’écrire sur l’appareil. Quitte la navigation privée ou libère de la place, sinon tes données seront perdues.</span></div>':'')+VW();
  $('nav').innerHTML=['Séances','En séance','Stats','Calendrier'].map((x,i)=>`<button data-a="tab" data-v="${i}" aria-pressed="${i===S.tab}">${x}</button>`).join('');
  draw();A.classList.remove('fwd','bck');if(dir&&!STILL){void A.offsetWidth;A.classList.add(dir)}if(top)scrollTo(0,y);POP=false}
const val=v=>v===''||v==null?null:/^-?\d+$/.test(v)?+v:v;
const flt=()=>S.rp!=null?S.rq:S.mk;
const DEF=()=>({nb:D.P.nb,lo:D.P.lo,hi:D.P.hi});
const blank=o=>({id:null,name:'',it:[],q:'',m:null,e:null,...o});
const NAV=new Set([...SUB,'tab','save','sub','mod','dup','mvt','end','pk','rmv']);
const ACT={
  tab(v){const deep=SUB.some(q=>S[q]!=null);const d=v>S.tab?'fwd':v<S.tab||deep?'bck':'';S.tab=v;root();if(v===2)S.p=D.P.per;return d},
  rep(v){const x=D.cur.x[S.ex];x.r=Math.min(999,Math.max(1,x.r+v));save()},
  ok(){const x=D.cur.x[S.ex];if(x.k==null){S.err3='Entre d’abord ta charge (0 si tu n’ajoutes pas de poids).';return}S.err3='';x.done.push(x.r);D.cur.t=Date.now();x.r=pre(x);POP=true;save()},
  undo(){const x=D.cur.x[S.ex];x.r=x.done.pop();save()},
  lim(){S.lim+=60},
  mus(v,b){S.mk.m=S.mk.m===b.dataset.m?null:b.dataset.m;S.lim=40},
  eqf(v,b){const F=flt();F.e=F.e===b.dataset.m?null:b.dataset.m;S.lim=40},
  add(v){const M=S.mk,i=M.it.findIndex(o=>o.c===v);i<0?M.it.push({c:v,...DEF()}):M.it.splice(i,1)},
  up(v){S.mk.it.splice(v-1,0,S.mk.it.splice(v,1)[0])},
  set(v,b){const o=S.mk.it[v],g=b.dataset.f;o[g]=Math.min(g==='nb'?20:999,Math.max(1,o[g]+ +b.dataset.y));if(g==='lo'&&o.hi<o.lo)o.hi=o.lo;if(g==='hi'&&o.lo>o.hi)o.lo=o.hi},
  save(){const M=S.mk,o=ses(M.id);if(o){o.name=M.name.trim()||o.name;o.it=M.it}else{let n=D.ses.length+1;while(D.ses.some(s=>s.name==='Séance '+n))n++;D.ses.push({id:uid('s'),name:M.name.trim()||'Séance '+n,col:(D.ses.at(-1)?.col??-1)+1,it:M.it});D.ses.at(-1).col%=5}S.mk=null;save();return'bck'},
  mod(v){const s=ses(v);Y.mk=scrollY;S.sd=0;S.lim=40;S.mk=blank({id:v,name:s.name,it:s.it.map(o=>({...o}))});return'fwd'},
  dup(v){const s=ses(v);Y.mk=scrollY;S.lim=40;S.mk=blank({name:s.name.slice(0,30)+' (copie)',it:s.it.map(o=>({...o}))});return'fwd'},
  rmv(){if(!S.sd){S.sd=1;return null}const i=S.mk.id;D.ses=D.ses.filter(s=>s.id!==i);for(const q of[D.plan,D.ov])for(const j in q)if(q[j]===i)delete q[j];if(D.again?.s===i)D.again=null;S.sd=0;S.mk=null;save();return'bck'},
  sub(v){swap(v);return'bck'},
  mvt(v){const s=fut(S.dp);D.ov[v]=s;D.ov[S.dp]=-1;S.day=v;S.mo=moOf(v);S.dp=null;save();return'bck'},
  end(){close();root();S.tab=0;S.day=NOW;S.mo=moOf(NOW);return'bck'},
  pk(v){if(began()){if(v===D.cur.s){S.ch=null;return'bck'}close();D.again={d:NOW,s:v}}else if(on(NOW).length)D.again={d:NOW,s:v};else if(v===D.plan[wd(NOW)])delete D.ov[NOW];else D.ov[NOW]=v;S.ch=null;save();return'bck'},
  ech(v){D.ov[v]=D.plan[wd(NOW)];save()},
  rn(v,b){S.rn=b.dataset.w},
  rk(v){const x=$('rnm').value.trim(),s=ses(v);if(x)s.name=x;S.rn='';save()},
  fav(v){if(D.fav[v])delete D.fav[v];else D.fav[v]=1;save()},
  so(){const t=$('ob').value.trim(),x=parse(t);S.err2='';if(!t)delete D.ob[S.st];else if(x>0)D.ob[S.st]=toKg(x);else S.err2='Entre une charge valide.';save()},
  sw(){const x=parse($('bw').value);S.err4='';if(!(x>0)){S.err4='Entre un poids valide.';return}D.bw=D.bw.filter(b=>b.d!==NOW);D.bw.push({d:NOW,v:toKg(x)});D.bw.sort((a,b)=>a.d-b.d);save()},
  dw(v){D.bw=D.bw.filter(b=>b.d!==v);save()},
  wd(v,b){const s=b.dataset.s;if(D.plan[v]===s)delete D.plan[v];else D.plan[v]=s;save()},
  sv(){const o=S.dr.map(q=>({k:parse(q.k),r:q.r.filter(r=>r.trim()).map(parse)})),bad=o.some(q=>q.r.length&&(isNaN(q.k)||q.r.some(r=>!Number.isInteger(r)||r<1||r>9999)));S.err=bad?'Vérifie tes chiffres : il en manque un ou il n’est pas valide.':o.some(q=>q.r.length)?'':'Il faut au moins une série. Sinon, supprime la séance.';if(S.err)return;
    const h=D.hist.find(x=>x.id===S.ed);o.forEach((q,i)=>{const x=h.x[i];if(!isNaN(q.k)&&S.dr[i].k!==S.dr[i].k0)x.k=toKg(q.k);x.r=q.r});if(!began())D.cur=null;S.ed=null;save();S.top=1;return'bck'},
  rmh(){if(!S.sd){S.sd=1;return}D.hist=D.hist.filter(h=>h.id!==S.ed);if(!began())D.cur=null;S.ed=null;S.sd=0;save();S.top=1;return'bck'},
  P(v,b){const q=b.dataset.k;D.P[q]=JSON.parse(b.dataset.j);if(q==='per')S.p=D.P.per;save()},
  Q(v,b){const q=b.dataset.k,P=D.P;P[q]=Math.max(1,Math.min(q==='goal'?7:q==='nb'?10:50,P[q]+v));if(q==='lo'&&P.hi<P.lo)P.hi=P.lo;if(q==='hi'&&P.lo>P.hi)P.lo=P.hi;save()},
  bk(){S.rst=null;S.msg=WHERE;backup()},
  rs(){S.rst=null;S.msg=FIND;$('file').click()},
  rok(){D=S.rst.o;save();S.rst=null;S.msg='<b>Copie restaurée</b><br>Tes séances, ton historique et tes réglages sont revenus.'},
  rno(){S.rst=null},
  wp(v){if(v<3){S.wp=v;return}D=fresh();save();root();S.tab=0;S.day=NOW;S.mo=moOf(NOW);S.top=1;return'bck'},
  dl(v){if(S.dl!==v){S.dl=v;return}D.own[v].del=1;S.dl=null;save()},
  pick(v,b){const g=b.dataset.f;S.nx[g]=S.nx[g]===b.dataset.m?null:b.dataset.m},
  sx(){const N=S.nx,n=N.name.trim();N.err=!n?'Donne un nom à ton exo.':!N.m?'Choisis un muscle.':all().some(x=>nrm(x.n)===nrm(n))?'Il y a déjà un exo avec ce nom.':'';if(N.err)return;
    const c=uid('o');D.own.push({id:c,n,m:N.m,eq:N.eq||'',del:0});S.nx=null;save();if(S.rp!=null)swap(c);else if(S.mk){S.mk.it.push({c,...DEF()});S.mk.q='';S.mk.m=S.mk.e=null}S.top=1;return'bck'},
  p(v){S.p=v},t(v){S.t=v},mo(v){S.mo=v},day(v){S.day=v},
};
function open_(a,v){ // ouvre (v) ou referme (v nul) un sous-écran
  const M=S.mk;let y=0;if(v==null)y=Y[a]??0;else if(S[a]==null)Y[a]=scrollY;
  S.sd=0;S.dl=S.rst=null;S.msg=S.err2=S.err3=S.err4='';S.wp=0;
  if(a==='nx'&&v)v={name:M?M.q:S.rp!=null?S.rq.q:'',m:S.rp!=null?X(D.cur.x[S.rp].c0).m:M?M.m:null,eq:null,err:''};
  else if(a==='mk'&&v){v=blank();S.lim=40}
  else if(a==='rp'&&v!=null){S.rq={q:'',e:null};S.lim=40}
  else if(a==='ed'&&v!=null){S.err='';S.dr=D.hist.find(h=>h.id===v).x.map(x=>{const q=inp(x.k*U());return{c:x.c,k:q,k0:q,r:Array.from({length:Math.max(x.nb,x.r.length)},(_,i)=>String(x.r[i]??''))}})}
  S[a]=v;return y}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=val(b.dataset.v),res=(a==='add'||a==='fav')&&b.closest('#res'),h0=res&&$('res').offsetTop,y0=scrollY;let y=0,dir='',nav=NAV.has(a);S.top=0;
  if(ACT[a]){dir=ACT[a](v,b)??(nav=false,'')}else{y=open_(a,v);dir=v==null?'bck':'fwd'}
  if(a==='save'||a==='rmv'&&nav)y=Y.mk??0;else if(a==='sub'||a==='mvt')y=0;else if(a==='sv'||a==='rmh')y=Y.ed??0;
  show(nav||S.top,dir,y);
  if(a==='rn'){const x=$('rnm');x.focus({preventScroll:true});x.select()}
  if(a==='ok'&&S.err3)$('kg').focus();
  if(res)scrollTo(0,y0+$('res').offsetTop-h0)});
document.addEventListener('keydown',ev=>{if(ev.key!=='Enter')return;if(ev.target.id==='rnm')A.querySelector('[data-a=rk]').click();else if(ev.target.tagName==='INPUT')ev.target.blur()});
document.addEventListener('input',ev=>{const i=ev.target.id,t=ev.target.value;
  if(i==='kg'){const n=parse(t),c=D.cur.x[S.ex];c.k=isNaN(n)?null:toKg(n);S.err3='';$('ke').innerHTML='';save()}
  else if(/^f[kr]-/.test(i)){const[q,n,j]=i.split('-');if(q==='fk')S.dr[n].k=t;else S.dr[n].r[j]=t}
  else if(i.startsWith('mx-')){const o=D.own[+i.slice(3)],n=t.trim();if(n&&!all().some(x=>x!==o&&nrm(x.n)===nrm(n))){o.n=n;save()}}
  else if(i==='exo')S.nx.name=t;else if(i==='nom')S.mk.name=t;
  else if(i==='cherche'){flt().q=t;S.lim=40;$('res').innerHTML=S.rp!=null?found2():found()}});

/* ---------- Retour en glissant depuis le bord gauche : la page suit le doigt, l'écran précédent reste immobile dessous ---------- */
let G=null;
addEventListener('touchstart',e=>{const c=e.touches[0],b=A.querySelector('.back[data-v=""]');G=!G&&b&&e.touches.length===1&&c.clientX<44?{b,tap:c.clientX<24&&!e.target.closest('input')?e.target:null,x:c.clientX,y:c.clientY,t:e.timeStamp,d:0}:G?.end?G:null;if(G?.tap&&!G.end&&e.cancelable)e.preventDefault()},{passive:false});
addEventListener('touchmove',e=>{if(!G||G.end)return;const c=e.touches[0],d=c.clientX-G.x;
  if(!G.u){if(Math.abs(c.clientY-G.y)>12&&Math.abs(c.clientY-G.y)>d){G=null;return}if(d<6){if(d>0&&e.cancelable)e.preventDefault();return}
    const a=G.b.dataset.a,prev=S[a],pl=plot,u=document.createElement('div');u.id='under';S[a]=null;u.innerHTML='<main>'+VW()+'</main>';S[a]=prev;u.firstChild.style.top=-(Y[a]??0)+'px';$('wrap').before(u);const s=u.querySelector('#plot');if(s)draw(s);plot=pl;G.u=u;A.classList.remove('fwd','bck');A.classList.add('drag')}
  if(e.cancelable)e.preventDefault();G.d=Math.max(0,d);A.style.transform=`translateX(${G.d}px)`},{passive:false});
const drop=e=>{if(!G||G.end)return;if(!G.u){const q=G.tap;G=null;if(q&&e.type==='touchend')q.closest('button')?.click();return}
  const g=G,go=e.type==='touchend'&&(g.d>innerWidth*.35||g.d/(e.timeStamp-g.t)>.5&&g.d>40);g.end=true;A.style.transition='transform .22s ease-out';A.style.transform=go?`translateX(${innerWidth}px)`:'none';
  setTimeout(()=>{A.style.transition=A.style.transform='';A.classList.remove('drag');if(go){STILL=true;g.b.click();STILL=false}g.u.remove();G=null},230)};
addEventListener('touchend',drop);addEventListener('touchcancel',drop);

/* ---------- Démarrage ---------- */
D=load();tick();S.day=NOW;S.mo=moOf(NOW);S.p=D.P.per;show();
navigator.storage?.persist?.().catch(()=>{});
LI.addEventListener('change',()=>{skin();draw()});
addEventListener('resize',()=>draw());
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){D=load();HC=null;root();show()}});
let reg=null;
document.addEventListener('visibilitychange',()=>{if(document.hidden){reg?.waiting?.postMessage('go');return}
  const n=NOW;tick();if(n!==NOW){root();S.day=NOW;S.mo=moOf(NOW);show(true)}reg?.update().catch(()=>{})});
if('serviceWorker'in navigator){let had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)location.reload();had=true});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r}).catch(()=>{})}
