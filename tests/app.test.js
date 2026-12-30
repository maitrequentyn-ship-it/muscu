// Parcours complet dans un navigateur au format iPhone. Lancer : node tests/app.test.js [dossier-captures]
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const ROOT=path.join(__dirname,'..'),OUT=process.argv[2],T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(!u.startsWith('/muscu/'))return r.writeHead(404).end();u=u.slice(6);if(u==='/')u='/index.html';const p=path.join(ROOT,u);if(!fs.existsSync(p))return r.writeHead(404).end();r.writeHead(200,{'content-type':T[path.extname(p)]||'text/plain'});r.end(fs.readFileSync(p))});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://localhost:${srv.address().port}/muscu/`,b=await chromium.launch();
const{defaultBrowserType,...ph}=devices['iPhone 13'];const ctx=await b.newContext({...ph,locale:'fr-FR',timezoneId:'Europe/Paris',acceptDownloads:true}),p=await ctx.newPage(),errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.addInitScript(()=>{const o=+(localStorage.__off||0);if(o){const R=Date;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+o)}static now(){return R.now()+o}}}});
const days=async n=>{await p.evaluate(n=>localStorage.__off=+(localStorage.__off||0)+n*864e5,n);await p.reload()};
const tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(30)},txt=()=>p.locator('#app').innerText(),has=async(...l)=>{const t=await txt();for(const x of l)assert(t.includes(x),`« ${x} » absent de :\n${t}`)};
const tab=n=>tap(`#nav [data-v="${n}"]`),data=()=>p.evaluate(()=>JSON.parse(localStorage.muscu));let c=0;
const shot=async n=>{if(OUT){await p.waitForTimeout(800);await p.screenshot({path:path.join(OUT,`${String(++c).padStart(2,'0')}-${n}.png`)})}
  const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(w<=0,n+' déborde de '+w)};
