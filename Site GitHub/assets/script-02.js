
const $=i=>document.getElementById(i),c=$('c'),g=c.getContext('2d');
const P=[
{n:'Désert',ciel:'#f6c177',loin:'#d99058',sol:'#e5b567'},
{n:'Jungle',ciel:'#a9d6e5',loin:'#2f7a4b',sol:'#3f7d4a'},
{n:'Montagne',ciel:'#8fb8de',loin:'#6c7a96',sol:'#8a9a7b'}];
let vue='carte',jeuActif=false;
const XP_PAR_NIVEAU=300,MINUTES_VOYAGE=150;
// Une carte supplémentaire devient accessible tous les deux niveaux.
const CARTES=[
 {nom:'Désert, jungle et sommets',miroir:false,soleil:'#ffe4b9',brume:'#c6d9d4'},
 {nom:'Traversée des trois mondes',miroir:false,vol:true,soleil:'#c9dcff',brume:'#b9cfe0'}
];
let s={mode:50,phase:'travail',reste:3000,fin:0,min:0,etapes:0,
 xp:0,voyages:0,carte:0,recompense:false,assiste:false,messageXP:''},defil=0,avant=0,arme=0;
let sceneEtat='loading';const etatScene=v=>{if(sceneEtat!==v){sceneEtat=v;document.documentElement?.setAttribute('data-scene-state',v)}};

try{Object.assign(s,JSON.parse(localStorage.getItem('pv'))||{})}catch(e){}
s.xp=Number.isFinite(s.xp)?Math.max(0,Math.floor(s.xp)):0;
s.voyages=Number.isFinite(s.voyages)?Math.max(0,Math.floor(s.voyages)):0;
if(s.min>=MINUTES_VOYAGE&&s.phase!=='arrive'){
 // Les anciens voyages terminés ne sont pas crédités rétroactivement.
 Object.assign(s,{phase:'arrive',fin:0,reste:0,recompense:true});
}
let niveauTest=null,bonusTest=0;
try{const v=localStorage.getItem('pvNiveauTest');if(v!==null&&/^\d+$/.test(v))niveauTest=Math.min(100,Number(v))}catch(e){}
try{if(niveauTest!==null)bonusTest=Math.max(0,Math.floor(Number(localStorage.getItem('pvXpTest'))||0))}catch(e){}
const niveauReel=()=>Math.floor(s.xp/XP_PAR_NIVEAU);
const xpAffiche=()=>niveauTest===null?s.xp:niveauTest*XP_PAR_NIVEAU+bonusTest;
const niveau=()=>Math.floor(xpAffiche()/XP_PAR_NIVEAU);
function reglerNiveauTest(v){
 const enCours=s.min>0||!!s.fin||s.reste!==duree();
 if(enCours)s.assiste=true;
 niveauTest=v===null?null:Math.max(0,Math.min(100,Math.floor(Number(v)||0)));
 bonusTest=0;
 try{if(niveauTest===null)localStorage.removeItem('pvNiveauTest');else localStorage.setItem('pvNiveauTest',String(niveauTest))}catch(e){}
 try{localStorage.removeItem('pvXpTest')}catch(e){}
 if(!enCours&&!carteOuverte(s.carte))s.carte=0;
 save();signatureProgression='';rendu()
}
const carteOuverte=i=>Number.isInteger(i)&&i>=0&&i<CARTES.length&&niveau()>=i*2;
if(!carteOuverte(s.carte))s.carte=0;

