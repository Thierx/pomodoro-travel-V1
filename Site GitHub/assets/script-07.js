
// Navigation et préparation du prochain voyage.
let selectionMenu=s.carte,modeMenu=s.mode,actionConfirmation=null,signatureMenu='';
if(s.fin){s.reste=restant();s.fin=0;save()}
const sceneJeu=$('scene'),emplacementScene=$('sceneSlot'),fondMenu=$('menuBackdrop');
window.placerTests=()=>{
 const test=$('testPanel');
 if(vue==='route'||sceneEtat==='fallback'){
  $('jeu').appendChild(test);test.classList.add('testSecours')
 }else{
  sceneJeu.appendChild(test);test.classList.remove('testSecours')
 }
};
function placerSceneDansMenu(){
 document.body.classList.add('modeMenu');fondMenu.hidden=false;fondMenu.appendChild(sceneJeu)
}
function placerSceneDansJeu(){
 document.body.classList.remove('modeMenu');emplacementScene.before(sceneJeu);fondMenu.hidden=true;
 window.placerTests()
}
placerSceneDansMenu();
const voyageEntame=()=>!!s.commence||s.min>0||s.phase!=='travail'||s.reste!==duree()||!!s.fin;
window.majMenu=()=>{
 if(selectionMenu>1||!carteOuverte(selectionMenu))selectionMenu=0;
 window.carteApercuMenu=selectionMenu;
 const cle=[selectionMenu,modeMenu,niveau(),niveauTest,s.phase,s.min,s.reste,s.carte,s.mode,s.xp].join('|');
 if(cle===signatureMenu)return;signatureMenu=cle;
 $('badgeMenu').textContent='Niveau '+niveau()+(niveauTest===null?'':' · Test');
 document.querySelectorAll('[data-carte-menu]').forEach(b=>{
  const i=+b.dataset.carteMenu,ouverte=carteOuverte(i);
  b.dataset.numero=String(i+1).padStart(2,'0');
  b.disabled=!ouverte;b.setAttribute('aria-pressed',String(i===selectionMenu));
  b.querySelector('small').textContent=ouverte?(i===selectionMenu?'Carte sélectionnée':'Disponible'):'Débloquée au niveau '+(2*i);
 });
 [25,50].forEach(n=>{const b=$('m'+n);b.disabled=false;b.setAttribute('aria-pressed',String(n===modeMenu))});
 const meme=selectionMenu===s.carte&&modeMenu===s.mode;
 $('lancerJeu').textContent=voyageEntame()&&s.phase!=='arrive'&&meme?'Reprendre le jeu':'Lancer le jeu';
 $('menuStatut').textContent=voyageEntame()&&s.phase!=='arrive'?
  'Voyage en cours · '+s.min+' min terminées. Le retour au menu met le temps en pause.':
  'Prêt pour une nouvelle traversée.';
 $('menuStatut').hidden=!voyageEntame()||s.phase==='arrive';
 $('neuf').hidden=!voyageEntame()||s.phase==='arrive';
 const noms=(jeuActif?s.carte:selectionMenu)>0?['Océan','Ville','Montagne rocheuse']:['Désert','Jungle','Montagne enneigée'];
 document.querySelectorAll('[data-zone]').forEach(b=>{b.textContent=noms[+b.dataset.zone]});
};
window.appliquerCarteMenu=()=>{
 if(jeuActif)return;
 s.carte=selectionMenu;
 if(!voyageEntame()){s.mode=modeMenu;s.reste=duree()}
 save()
};
document.querySelectorAll('[data-carte-menu]').forEach(b=>b.onclick=()=>{
 const i=+b.dataset.carteMenu;if(!carteOuverte(i))return;
 selectionMenu=i;signatureMenu='';fermerConfirmation();majMenu()
});
[25,50].forEach(n=>$('m'+n).onclick=()=>{
 modeMenu=n;signatureMenu='';fermerConfirmation();majMenu()
});
function fermerConfirmation(){
 actionConfirmation=null;$('confirmationMenu').hidden=true
}
function entrerJeu(neuf=false){
 const changer=selectionMenu!==s.carte||modeMenu!==s.mode;
 if(neuf||changer||s.phase==='arrive'){
  if(voyageEntame()&&s.phase!=='arrive'&&!actionConfirmation){
   actionConfirmation=()=>{actionConfirmation=true;entrerJeu(true);actionConfirmation=null};
   $('confirmationMenu').hidden=false;return
  }
  s.carte=selectionMenu;s.mode=modeMenu;nouveauTrajet()
 }
 fermerConfirmation();jeuActif=true;
 $('menuPrincipal').hidden=true;$('jeu').hidden=false;
 placerSceneDansJeu();
 if(typeof reglerSonAmb==='function')reglerSonAmb();
 vue='carte';rendu();window.entrerVueJeu?.();
 if(!s.fin)$('go').click();
 window.scrollTo?.(0,0)
}
$('lancerJeu').onclick=()=>entrerJeu(false);
$('neuf').onclick=()=>entrerJeu(true);
$('confirmerMenu').onclick=()=>{const action=actionConfirmation;if(typeof action==='function')action()};
$('annulerMenu').onclick=fermerConfirmation;
$('retourMenu').onclick=()=>{
 if(document.fullscreenElement===sceneJeu){document.exitFullscreen().catch(()=>{})}
 if(sceneJeu.classList.contains('plein'))sceneJeu.classList.remove('plein');
 if(s.fin){
  if(restant()<=0)suivant();
  else {s.reste=restant();s.fin=0;save()}
 }
 jeuActif=false;vue='carte';$('jeu').hidden=true;$('menuPrincipal').hidden=false;
 placerSceneDansMenu();
 if(typeof reglerSonAmb==='function')reglerSonAmb();
 selectionMenu=s.carte;modeMenu=s.mode;signatureMenu='';fermerConfirmation();rendu();window.scrollTo?.(0,0)
};
majMenu();rendu();