await p.goto(url);await has('Crée ta première séance');await shot('accueil-vide');
for(const i of[1,2,3])await tab(i);await has('Rien de prévu ce mois-ci');await tab(2);await has('Stats par exo');await tab(0);
// Création de séance
await tap('[data-a=mk]');await p.fill('#nom','Haut <b>du</b> corps');await p.fill('#cherche','bench press');await has('Développé couché');
await p.fill('#cherche','developpe couche');await tap('#res [data-a=add]');await p.fill('#cherche','');await tap('[data-a=mus][data-m=Dos]');await tap('[data-a=eqf][data-m=Poulie]');await shot('creation');
await p.fill('#cherche','tirage vertical');await tap('#res [data-a=add]');await p.fill('#cherche','');await tap('[data-a=mus][data-m=Dos]');await tap('[data-a=eqf][data-m=Poulie]');await p.fill('#cherche','pompes');await tap('#res [data-a=add]');
await tap('[data-a=nx]');await p.fill('#exo','Machine <i>rouge</i>');await tap('[data-a=sx]');await has('Choisis un muscle');await tap('[data-a=pick][data-m=Bras]');await tap('[data-a=sx]');await has('Machine <i>rouge</i>');
await tap('[data-a=set][data-v="0"][data-f=hi][data-y="1"]');await tap('[data-a=save]');await has('Haut <b>du</b> corps','pas planifiée','Rien de prévu');
// Planification du jour courant
await tab(3);await tap('[data-a=pl]');const w=await p.evaluate(()=>(new Date().getDay()+6)%7);await tap(`[data-a=wd][data-v="${w}"]`);await shot('planifier');await tab(0);await has('Commencer');await shot('accueil');
// Séance : charge obligatoire, séries, remplacement
const doIt=async(kg,first)=>{await tab(1);await tap('[data-a=ex][data-v="0"]');if(first){await tap('[data-a=ok]');await has('Entre d’abord ta charge')}if(kg)await p.fill('#kg',kg);for(let i=0;i<4;i++)await tap('[data-a=ok]')};
await doIt('62,5',true);assert.deepEqual((await data()).cur.x[0].done,[8,8,8,8]);assert.equal((await data()).cur.x[0].k,62.5);
await p.reload();await tab(1);await has('Terminé');await shot('en-seance');
await tap('[data-a=ex][data-v="1"]');await tap('[data-a=rp]');await has('Remplacer pour aujourd’hui');await shot('remplacer');await tap('#res [data-a=sub]:nth-of-type(3)');await has('Objectif');await p.fill('#kg','40');await tap('[data-a=ok]');await tap('[data-a=undo]');await tap('[data-a=rep][data-v="1"]');await tap('[data-a=ok]');
await tap('[data-a=ex][data-v=""]');await has('remplace Tirage vertical');await tap('[data-a=ex][data-v="2"]');for(let i=0;i<4;i++)await tap('[data-a=ok]');
await tap('[data-a=ex][data-v=""]');await tap('[data-a=bl]');await has('Bilan de la séance','Première fois','9 sur 16','pas fait');await shot('bilan');await tap('[data-a=end]');await has('Terminée, bravo');
let d=await data();assert.equal(d.hist.length,1);assert.equal(d.cur,null);
// Deuxième séance le même jour, puis suppression
await tap('[data-a=ch]');await tap('[data-a=pk]');await has('en plus','Commencer');
// Semaines suivantes : même charge 3 fois, suggestion, séance oubliée rangée seule
await days(7);await doIt();await days(1);d=await data();assert.equal(d.hist.length,2,'séance non terminée rangée le lendemain');
await days(6);await doIt();await tab(1);await tap('[data-a=bl]');await tap('[data-a=end]');await days(7);await tab(1);await tap('[data-a=ex][data-v="0"]');await has('Tu peux augmenter la charge','3 fois de suite à 62,5 kg');await shot('exo-suggestion');
await p.fill('#kg','65');for(let i=0;i<4;i++)await tap('[data-a=ok]');await tap('[data-a=ex][data-v=""]');await tap('[data-a=bl]');await has('Nouveau record','65 kg');await tap('[data-a=end]');
// Stats
await tab(2);await p.fill('#bw','72,4');await tap('[data-a=sw]');await days(1);await tab(2);await p.fill('#bw','72,9');await tap('[data-a=sw]');await has('+0,5 kg');await shot('stats');await tap('[data-a=wb]');await has('72,4 kg');await tap('[data-a=wb]');
await tap('[data-a=st]');await has('65 kg','+2,5 kg');await p.fill('#ob','100');await tap('[data-a=so]');await has('encore 35 kg');await shot('stat-exo');for(const i of[1,2])await tap(`[data-a=t][data-v="${i}"]`);await tap('[data-a=p][data-v="0"]');await has('Record');await tap('[data-a=st]');
await tap('[data-a=st]:has-text("Pompes")');await has('reps');await tab(2);
// Calendrier : corriger, déplacer
await tab(3);const last=(await data()).hist.at(-1);const mo=await p.evaluate(d=>new Date(d).getUTCMonth()!==new Date().getMonth(),last.d);if(mo)await tap('[aria-label="Mois précédent"]');
await tap(`[data-a=day][data-v="${last.d}"]`);await shot('calendrier');await tap('[data-a=ed]');await p.fill('#fk-0','67,5');await p.fill('#fr-0-3','');await shot('corriger');await tap('[data-a=sv]');await has('67,5 kg','8, 8, 8 reps');
const nd=last.d+7*864e5;if(!await p.locator(`[data-a=day][data-v="${nd}"]`).count())await tap('[aria-label="Mois suivant"]');await tap(`[data-a=day][data-v="${nd}"]`);await tap('[data-a=dp]');if(await p.locator('[data-a=mvt]:not([disabled])').count()){await tap('[data-a=mvt]:not([disabled])');await has('prévue')}else await tap('[data-a=dp]');
// Paramètres : thème, sauvegarde, effacement, restauration
await tab(0);await tap('.gear');await shot('parametres');const dl=p.waitForEvent('download');await tap('[data-a=bk]');const file=path.join(require('os').tmpdir(),'muscu-test.json');await(await dl).saveAs(file);await has('Copie téléchargée');
const before=await data();await tap('[data-a=wp]');await tap('[data-a=wp]');await tap('[data-a=wp]');await has('Crée ta première séance');assert.equal((await data()).hist.length,0);
await tap('.gear');await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});await p.waitForTimeout(100);await has('n’est pas une copie');
await p.setInputFiles('#file',file);await p.waitForTimeout(100);await has('Elle remplacera tout');await tap('[data-a=rok]');const after=await data();for(const q of['ses','hist','own','bw','ob','fav','plan','ov','P'])assert.deepEqual(after[q],before[q],q);
await tap('[data-k=th][data-j=\'"clair"\']');await tap('[data-k=u][data-j=\'"lb"\']');await tab(0);await shot('accueil-clair');await tab(2);await shot('stats-clair');
// Retour en glissant : le fond reste immobile
await tap('[data-a=st]');await p.waitForTimeout(400);const top=await p.evaluate(()=>{const t=(n,x,y=400)=>{const o=n==='touchend'?[]:[new Touch({identifier:1,target:document.querySelector('#app h1'),clientX:x,clientY:y})];document.querySelector('#app h1').dispatchEvent(new TouchEvent(n,{touches:o,changedTouches:o,bubbles:true,cancelable:true}))};window.__t=t;t('touchstart',5);t('touchmove',40);const u=()=>document.querySelector('#under main').getBoundingClientRect().left;const a=u();t('touchmove',300);return[a,u(),document.querySelector('#app').getBoundingClientRect().left]});
assert.equal(top[0],0);assert.equal(top[1],0);assert(top[2]>200);await shot('glisser');await p.evaluate(()=>__t('touchend'));await p.waitForTimeout(400);await has('Stats par exo');assert.equal(await p.locator('#under').count(),0);
// Modifier puis supprimer une séance : l'historique reste
await tab(0);await tap('[data-a=rn]');await p.fill('#rnm','Séance A');await tap('[data-a=rk]');await has('Séance A');await tap('[data-a=dup]');await tap('[data-a=save]');await has('(copie)');await tap('[data-a=mod]');await tap('[data-a=rmv]');await tap('[data-a=rmv]');d=await data();assert.equal(d.ses.length,1);assert.equal(d.hist.length,before.hist.length);
// Hors ligne
await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(300);await ctx.setOffline(true);srv.closeAllConnections();srv.close();await p.reload();await has('Mes séances');await ctx.setOffline(false);
assert.deepEqual(errs,[]);await b.close();console.log('OK');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