const save=()=>{try{localStorage.setItem('pv',JSON.stringify(s))}catch(e){}};
const duree=()=>s.phase==='arrive'?0:(s.phase==='travail'?s.mode:s.mode/5)*60;
const restant=()=>s.fin?Math.max(0,(s.fin-Date.now())/1000):s.reste;
let audio;
function bip(){if(!audio)return;[0,.35,.7].forEach(t=>{const o=audio.createOscillator(),v=audio.createGain();o.connect(v);v.connect(audio.destination);o.frequency.value=780;v.gain.value=.15;o.start(audio.currentTime+t);o.stop(audio.currentTime+t+.2)})}
let minuterieAnnonce=0;
function annoncerPhase(texte){
 const a=$('annoncePhase');
 if(!jeuActif){document.body.appendChild(a);a.classList.add('horsScene')}
 else if(sceneEtat==='fallback'){document.body.appendChild(a);a.classList.add('horsScene')}
 else {$(vue==='route'?'routeCadre':'scene').appendChild(a);a.classList.remove('horsScene')}
 a.textContent=texte;a.hidden=false;
 a.classList.remove('visible');void a.offsetWidth;a.classList.add('visible');
 clearTimeout(minuterieAnnonce);minuterieAnnonce=setTimeout(()=>{a.hidden=true;a.classList.remove('visible')},4500)
}
function activerSecours3d(e){
 etatScene('fallback');
 if(window.placerTests)window.placerTests();else {$('jeu').appendChild($('testPanel'));$('testPanel').classList.add('testSecours')}console.error('Affichage 3D indisponible',e);
 $('erreur3d').hidden=false;delete window.maj3d;
 const hudSecours=$('xpHud');hudSecours.classList.add('hudSecours');$('jeu').appendChild(hudSecours);
 $('jeu').appendChild($('annoncePhase'));$('scene').style.display='none';rendu()
}
function terminerVoyage(){
 s.phase='arrive';s.fin=0;s.reste=0;s.etapes=3;
 if(!s.recompense){
  s.recompense=true;
  if(!s.assiste&&niveauTest===null){
   const avantNiveau=niveau(),gain=Math.round(s.min);
   s.xp+=gain;s.voyages++;
   s.messageXP='Voyage terminé · +'+gain+' XP'+(niveau()>avantNiveau?' · Niveau '+niveau()+' atteint !':'');
  }else if(niveauTest!==null){
   const gain=Math.round(s.min);bonusTest+=gain;
   try{localStorage.setItem('pvXpTest',String(bonusTest))}catch(e){}
   s.messageXP='Voyage de test terminé · +'+gain+' XP simulés.';
  }else s.messageXP='Voyage de test terminé · +'+Math.round(s.min)+' XP simulés, non ajoutés.';
 }
}
function suivant(){
 if(s.phase==='arrive')return;
 if(s.phase==='travail'){
  s.min=Math.min(MINUTES_VOYAGE,s.min+s.mode);s.etapes=Math.floor(s.min/50);
  if(s.min>=MINUTES_VOYAGE){
   terminerVoyage();save();annoncerPhase('Arrivée au sommet ! '+(s.messageXP||'Voyage terminé'));
   window.lancerCine?.('arrivee');return
  }
  s.phase='pause';
  annoncerPhase(s.min%50===0?'Zone terminée · Recharge du SUV':'Séance terminée · Pause recharge');
 }else {s.phase='travail';annoncerPhase('Pause terminée · Reprise du voyage')}
 s.fin=0;s.reste=duree();save()
}
function nouveauTrajet(){
 Object.assign(s,{phase:'travail',fin:0,min:0,etapes:0,recompense:false,assiste:false,commence:false,messageXP:''});
 if(!carteOuverte(s.carte))s.carte=0;
 s.reste=duree();save()
}
let signatureProgression='';
const xi=()=>xpAffiche();
function majProgression(){
 const n=niveau(),x=xi(),cle=[s.xp,niveauTest,bonusTest,s.voyages,s.carte,s.phase,s.min,s.reste,s.fin?1:0,s.messageXP].join('|');
 if(cle===signatureProgression)return;signatureProgression=cle;
 $('niveauTitre').textContent='Niveau '+n+' · Voyageur'+(niveauTest===null?'':' · Test');
 $('xpHudTxt').textContent='Niv. '+n+' · '+(x%XP_PAR_NIVEAU)+'/'+XP_PAR_NIVEAU+' XP'+(niveauTest===null?'':' · Test');
 $('xpHudBarre').value=x%XP_PAR_NIVEAU;
 $('xpRoute').textContent=$('xpHudTxt').textContent;
 $('niveauSaisi').value=String(n);
 $('niveauTestEtat').textContent=niveauTest===null?'Niveau réel actif.':'Niveau simulé actif. Ton XP réelle reste à '+s.xp+'.';
 $('xpTxt').textContent=(x%XP_PAR_NIVEAU)+' / '+XP_PAR_NIVEAU+' XP · '+x+' XP au total · '+s.voyages+' voyage(s) accompli(s)';
 $('xpBarre').value=x%XP_PAR_NIVEAU;
 $('gainXP').textContent=s.messageXP||'Chaque minute de travail d’un voyage terminé rapporte 1 XP. Un niveau demande 5 h.';
 const choix=$('choixCarte');choix.replaceChildren();
 CARTES.forEach((c,i)=>{
  const o=document.createElement('option');o.value=String(i);
  o.textContent=c.nom+(carteOuverte(i)?'':' · niveau '+(2*i)+' requis');
  o.disabled=!carteOuverte(i);choix.appendChild(o)
 });
 choix.value=String(s.carte);
 choix.disabled=s.min>0||!!s.fin||s.phase!=='travail'||s.reste!==duree();
 const prochain=2*(Math.floor(n/2)+1);
 $('prochaineCarte').textContent=(n>=2*(CARTES.length-1)?'Prochaine carte au niveau '+prochain+' · à venir.':'Prochaine carte au niveau '+prochain+'.')+
  (choix.disabled?' Termine ou crée un nouveau voyage pour changer de carte.':'');
}
$('moinsNiveau').onclick=()=>reglerNiveauTest(niveau()-1);
$('plusNiveau').onclick=()=>reglerNiveauTest(niveau()+1);
$('niveauSaisi').onchange=()=>reglerNiveauTest($('niveauSaisi').value);
$('niveauReel').onclick=()=>reglerNiveauTest(null);
$('choixCarte').onchange=()=>{
 const i=Number($('choixCarte').value);
 if(carteOuverte(i)&&s.min===0&&!s.fin&&s.phase==='travail'&&s.reste===duree()){s.carte=i;save()}
 signatureProgression='';majProgression()
};

function dessinVol(f){
 const z=Math.max(0,Math.min(2,s.etapes-(s.phase==='pause'?1:0)));
 const noms=['Océan','Ville','Montagne rocheuse'],ciels=[['#124660','#218398'],['#456c8f','#a4c7d6'],['#6e879e','#dfad78']];
 const d=ciels[z],grad=g.createLinearGradient(0,0,0,340);grad.addColorStop(0,d[0]);grad.addColorStop(1,d[1]);
 g.fillStyle=grad;g.fillRect(0,0,720,340);
 if(z===0){
  for(let i=0;i<28;i++){const x=(i*67-defil*.15%720+720)%720,y=28+(i*43)%205;rond(x,y,2+i%3,'#8bd5d088')}
  for(let i=0;i<16;i++){const x=i*53-defil*.18%53;tri(x,300,22,25+i%4*12,'#459b88')}
 }else if(z===1){
  for(let i=-1;i<15;i++){const x=i*55-defil*.18%55,h=50+(i*i*17)%100;rect(x,280-h,43,h,'#506a80');for(let y=288-h;y<265;y+=15)rect(x+8,y,26,3,'#e3c88e')}
 }else{
  for(let i=-1;i<7;i++){const x=i*150-defil*.15%150;tri(x,290,220,90+(i*i%4)*25,'#94765d');tri(x+45,300,150,60,'#727c50')}
 }
 rect(0,300,720,40,z===0?'#426e70':'#716851');
 g.save();g.translate(40+f*555,190+Math.sin(defil/18)*3);
 rect(-22,8,103,5,'#55d7ed66');rect(-20,-2,65,5,'#70dbed');
 g.fillStyle='#23899a';g.beginPath();g.moveTo(0,0);g.lineTo(24,-16);g.lineTo(76,-15);g.lineTo(98,1);g.lineTo(78,13);g.lineTo(10,12);g.closePath();g.fill();
 g.fillStyle='#83c7d6';g.beginPath();g.moveTo(25,-14);g.lineTo(64,-15);g.lineTo(78,-5);g.lineTo(20,-5);g.closePath();g.fill();g.restore();
 g.font='bold 20px system-ui';g.fillStyle='#fff';g.fillText(noms[z],16,30)
}
function tri(x,y,w,h,col){g.fillStyle=col;g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x,y-h);g.lineTo(x+w/2,y);g.fill()}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function rond(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function dessin(f){
 if(s.carte>0){dessinVol(f);return}
 g.save();if((CARTES[s.carte]||CARTES[0]).miroir){g.translate(720,0);g.scale(-1,1)}
 const p=Math.max(0,Math.min(2,s.etapes-(s.phase==='pause'?1:0))),d=P[p];
 rect(0,0,720,340,d.ciel);
 rond(610,60,30,p===4?'#f1f1e6':'#ffe66d');
 for(let i=-1;i<6;i++){
  const x=i*180-(defil*.3%180)+90;
  if(p===0){g.fillStyle=d.loin;g.beginPath();g.ellipse(x,230,120,50,0,Math.PI,0);g.fill()}
  if(p===1)for(let k=0;k<4;k++)tri(x+k*45-60,230,60,80+k%2*30,d.loin);
  if(p===2){tri(x,230,240,150,d.loin);tri(x,119,62,39,'#fff')}
  if(p===3){rect(x-90,185,180,45,d.loin);rect(x-40,200,50,4,'#fff')}
  if(p===4)for(let k=0;k<3;k++){const h=70+(k*47)%90;rect(x+k*60-90,230-h,50,h,d.loin);for(let y=240-h;y<215;y+=22)rect(x+k*60-78,y,8,9,'#ffd166')}
 }
 rect(0,230,720,110,d.sol);
 for(let i=-1;i<5;i++){
  const x=i*240-(defil%240)+120;
  if(p===0){rect(x,190,14,55,'#3a6b35');rect(x-16,205,16,9,'#3a6b35');rect(x-16,192,9,18,'#3a6b35')}
  if(p===1){rect(x-5,215,10,30,'#6b4423');tri(x,220,54,70,'#1f5c3a')}
  if(p===2)rond(x,240,13,'#6f7480');
  if(p===3){rect(x,185,7,60,'#8d5a2b');[-22,0,22].forEach(k=>rond(x+k,184,14,'#2d8a4e'))}
  if(p===4){rect(x,170,6,75,'#8b93a5');rond(x+3,170,9,'#ffe66d')}
 }
 rect(0,250,720,66,'#3b3f46');
 for(let i=-1;i<10;i++)rect(i*90-(defil%90),281,45,5,'#f5f5f5');
 const x=20+f*570,y=250+(s.fin&&s.phase==='travail'?Math.sin(defil/12):0);

 g.save();g.translate(x,y);
 g.fillStyle='#13192288';g.beginPath();g.ellipse(58,31,61,7,0,0,Math.PI*2);g.fill();
 const laque=g.createLinearGradient(0,-20,0,32);laque.addColorStop(0,'#ff9d6a');laque.addColorStop(.45,'#d83b26');laque.addColorStop(1,'#762218');
 g.fillStyle=laque;g.beginPath();g.moveTo(1,23);g.lineTo(3,-1);g.lineTo(10,-25);g.lineTo(75,-25);g.lineTo(94,-2);g.lineTo(114,4);g.lineTo(117,23);g.lineTo(105,28);g.lineTo(8,28);g.closePath();g.fill();
 const vitre=g.createLinearGradient(0,-20,0,2);vitre.addColorStop(0,'#7ab5d0');vitre.addColorStop(1,'#19394c');
 g.fillStyle=vitre;g.beginPath();g.moveTo(10,-3);g.lineTo(16,-20);g.lineTo(71,-20);g.lineTo(86,-3);g.closePath();g.fill();
 rect(33,-20,3,18,'#24333e');rect(55,-20,3,18,'#24333e');rect(14,-29,58,3,'#34434b');
 rect(3,14,111,5,'#26343c');rect(102,5,11,5,'#fff2bd');rect(4,5,6,7,'#ff6a45');
 [25,91].forEach(k=>{rond(k,25,16,'#171b20');rond(k,25,9,'#a8b5bf');rond(k,25,3,'#44515b')});
 g.restore();g.restore();
 g.font='bold 20px system-ui';g.fillStyle=p===4?'#fff':'#17303a';g.fillText('Étape '+(p+1)+' : '+d.n,16,30)}
function boucle(t){
 const dt=Math.min(.05,(t-avant)/1000||0);avant=t;
 if(jeuActif&&s.fin&&s.phase==='travail'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)defil+=dt*120;
 if(jeuActif)rendu();requestAnimationFrame(boucle)}
let carteSecours=-1;
function majCarteSecours(){
 if(carteSecours===s.carte)return;carteSecours=s.carte;
 const vol=s.carte>0;
 $('decorContinents').style.display=vol?'none':'';
 $('decorMondes').style.display=vol?'':'none';
 ['fondMontagne','fondMilieu','fondDebut'].forEach((id,i)=>{
  const couleurs=vol?['#d1ae86','#9dbbc9','#36879a']:['#b9c9dc','#8cbf8a','#ecca88'];
  $(id).setAttribute('fill',couleurs[i])
 });
 ['labelMontagne','labelMilieu','labelDebut'].forEach((id,i)=>{
  $(id).textContent=(vol?['Montagne rocheuse','Ville','Océan']:['Montagne','Jungle','Désert'])[i];
  $(id).style.fill=vol&&i===2?'#ffffff':'#17303a'
 });
 $('carte').setAttribute('aria-label',vol?'Trajet de l’océan à la montagne rocheuse, par la ville':'Carte du désert à la montagne, par la jungle')
}
function rendu(){
 $('chargement3d').hidden=vue!=='carte';
 if(sceneEtat==='fallback'){$('xpHud').hidden=vue==='route';majCarteSecours()}
 if(s.fin&&restant()<=0){suivant();bip()}
 const r=Math.ceil(restant()),txt=String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0'),travail=s.phase==='travail';
 const fait=travail?(duree()-restant())/60:0,tot=Math.min(3,(s.min+fait)/50),km=Math.round(tot*5000/3),entame=s.reste<duree()||s.fin;
 dessin(tot>=3?1:tot%1);
 const i=Math.min(2,Math.floor(tot)),ch=$('s'+i);
 if(window.maj3d)maj3d(tot);
 if(vue==='carte'&&!window.maj3d){const q=ch.getPointAtLength((tot-i)*ch.getTotalLength());$('point').setAttribute('cx',q.x);$('point').setAttribute('cy',q.y)}
 $('carte').style.display=vue==='carte'&&!window.maj3d?'':'none';$('c3').style.display=vue==='carte'&&window.maj3d?'':'none';c.style.display=vue==='route'?'':'none';$('routeCadre').hidden=vue!=='route';
 $('vCarte').setAttribute('aria-pressed',vue==='carte');$('vRoute').setAttribute('aria-pressed',vue==='route');
 $('temps').textContent=txt;document.title=txt+' · Pomodoro voyage';
 $('etat').textContent=s.phase==='arrive'?'Voyage terminé':(travail?'Travail':'Pause, la voiture est à l’arrêt')+(s.fin?'':entame?' (en attente)':'');
 $('go').textContent=s.phase==='arrive'?'Démarrer un nouveau voyage':s.fin?'Mettre en pause':entame?'Reprendre':'Démarrer';
 $('barre').value=km;
 const m=Math.floor(s.min+fait);
 $('km').textContent=(km>=5000?'Arrivé ! ':'')+km+' / 5000 km, soit '+Math.floor(m/60)+' h '+m%60+' min de travail';
 $('passer').hidden=s.phase!=='pause';
 const charge=s.phase!=='pause'?100:Math.round(100*(1-restant()/duree()));
 $('charge').value=charge;$('chargeTxt').textContent=charge+' %';
 $('recharge').hidden=s.phase!=='pause';
 majProgression();
 if(window.majCharge)majCharge(charge,s.phase!=='pause');
 window.majMenu?.()}
$('vCarte').onclick=()=>{vue='carte';window.placerTests?.();rendu();if(window.majAideVue)majAideVue()};$('vRoute').onclick=()=>{vue='route';window.placerTests?.();rendu();if(window.majAideVue)majAideVue()};
$('go').onclick=()=>{
 if(s.phase==='arrive')nouveauTrajet();
 if(!s.fin&&s.phase==='travail'&&s.min===0&&s.reste===duree()){
  annoncerPhase('En route · Départ du voyage');window.lancerCine?.('depart')
 }
 try{audio=audio||new AudioContext();audio.resume()}catch(e){}
 if(s.fin){s.reste=restant();s.fin=0}else {s.commence=true;s.fin=Date.now()+s.reste*1000}save();rendu()};
$('reset').onclick=()=>{if(s.phase==='arrive')nouveauTrajet();s.fin=0;s.reste=duree();save();rendu()};
$('passer').onclick=()=>{suivant();rendu()};
[25,50].forEach(n=>$('m'+n).onclick=()=>{if(s.mode===n)return;s.mode=n;s.fin=0;s.reste=duree();save();rendu()});
$('neuf').onclick=function(){
 if(!arme){this.textContent='Confirmer : tout effacer';arme=setTimeout(()=>{arme=0;this.textContent='Nouveau voyage'},4000);return}
 clearTimeout(arme);arme=0;this.textContent='Nouveau voyage';
 nouveauTrajet();rendu()};
const TESTS_TEMPORAIRES=true;
$('testPanel').hidden=!TESTS_TEMPORAIRES;
function avancerTest(secondes){
 s.assiste=true;
 if(s.fin){s.reste=restant();s.fin=0}
 while(secondes>=s.reste && s.reste>0 && s.min<150){
  secondes-=s.reste;suivant();
 }
 if(s.min<150)s.reste=Math.max(0,s.reste-secondes);
 else if(s.phase!=='arrive'){s.phase='travail';s.reste=duree()}
 save();rendu();
}
function chercherTest(delta){
 window.appliquerCarteMenu?.();s.assiste=true;
 const phaseAvant=s.phase,minutesAvant=s.min;
 const travail=s.mode*60,pause=travail/5,cycle=travail+pause,n=150/s.mode;
 const ecoule=s.phase==='arrive'?n*cycle-pause:s.phase==='travail'?Math.floor(s.min/s.mode)*cycle+(travail-restant()):
  Math.max(0,s.min/s.mode-1)*cycle+travail+(pause-restant());
 const finVoyage=n*cycle-pause,t=Math.max(0,Math.min(finVoyage,ecoule+delta)),k=Math.floor(t/cycle),r=t-k*cycle;
 if(t>=finVoyage){
  s.fin=0;s.min=MINUTES_VOYAGE;terminerVoyage();save();
  if(delta>0){annoncerPhase('Arrivée au sommet ! '+s.messageXP);window.lancerCine?.('arrivee')}
  rendu();return
 }
 s.fin=0;s.phase=r<travail?'travail':'pause';
 s.min=(k+(s.phase==='pause'?1:0))*s.mode;s.etapes=Math.floor(s.min/50);
 s.reste=s.phase==='travail'?travail-r:pause-(r-travail);
 if(delta>0&&(s.phase!==phaseAvant||s.min!==minutesAvant)){
  annoncerPhase(s.phase==='pause'?'Séance terminée · Pause recharge':'Reprise du voyage')
 }
 save();rendu()
}
document.querySelectorAll('[data-avance]').forEach(b=>b.onclick=()=>chercherTest(+b.dataset.avance));
document.querySelectorAll('[data-retour]').forEach(b=>b.onclick=()=>chercherTest(-b.dataset.retour));
$('finPhase').onclick=()=>{window.appliquerCarteMenu?.();s.assiste=true;if(s.fin){s.reste=restant();s.fin=0}suivant();rendu()};
document.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>{
 window.appliquerCarteMenu?.();const i=+b.dataset.zone;Object.assign(s,{min:i*50,etapes:i,phase:'travail',fin:0,assiste:true});s.reste=duree();save();rendu();
});
setInterval(rendu,500);requestAnimationFrame(boucle);
