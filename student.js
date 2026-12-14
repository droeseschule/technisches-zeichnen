'use strict';
const app=$('#app');let test=false,s=null,busy=false,feedback='',activeQuiz=null,saveQueue=Promise.resolve(),connected=true;
const sessionCode=(new URLSearchParams(location.search).get('s')||'').trim().toUpperCase();const validSession=/^[A-F0-9]{10}$/.test(sessionCode);const KEY='techStudentV2'+(validSession?':'+sessionCode:'');const fresh=()=>({page:'video',level:0,stage:0,mi:0,values:{},approximateMeasures:{},toleranceAcknowledged:{},attempts:0,blocked:false,help:false,done:{},checklistVersion:2,quizVersion:2,quizzes:{},crossword:{},watched:false,introVersion:TECH.introVersion,partner:false,created:Date.now()});
function percent(){return ({video:8,worksheet:17,choose:25,collect:28,draw:30+Math.max(0,s.stage)*4,measure:46+s.mi*5,self:88,partner:91,solution:95,end:100,bonus:100,crossword:100})[s.page]||0}
function stepName(){return ({video:'Erklärvideo',worksheet:'Arbeitsblatt',choose:'Schwierigkeit auswählen',collect:'Zeichenvorlage holen',draw:['Körperkanten','Maßhilfslinien','Maßlinien','Maßpfeile'][s.stage],measure:'Maß: '+(M[s.mi]?.label||''),self:'Selbstkontrolle',partner:'Partnerkontrolle',solution:'Lösungszeichnung',bonus:'Zusatzaufgabe',crossword:'Kreuzworträtsel',end:'Abgeschlossen'})[s.page]||'Start'}
function conn(ok){connected=ok;$('#connection').textContent=test?'Testmodus':!s?.id?'Ohne Anmeldung · lokal':ok?'Verbunden · '+(s.alias||''):'Offline · lokal gespeichert'}
function persist(){if(!s||test)return;setStore(KEY,s);if(!s.id)return;let snapshot={level:s.level,step:stepName(),percent:percent(),help:s.help,blocked:s.blocked,finished:['bonus','crossword','end'].includes(s.page),updated_at:new Date().toISOString()};let who={...s};saveQueue=saveQueue.catch(()=>{}).then(async()=>{try{let r=await rest('tech_progress','id=eq.'+who.id,{method:'PATCH',body:snapshot,student:who,prefer:'return=representation'});if(!r?.length)throw Error('Sitzung beendet');conn(true)}catch{conn(false)}})}

// Auch bei einem Rücksprung werden keine späteren Maßzahlen vorweggenommen.
function visibleMeasurementValues(){return Object.fromEntries(M.slice(0,s.mi+1).filter(m=>Object.prototype.hasOwnProperty.call(s.values,m.id)&&s.values[m.id]===m.n).map(m=>[m.id,m.n]));}
function tolerancePending(m){
 return s.page==='measure'&&s.values[m.id]!==undefined&&s.approximateMeasures?.[m.id]===true&&!s.toleranceAcknowledged?.[m.id];
}
function showToleranceNotice(m){
 if(!tolerancePending(m))return;
 const dialog=document.getElementById('measureToleranceDialog');
 const message='Gut gemacht! Das richtige Maß ist '+m.n+', aber manchmal kommt es zu kleinen Ungenauigkeiten. Miss beim nächsten Mal nochmal genauer nach.';
 const acknowledge=()=>{
   s.toleranceAcknowledged??={};s.toleranceAcknowledged[m.id]=true;persist();
   if(dialog?.open)dialog.close();
   render();const nextButton=$('#next');if(nextButton)nextButton.focus();
 };
 if(!dialog||typeof dialog.showModal!=='function'){alert(message);acknowledge();return;}
 if(dialog.open)return;
 $('#toleranceNumber').textContent=String(m.n);
 act('toleranceok',acknowledge);
 dialog.oncancel=e=>{e.preventDefault();};
 try{dialog.showModal();$('#toleranceok').focus();}
 catch{alert(message);acknowledge();}
}
function showPartnerNotice(){
 if(!s||s.page!=='self')return;
 const dialog=document.getElementById('partnerNoticeDialog');
 const proceed=()=>{if(dialog?.open)dialog.close();if(s.page==='self')go('partner');};
 if(!dialog||typeof dialog.showModal!=='function'){alert("Bevor du deine Zeichnung mit deinem Partner kontrollierst klebe zunächst das Arbeitsblatt in dein Heft oder ordne es in deinen Ordner ein. Suche dir einen Partner oder eine Partnerin und kontrolliert eure Zeichnung nochmal gegenseitig. Verwendet dazu die Checkliste.");proceed();return;}
 if(dialog.open)return;
 act('partnerNoticeOK',proceed);
 act('partnerNoticeBack',()=>{dialog.close();$('#next')?.focus();});
 dialog.oncancel=e=>{e.preventDefault();dialog.close();$('#next')?.focus();};
 try{dialog.showModal();$('#partnerNoticeOK')?.focus();}
 catch{alert("Bevor du deine Zeichnung mit deinem Partner kontrollierst klebe zunächst das Arbeitsblatt in dein Heft oder ordne es in deinen Ordner ein. Suche dir einen Partner oder eine Partnerin und kontrolliert eure Zeichnung nochmal gegenseitig. Verwendet dazu die Checkliste.");proceed();}
}

function showWorksheetNotice(){
 if(!s||s.page!=='video'||(!test&&!s.watched))return;
 const dialog=document.getElementById('worksheetNoticeDialog');
 const proceed=()=>{if(dialog?.open)dialog.close();if(s.page==='video')go('worksheet');};
 if(!dialog||typeof dialog.showModal!=='function'){alert("Hole dir von vorne das Arbeitsblatt „Regeln der Bemaßung“.");proceed();return;}
 if(dialog.open)return;
 act('worksheetNoticeOK',proceed);
 act('worksheetNoticeBack',()=>{dialog.close();$('#next')?.focus();});
 dialog.oncancel=e=>{e.preventDefault();dialog.close();$('#next')?.focus();};
 try{dialog.showModal();$('#worksheetNoticeOK')?.focus();}
 catch{alert("Hole dir von vorne das Arbeitsblatt „Regeln der Bemaßung“.");proceed();}
}

function go(page){s.page=page;feedback='';persist();render();window.scrollTo(0,0)}
async function heartbeat(){if(!s||test||!s.id)return;let who=s;saveQueue=saveQueue.catch(()=>{}).then(async()=>{try{let r=await rest('tech_progress','id=eq.'+who.id+'&select=help,blocked',{method:'PATCH',body:{updated_at:new Date().toISOString()},student:who,prefer:'return=representation'});if(!r?.length)throw Error('Sitzung beendet');if(s===who&&!s.blocked&&s.help!==r[0].help){s.help=r[0].help;setStore(KEY,s);}conn(true)}catch{conn(false)}})}
function header(title,desc=''){return `<div class="eyebrow">${esc(stepName())}</div><h1>${esc(title)}</h1>${desc?`<p id="instruction">${esc(desc)}</p>`:''}`}
function next(label='Arbeitsschritt erledigt →'){return `<div class="row actions" style="margin-top:20px"><button id="next">${label}</button></div>`}

const glossaryDefinitions={"technische Zeichnung":"Ein genaues Bild von einem Gegenstand. Es zeigt seine Form und seine Größe.","Bemaßung":"Linien, Pfeile und Zahlen, die zeigen, wie groß etwas ist.","Maßbezugskante":"Die Kante, an der du mit dem Messen beginnst.","Maßhilfslinie":"Eine dünne Linie, die zeigt, wo ein Maß beginnt oder endet.","Maßlinie":"Eine dünne Linie, die zwischen zwei Maßhilfslinien verläuft.","Maßpfeil":"Ein kleiner Pfeil am Ende einer Maßlinie. Seine Spitze zeigt, wo das Maß beginnt oder endet.","Maßzahl":"Eine Zahl, die angibt, wie groß eine Strecke oder ein Gegenstand ist.","Millimeter (mm)":"Eine kleine Längeneinheit. Ein Zentimeter hat zehn Millimeter.","Durchmesser":"Die Breite eines Kreises, gemessen genau durch seine Mitte.","Bohrung":"Ein rundes Loch, das mit einem Bohrer gemacht wurde.","Bohrungstiefe":"Wie weit das Loch in den Gegenstand hineinreicht.","Körperkante":"Der sichtbare Rand eines Gegenstandes. Du zeichnest ihn mit einer kräftigen Linie.","Zeichenvorlage":"Ein Blatt, auf dem Teile der Zeichnung schon vorgegeben sind.","waagerecht":"Von links nach rechts, wie die Oberfläche eines Tisches.","senkrecht":"Gerade von oben nach unten, wie eine gerade stehende Wand.","Holzleiste":"Ein langes, schmales Stück Holz.","Geodreieck":"Ein dreieckiges Lineal, mit dem du gerade Linien und rechte Winkel zeichnen kannst.","Maßstab 1:1":"Die Zeichnung ist genauso groß wie der echte Gegenstand.","Bohrungsmittelpunkt":"Der Punkt genau in der Mitte eines runden Lochs.","parallel":"Zwei Linien laufen in die gleiche Richtung. Ihr Abstand bleibt überall gleich.","Strecke":"Die gerade Verbindung zwischen zwei Punkten.","Werkstück":"Der Gegenstand, den du bearbeitest oder zeichnest.","Maß":"Die Größe oder Länge, die du mit einem Lineal messen kannst.","Messwert":"Die Zahl, die du beim Messen abliest.","Gesamtlänge":"Die ganze Länge von der linken bis zur rechten Außenkante.","Außenkante":"Der äußere Rand des Gegenstands.","Gesamthöhe":"Die ganze Höhe von der Unterkante bis zur Oberkante.","Unterkante":"Der untere Rand eines Gegenstands.","Oberkante":"Der obere Rand eines Gegenstands.","Vorderansicht":"So sieht der Gegenstand aus, wenn du ihn von vorne anschaust.","Bohrungsmitte":"Der Punkt genau in der Mitte einer Bohrung.","Abstand":"Wie weit zwei Punkte oder Linien voneinander entfernt sind.","Höhe der Bohrungsmitte":"Der Abstand von der Unterkante bis zur Mitte einer Bohrung.","Bohrungsdurchmesser":"Die Breite des Lochs, gemessen von einem Rand durch die Mitte zum anderen Rand.","Durchmesserzeichen (Ø)":"Das Zeichen vor einer Maßzahl, die den Durchmesser eines runden Lochs angibt.","Qualitätskontrolle":"Du prüfst, ob eine Arbeit richtig und sorgfältig gemacht wurde.","Volllinie":"Eine Linie ohne Lücken oder Unterbrechungen.","Strichpunktlinie":"Eine Linie aus abwechselnd langen Strichen und kurzen Punkten oder Strichen.","Überstand":"Das Stück einer Linie, das über eine andere Linie hinausragt.","Bohrungsangabe":"Die Angabe, wie viele Löcher es gibt, wie breit und wie tief sie sind."};
const glossaryPages={"video":["technische Zeichnung","Bemaßung","Maßhilfslinie","Maßlinie","Maßpfeil","Maßzahl"],"worksheet":["Maßbezugskante","Maßhilfslinie","Maßlinie","Maßpfeil","Maßzahl","Millimeter (mm)","Durchmesser","Bohrungstiefe","parallel","senkrecht","Durchmesserzeichen (Ø)"],"choose":["Körperkante","Maßhilfslinie","Maßlinie","Maßpfeil","Maßzahl","Bemaßung"],"collect":["Zeichenvorlage","waagerecht","Holzleiste","Geodreieck","Maßstab 1:1"],"self":["Außenkante","Maßhilfslinie","Maßlinie","Maßpfeil","Maßzahl","Durchmesserzeichen (Ø)","Volllinie","Strichpunktlinie","Überstand","Bohrungsangabe","Abstand","Bohrungstiefe"],"partner":["Maß","Maßzahl","Maßlinie","Maßhilfslinie","Maßpfeil","Durchmesserzeichen (Ø)"],"solution":["Maßstab 1:1","Vorderansicht","Bemaßung","Maßzahl","Durchmesserzeichen (Ø)"],"bonus":["Qualitätskontrolle","Maßzahl","Maßlinie","Maßpfeil","Durchmesserzeichen (Ø)","senkrecht","Bohrung","Bohrungstiefe","Abstand"],"end":["technische Zeichnung","Bemaßung","Werkstück"],"crossword":["technische Zeichnung","Bemaßung","Maßbezugskante","Maßhilfslinie","Maßlinie","Maßpfeil","Maßzahl","Körperkante","Volllinie","Strichpunktlinie","Durchmesser","Bohrungstiefe","Maßstab 1:1","Werkstück"]};
const glossaryDrawing=[["Körperkante","Bohrung"],["Maßhilfslinie","Maßbezugskante","Körperkante","Bohrungsmittelpunkt"],["Maßlinie","Maßhilfslinie","parallel","Strecke","Werkstück","waagerecht","senkrecht"],["Maßpfeil","Maßlinie","Maßhilfslinie"]];
const glossaryMeasures={"length":["Gesamtlänge","Außenkante"],"height":["Gesamthöhe","Unterkante","Oberkante","Vorderansicht","senkrecht"],"p1":["Bohrungsmitte","Außenkante","Abstand"],"p2":["Bohrungsmitte","Außenkante","Abstand"],"p3":["Bohrungsmitte","Außenkante","Abstand"],"p4":["Bohrungsmitte","Außenkante","Abstand"],"center":["Höhe der Bohrungsmitte","Unterkante","Bohrungsmitte","senkrecht"],"dia":["Bohrungsdurchmesser","Bohrung","Durchmesserzeichen (Ø)","Bohrungsmitte","Bohrungstiefe"]};
const glossaryMeasureBasics=["Maß","Messwert","Millimeter (mm)","Maßzahl"];
function glossaryTerms(){
 let words=s.page==='draw'?glossaryDrawing[s.stage]:s.page==='measure'?[...(glossaryMeasures[M[s.mi]?.id]||[]),...glossaryMeasureBasics]:glossaryPages[s.page];
 return [...new Set(words||[])];
}
// Symbole und Fachbegriffe teilen sich eine Erklärung; Synonyme werden zusammengefasst.
function combinedHelp(words){
 const aliases={'Außenkante':'Körperkante','Maßpfeil':'Maßpfeile','Durchmesserzeichen (Ø)':'Durchmesserzeichen Ø','Durchmesser':'Durchmesserzeichen Ø','Bohrungsdurchmesser':'Durchmesserzeichen Ø','Bohrungsmittelpunkt':'Bohrungsmitte'};
 const selected=new Set(words.map(w=>aliases[w]||w));
 const rows=symbolData.map(([n,d,g])=>{
   let title=n,desc=d;
   if(n==='Körperkante')title='Körperkante / Außenkante';
   if(n==='Durchmesserzeichen Ø'){
     title='Durchmesser / Durchmesserzeichen Ø';
     if(words.includes('Bohrungsdurchmesser'))title='Bohrungsdurchmesser / Durchmesserzeichen Ø';
   }
   const lineWeights={'Körperkante':'0,7 mm','Maßhilfslinie':'0,35 mm','Maßlinie':'0,35 mm','Maßzahl':'0,35 mm','Mittellinie':'0,35 mm','Verdeckte Körperkante':'0,5 mm'};
   if(lineWeights[n])title+=' ('+lineWeights[n]+')';
   selected.delete(n);
   return '<div class="symbol"><svg viewBox="0 0 100 40" aria-hidden="true">'+g+'</svg><div><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p></div></div>';
 });
 const extra=[...selected].map(w=>{
   const title=w==='Bohrungsmitte'?'Bohrungsmitte / Bohrungsmittelpunkt':w;
   return '<div style="padding:10px 0;border-bottom:1px solid var(--line)"><dt style="font-weight:750;color:var(--gold)">'+esc(title)+'</dt><dd style="margin:5px 0 0">'+esc(glossaryDefinitions[w])+'</dd></div>';
 });
 return '<p>Hier findest du die Symbole und technischen Fachbegriffe. Die zusätzlichen Wörter passen zu deinem aktuellen Arbeitsschritt.</p><h3>Symbole und Linien</h3>'+rows.join('')+(extra.length?'<h3 style="margin-top:20px">Weitere Fachbegriffe</h3><dl style="margin:0">'+extra.join('')+'</dl>':'');
}
function showCombinedHelp(){modal('<h2>Symbole und schwierige Wörter</h2>'+combinedHelp(glossaryTerms()));}
function toolBar(){return `<div class="toolbar">${s.page==='video'?'':'<button class="secondary" id="back">← Zurück</button>'}<button type="button" class="secondary" id="symbolswords">Symbole und schwierige Wörter</button>${s.page==='worksheet'?'<button type="button" class="secondary" id="wordhelp" aria-expanded="false" aria-controls="wordbank">Hilfestellung Lückentext</button>':''}${s.level&&!['video','worksheet','choose'].includes(s.page)?'<button class="secondary" id="switch">Schwierigkeit wechseln</button>':''}<button class="secondary" id="reset">Neu starten</button></div>`}
function modal(html){$('#modal').innerHTML=`<div class="overlay"><aside class="drawer" role="dialog" aria-modal="true"><div class="row spread"><span class="eyebrow">Werkstatt-Hilfe</span><button class="secondary" id="close">Schließen ×</button></div>${html}</aside></div>`;act('close',()=>$('#modal').innerHTML='');$('#close').focus()}
function startDraw(){s.stage=s.level===1?2:s.level===2?1:0;if(s.stage===4)go('measure');else go('draw')}

/* Abschnitte des vorhandenen Erklärvideos (Sekunden). Keine zusätzlichen Videodateien. */
// Schnittmarken am tatsächlichen Bildwechsel und in gemessenen Sprechpausen.
const drawingClips=[
  [[12.608,29.604,'Sichtbare Körperkanten vollständig zeichnen']],
  [[52.667,112.083,'Maßbezugskante und Abstände der Maßhilfslinien'],[112.083,186.098,'Maßhilfslinien zu den Bohrungen und zur rechten Körperkante'],[186.098,228.409,'Maßhilfslinien nach rechts']],
  [[228.409,312.721,'Waagerechte Maßlinien'],[312.721,335.568,'Senkrechte Maßlinien']],
  [[335.568,383.475,'Maßpfeile einzeichnen und vergleichen']]
];
const measurementClips={
 length:[444.946,457.255,'Gesamtlänge'],
 height:[457.255,477.399,'Senkrechte Maßzahlen'],
 p1:[400.141,424.789,'Erste Maßzahl'],
 p2:[424.789,430.619,'Zweite Maßzahl'],
 p3:[430.619,444.946,'Dritte und vierte Maßzahl'],
 p4:[430.619,444.946,'Dritte und vierte Maßzahl'],
 center:[457.255,477.399,'Senkrechte Maßzahlen'],
 dia:[491.045,525.683,'Anzahl der Bohrungen, Durchmesser und Bohrtiefe']
};
function stepClips(){
 if(!TECH.video||!s)return [];
 if(s.page==='draw')return drawingClips[s.stage]||[];
 if(s.page==='measure'){
   let m=M[s.mi];
   // Vor der richtigen Eingabe nur allgemeine Hilfe, keine konkrete Sollmaßzahl.
   if(s.values[m.id]===undefined&&!test)return m.id==='dia'?[[38.104,52.667,'Mittellinien und Bohrungsmitte']]:[[383.475,400.141,'Maßzahlen richtig eintragen']];
   return measurementClips[m.id]?[measurementClips[m.id]]:[];
 }
 if(['self','partner'].includes(s.page))return [[525.683,588.917,'Zeichnung kontrollieren – alle sieben Prüfpunkte']];
 if(s.page==='solution')return [[588.917,601.18,'Fertige technische Zeichnung']];
 return [];
}
function stepVideoButton(){
 return stepClips().length?'<button type="button" class="secondary" id="stepvideo">▶ Zeige mir diesen Arbeitsschritt im Video</button>':'';
}
function openStepVideo(){
 const clips=stepClips();if(!clips.length)return;
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 const beforeMeasure=s.page==='measure'&&s.values[M[s.mi].id]===undefined&&!test;
 modal('<h2>Dein Arbeitsschritt im Video</h2><p class="muted">'+(beforeMeasure?'Miss zuerst selbst. Die passende Stelle mit der konkreten Maßzahl kannst du nach der richtigen Eingabe ansehen.':'Wähle bei Bedarf einen Abschnitt. Du kannst ihn beliebig oft wiederholen.')+'</p>'+
   '<div class="stack" id="clipchoices">'+clips.map((c,i)=>'<button type="button" class="secondary clip-choice" data-clip="'+i+'">'+esc(c[2])+'</button>').join('')+'</div>'+
   '<h3 id="cliptitle" style="margin-top:16px"></h3><video id="clipvideo" playsinline preload="metadata" aria-label="Video zum Arbeitsschritt"></video>'+
   '<progress id="clipprogress" value="0" max="1" style="width:100%" aria-label="Fortschritt des Videoabschnitts"></progress>'+
   '<p id="clipstatus" class="muted" role="status">Video wird geladen.</p><div class="row"><button id="clipplay" type="button" disabled>▶ Abspielen</button><button id="clipagain" type="button" class="secondary" disabled>↻ Wiederholen</button></div>'+
   '<button id="clipback" type="button" class="secondary" style="margin-top:16px;width:100%">Zurück zum Arbeitsschritt</button>');
 const drawer=$('#modal').querySelector('.drawer');drawer.style.width='min(920px,100%)';
 const v=$('#clipvideo'), play=$('#clipplay'), again=$('#clipagain'), status=$('#clipstatus'), bar=$('#clipprogress');
 let start=0,end=0,ready=false,finished=false,disposed=false,version=0;
 function stopAtEnd(){if(finished||disposed)return;finished=true;v.pause();status.textContent='Abschnitt beendet. Du kannst ihn wiederholen oder weiterarbeiten.';play.textContent='▶ Erneut abspielen';bar.value=bar.max;}
 function update(){if(!ready||disposed||v.seeking)return;bar.value=Math.max(0,Math.min(end-start,v.currentTime-start));if(v.currentTime>=end-.06)stopAtEnd();}
 function launch(){if(!ready||disposed)return;if(finished||v.currentTime<start-.1||v.currentTime>=end-.1){finished=false;v.currentTime=start;bar.value=0}status.textContent='';let p=v.play();if(p&&p.catch)p.catch(()=>{if(!disposed){status.textContent='Tippe auf Abspielen, um das Video zu starten.';play.textContent='▶ Abspielen';}})}
 function load(i){
   const c=clips[i];version++;ready=false;finished=false;v.pause();start=c[0];end=c[1];
   $('#cliptitle').textContent=c[2];bar.max=end-start;bar.value=0;play.disabled=again.disabled=true;play.textContent='▶ Abspielen';status.textContent='Video wird geladen.';
   document.querySelectorAll('.clip-choice').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   const current=version;
   v.onloadedmetadata=()=>{if(disposed||current!==version)return;end=Math.min(end,v.duration||end);v.currentTime=start;ready=true;play.disabled=again.disabled=false;status.textContent='Tippe auf Abspielen.';};
   v.onerror=()=>{if(!disposed){ready=false;play.disabled=again.disabled=true;status.textContent='Das Video konnte nicht geladen werden. Schließe die Hilfe und versuche es erneut.';}};
   // Media fragment is a second boundary; JS handles browsers that ignore the end time.
   v.src=TECH.video.split('#')[0]+'#t='+start+','+end;v.load();
 }
 v.addEventListener('timeupdate',update);
 v.addEventListener('seeking',()=>{if(!ready||disposed)return;if(v.currentTime<start-.1)v.currentTime=start;else if(v.currentTime>end+.1){v.pause();v.currentTime=end;stopAtEnd();}});
 v.addEventListener('ended',stopAtEnd);
 v.addEventListener('pause',()=>{if(!disposed&&!finished){play.textContent='▶ Abspielen';if(ready&&v.currentTime>=end-.12)stopAtEnd();}});
 v.addEventListener('play',()=>{if(!disposed){play.textContent='❚❚ Pause';status.textContent='';}});
 play.onclick=()=>{if(v.paused||finished)launch();else v.pause();};
 again.onclick=()=>{if(!ready)return;finished=false;v.currentTime=start;bar.value=0;launch();};
 const close=()=>{disposed=true;clearInterval(timer);v.pause();v.removeAttribute('src');v.load();document.removeEventListener('keydown',key);$('#modal').innerHTML='';$('#stepvideo')?.focus();};
 const key=e=>{if(e.key==='Escape')close();};
 document.addEventListener('keydown',key);
 // Extra guard for sparse timeupdate events; stops even on slower iPads.
 const timer=setInterval(update,80);
 act('close',close);act('clipback',close);
 document.querySelectorAll('.clip-choice').forEach(b=>b.onclick=()=>load(Number(b.dataset.clip)));
 load(0);
}

const drawTasks=[['Zeichne die Körperkanten.','Vervollständige die Körperkanten von der Ecke unten links und der Ecke oben rechts aus mit geraden, kräftigen Bleistiftlinien. Die Bohrungen sind schon eingezeichnet.'],['Zeichne die Maßhilfslinien.','Ergänze die noch fehlenden Maßhilfslinien von den Körperkanten und Bohrungsmittelpunkten nach außen. Bereits vorgedruckte Linien musst du nicht erneut zeichnen. Orientiere dich an der Abbildung.'],['Zeichne die Maßlinien.','Verbinde die Maßhilfslinien mit dünnen Linien parallel zur jeweiligen gemessenen Strecke. Beginne mit den kürzeren Maßlinien nahe am Werkstück.'],['Ergänze die Maßpfeile.','Zeichne kleine Pfeile an beiden Enden jeder Maßlinie. Die Spitzen zeigen auf die Maßhilfslinien.']];
const checks=["1. Sichtbare Körperkanten: breite Volllinien.","2. Bohrungen und Mittellinien: Die Bohrungen sind eingezeichnet, die Mittellinien sind schmale Strichpunktlinien.","3. Maßhilfslinien: schmale Volllinien mit 2 mm Überstand.","4. Maßlinien: 10 mm Abstand zur Körperkante und 7 mm Abstand zwischen den Maßlinien.","5. Maßpfeile: spitz, ausgefüllt und gleich groß.","6. Maßzahlen: mittig und von unten oder rechts lesbar.","7. Bohrungsangaben: Anzahl, Durchmesser und Tiefe sind angegeben."];
function back(){if(s.blocked){alert('Besprich zuerst deine Messung mit der Lehrkraft.');return}let p=s.page;if(p==='video')return;if(p==='worksheet')go('video');else if(p==='choose')go('worksheet');else if(p==='collect')go('choose');else if(p==='draw'){let min=s.level===3?0:s.level===2?1:2;if(s.stage>min){s.stage--;go('draw')}else go('collect')}else if(p==='measure'){if(s.mi>0){s.mi--;go('measure')}else{s.stage=3;go('draw')}}else if(p==='self'){s.mi=7;go('measure')}else if(p==='partner')go('self');else if(p==='solution')go('partner');else if(p==='end')go('solution');else if(p==='bonus')go('end');else if(p==='crossword')go('bonus')}
function switchLevel(){if(s.blocked){alert('Besprich zuerst deine Messung mit der Lehrkraft.');return}modal('<h2>Schwierigkeit wechseln</h2><p>Hole die neue Vorlage und übertrage bereits erledigte Zeichenschritte. Richtige Messwerte bleiben gespeichert.</p>'+[1,2,3].map(l=>`<button class="secondary switch-choice" data-l="${l}" style="width:100%;margin:6px 0">${'★'.repeat(l)} ${names[l]}</button>`).join(''));document.querySelectorAll('.switch-choice').forEach(b=>b.onclick=()=>{let l=+b.dataset.l;if(l===s.level){$('#modal').innerHTML='';return}let old=s.page;s.level=l;$('#modal').innerHTML='';s.resume=old;go('collect')})}

/* Navigation ausschließlich im bereits authentifizierten Lehrkraft-Testmodus. */
function testContentsGroups(){
 return [
 ['Einstieg',[['video','Erklärvideo'],['worksheet','Arbeitsblatt'],['choose','Schwierigkeit auswählen'],['collect','Zeichenvorlage holen']]],
 ['Zeichenschritte',drawTasks.map(([title],i)=>['draw:'+i,title.replace(/\.$/,'')])],
 ['Maßkontrolle',M.map((m,i)=>['measure:'+i,m.label])],
 ['Kontrolle und Abschluss',[['self','Kontrolliere deine Zeichnung'],['partner','Partnerkontrolle'],['solution','Musterlösung'],['end','Abschlussseite'],['bonus','Zusatzaufgabe: Qualitätskontrolle'],...Object.entries(quizNames).map(([q,n])=>['quiz:'+q,'Qualitätskontrolle: '+n]),['crossword','Kreuzworträtsel']]]
 ];
}
function testContentsBar(){return '';}
function enableTestMenu(){
 if(!test)return;
 const b=document.getElementById('testcontents');
 if(b){b.hidden=false;b.onclick=showTestContents;}
}
function testJump(target,level){
 if(!test||!s)return false;
 const valid=testContentsGroups().flatMap(g=>g[1]).some(([id])=>id===target);
 if(!valid)return false;
 const [page,detail]=target.split(':');
 let l=[1,2,3].includes(level)?level:(s.level||3);
 // Frühere Zeichenschritte, die bei leichteren Vorlagen vorgedruckt sind, benötigen eine passende Stufe.
 if(page==='draw'){let stage=Number(detail);l=Math.max(l,stage===0?3:stage===1?2:1);s.stage=stage;}
 if(page==='measure'){s.mi=Number(detail);for(const m of M.slice(s.mi)){delete s.values[m.id];if(s.approximateMeasures)delete s.approximateMeasures[m.id];if(s.toleranceAcknowledged)delete s.toleranceAcknowledged[m.id];}}
 s.level=l;s.blocked=false;s.help=false;s.attempts=0;s.watched=true;delete s.resume;
 $('#modal').innerHTML='';
 if(page==='quiz'){go('bonus');showQuiz(Number(detail));}
 else go(page);
 return true;
}
function showTestContents(){
 if(!test||!s)return;
 const current=s.page==='draw'?'draw:'+s.stage:s.page==='measure'?'measure:'+s.mi:s.page;
 modal('<h2>Inhaltsverzeichnis – Testmodus</h2><p>Springe direkt zu einem Abschnitt. Deine Auswahl verändert keine Schülerdaten.</p>'+
 '<label>Schwierigkeitsstufe für den Test<select id="testlevel" style="margin-bottom:12px">'+[1,2,3].map(l=>'<option value="'+l+'" '+(l===(s.level||3)?'selected':'')+'>'+esc(names[l])+'</option>').join('')+'</select></label>'+
 '<p class="muted">Bei einem früheren Zeichenschritt wird bei Bedarf automatisch eine passende schwierigere Vorlage gewählt.</p>'+
 testContentsGroups().map(([name,items])=>'<h3 style="margin-top:20px">'+esc(name)+'</h3><div class="stack">'+items.map(([id,label])=>'<button type="button" class="secondary test-jump" data-target="'+esc(id)+'" '+(id===current?'aria-current="page" style="border-color:var(--gold);justify-content:flex-start"':'style="justify-content:flex-start"')+'>'+esc(label)+(id===current?' · Aktuell':'')+'</button>').join('')+'</div>').join(''));
 document.querySelectorAll('.test-jump').forEach(b=>b.onclick=()=>testJump(b.dataset.target,Number($('#testlevel').value)));
}

function render(){if(!s)return login();let h='',p=s.page;let progress=`<div class="row spread"><small>Dein Fortschritt · ${esc(stepName())}</small><small>${percent()} % ${s.level?'· '+names[s.level]:''}</small></div><div class="progress"><div style="width:${percent()}%"></div></div>`;if(p==='video'){h=header('Erklärvideo','Schau dir das Video vollständig an. Danach wird der nächste Schritt freigeschaltet.');h+=TECH.introVideo?`<video id="video" controls playsinline preload="metadata" src="${esc(TECH.introVideo)}"></video>`:'<p class="notice">Das Erklärvideo ist noch nicht verfügbar. Der reguläre Schülerdurchlauf bleibt hier gesperrt.</p>';h+=`<button id="next" ${!s.watched&&!test?'disabled':''}>Weiter zum Arbeitsblatt</button>`}
else if(p==='worksheet'){h=header('Arbeitsblatt zum Video','Bearbeite dein Arbeitsblatt und vergleiche deine Antworten mit dem Lösungsblatt im Klassenzimmer. Wenn du fertig bist, gehe selbstständig weiter.');h+=`<button id="next" type="button">Arbeitsblatt ausgefüllt und kontrolliert</button>`}
else if(p==='choose'){h=header('Wähle deine Schwierigkeit','Entscheide selbst, wie viel Unterstützung du beim Zeichnen möchtest.');h+='<div class="cards">'+[1,2,3].map(l=>`<button class="card choice" data-l="${l}"><span class="stars">${'★'.repeat(l)}</span><strong>${names[l]}</strong><span>${['','Maßlinien, Maßpfeile und Maßzahlen ergänzen','Fehlende Maßhilfslinien, Maßlinien, Pfeile und Zahlen ergänzen','Körperkanten und gesamte Bemaßung selbst zeichnen'][l]}</span></button>`).join('')+'</div>'}
else if(p==='collect'){h=header('Hole deine Zeichenvorlage','Hole das Arbeitsblatt mit deiner gewählten Sternzahl. Drehe das Blatt beim Zeichnen so, dass die Holzleiste waagerecht liegt. Du benötigst eine Holzleiste, einen Bleistift, ein Lineal und ein Geodreieck.');h+=diagram(drawing({level:s.level,stage:-1}))+`<p><strong>${'★'.repeat(s.level)} ${names[s.level]}</strong> · <a href="material/${names[s.level]}.pdf" target="_blank">Zeichenvorlage ansehen</a></p>`;if(s.resume)h+='<p class="notice">Übertrage bereits erledigte Schritte auf das neue Blatt. Bei einer schwereren Vorlage vervollständigst du auch fehlende Linien.</p>';h+=next('Ich habe die richtige Vorlage')}
else if(p==='draw'){let [title,desc]=drawTasks[s.stage];h=header(title,desc)+diagram(drawing({level:s.level,stage:s.stage,focus:['body','ext','line','arrows'][s.stage]}))+'<p class="muted">Blau: Das zeichnest du jetzt. Verwende auf dem Papier Bleistift.</p>'+next()}
else if(p==='measure'){let m=M[s.mi];h=header(m.label,m.task+' Trage dein gemessenes Maß in Millimetern ein.');h+=diagram(drawing({focus:m.id,values:visibleMeasurementValues()}));if(s.blocked)h+=`<p class="notice error">Du hast dreimal falsch gemessen. Besprich die Messung mit deiner Lehrkraft.</p><button id="unblock">Ich habe mit meiner Lehrkraft gesprochen</button>`;else if(s.values[m.id]!==undefined||test&&feedback==='skip'){h+=`<p class="success">${test&&s.values[m.id]===undefined?'Testmodus': 'Richtig gemessen!'} Trage ${m.id==='dia'?'4 × Ø '+(s.values[m.id]??m.n):(s.values[m.id]??m.n)} in deine Zeichnung ein. ${m.id==='height'||m.id==='center'?'Schreibe die senkrechte Maßzahl von rechts lesbar.':''}</p>`+next('Maß eingetragen →')+(test?'<button type="button" class="secondary" id="retrymeasure">Test: Maß erneut eingeben</button>':'')}else h+=`<form id="measureform"><label>Dein Messwert <div class="row"><input class="measure-input" id="value" inputmode="decimal" autocomplete="off" required placeholder="?"> mm</div></label><div class="feedback error" role="status">${esc(feedback)}</div><button>Maß überprüfen</button></form><small>Fehlversuche: ${s.attempts} / 3</small>${test?'<button class="secondary" id="skip">Test: Maß überspringen</button>':''}`}
else if(p==='self'){h=header('Kontrolliere deine Zeichnung','Hole dir von vorne das Arbeitsblatt und kontrolliere damit deine technische Zeichnung.')+'<figure style="margin:18px auto;max-width:620px"><img id="selfchecksheet" src="material/checkliste.png" alt="Checkliste: Technisches Zeichnen – Schritt für Schritt" width="1055" height="1491" style="display:block;width:100%;height:auto;border-radius:10px;background:white" onerror="this.hidden=true;document.getElementById(\'selfcheckfallback\').hidden=false"><p id="selfcheckfallback" class="muted" hidden>Verwende das ausgedruckte Arbeitsblatt zur Kontrolle.</p></figure>'+next('Weiter zur Partnerkontrolle')}
else if(p==='partner'){h=header('Partnerkontrolle','Tausche deine Zeichnung mit einem Partner. Vergleicht alle Maße, Linien und Symbole. Korrigiert Fehler gemeinsam.')+next('Partnerkontrolle abgeschlossen')}
else if(p==='solution'){h=header('Vergleiche mit der Lösung','Vergleiche deine Zeichnung mit der vollständigen Musterlösung. Verbessere noch vorhandene Fehler.')+diagram(drawing({solution:true}))+next('Zeichnung kontrolliert')}
else if(p==='bonus'){h=header('Qualitätskontrolle','Dein Werkstattauftrag ist abgeschlossen. Wähle eine Zusatzaufgabe und finde die Fehler.')+`<div class="cards">${Object.keys(quizNames).map(Number).map(i=>`<button class="card quiz" data-q="${i}"><span class="stars">${'★'.repeat(i)}</span><strong>${esc(quizNames[i])}</strong><span>${s.quizzes[i]?.length||0} von ${quizData[i].filter(z=>z.good!==undefined).length} Fehlern gefunden</span></button>`).join('')}</div>`+next('Weiter zum Kreuzworträtsel')}
else if(p==='crossword'){h=header('Kreuzworträtsel – Technisches Zeichnen','Wiederhole die Fachbegriffe aus dieser Stunde. Du kannst dein Rätsel jederzeit speichern und auf Papier weiterbearbeiten.')+crosswordMarkup()+next('Zurück zur Urkunde')}
else if(p==='end'){h=header('Werkstattauftrag abgeschlossen!','Sehr gut! Du hast deine erste technische Zeichnung angefertigt und kontrolliert.') +certificateMarkup()+'<h2 style="margin-top:24px">Freiwillige Zusatzaufgaben</h2><p>Wenn du noch Zeit hast, kannst du weiter üben.</p><div class="toolbar"><button type="button" id="bonusagain">Weiter zu den Zusatzaufgaben →</button><button type="button" class="secondary" id="crosswordagain">Zum Kreuzworträtsel</button></div>'}
app.innerHTML=progress+`<section class="panel">${h}</section>`+toolBar()+(p==='worksheet'?`<div id="wordbank" class="notice" hidden style="margin-top:12px"><h2>Wort- und Zahlenhilfe</h2><p>Diese zehn Wörter und Zahlen gehören in die Lücken. Ordne sie selbst richtig zu. Verwende jeden Eintrag einmal.</p><div class="row" style="gap:8px;flex-wrap:wrap">${["7","oberhalb","Durchmesser","2","Maßhilfslinien","rechts","10","ausgefüllt","Maßbezugskante","Millimeter"].map(w=>'<span style="display:inline-block;border:1px solid #637787;border-radius:8px;padding:8px 12px;background:#1e2d39;font-weight:650">'+esc(w)+'</span>').join('')}</div></div>`:'')+(stepClips().length?`<div class="toolbar" aria-label="Videohilfe">${stepVideoButton()}</div>`:'');enableTestMenu();act('symbolswords',showCombinedHelp);act('wordhelp',()=>{let b=$('#wordhelp'),w=$('#wordbank');w.hidden=!w.hidden;b.setAttribute('aria-expanded',String(!w.hidden));b.textContent='Hilfestellung Lückentext'});act('stepvideo',openStepVideo);act('switch',switchLevel);act('back',back);act('reset',()=>{if(test){location.href='lehrkraft.html';return}if(confirm('Möchtest du wirklich neu starten? Dein lokaler Fortschritt wird gelöscht.')){setStore(KEY,null);s=null;location.reload()}});
act('next',()=>{if(p==='video')showWorksheetNotice();if(p==='worksheet')go('choose');if(p==='collect'){if(s.resume){delete s.resume;startDraw()}else startDraw()}if(p==='draw'){s.stage++;if(s.stage>=4)go('measure');else go('draw')}if(p==='measure'){s.attempts=0;s.mi++;if(s.mi>=M.length){s.mi=M.length-1;go('self')}else go('measure')}if(p==='self')showPartnerNotice();if(p==='partner'){s.partner=true;go('solution')}if(p==='solution')go('end');if(p==='bonus')go('crossword');if(p==='crossword')go('end')});
document.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{s.level=+b.dataset.l;go('collect')});document.querySelectorAll('.quiz').forEach(b=>b.onclick=()=>showQuiz(+b.dataset.q));act('bonusagain',()=>go('bonus'));act('crosswordagain',()=>go('crossword'));if(p==='crossword')initCrossword();if(p==='end')initCertificate();
if(p==='video'&&TECH.introVideo){let v=$('#video');let capture=()=>{let a=[...(s.videoRanges||[])];for(let i=0;i<v.played.length;i++)a.push([v.played.start(i),v.played.end(i)]);a.sort((x,y)=>x[0]-y[0]);let merged=[];for(let r of a){let last=merged[merged.length-1];if(last&&r[0]<=last[1]+.02)last[1]=Math.max(last[1],r[1]);else merged.push(r.slice())}s.videoRanges=merged;if(!test)setStore(KEY,s);return merged.reduce((a,r)=>a+r[1]-r[0],0)};v.addEventListener('pause',capture);v.addEventListener('timeupdate',capture);v.addEventListener('ended',()=>{if(capture()>=v.duration-.25){s.watched=true;s.introVersion=TECH.introVersion;persist();$('#next').disabled=false}else alert('Bitte schaue auch die übersprungenen Abschnitte an.');});v.addEventListener('ratechange',()=>{if(v.playbackRate>1)v.playbackRate=1})}
if(p==='measure'&&$('#measureform'))$('#measureform').onsubmit=e=>{e.preventDefault();let val=$('#value').value.trim().replace(',','.');if(!/^\d+(\.\d+)?$/.test(val)){feedback='Gib bitte nur eine Zahl ein.';render();return}let m=M[s.mi];const withinTolerance=Math.abs(Number(val)-m.n)<=1;if(withinTolerance){s.values[m.id]=m.n;s.approximateMeasures??={};s.approximateMeasures[m.id]=Number(val)!==m.n;s.toleranceAcknowledged??={};s.toleranceAcknowledged[m.id]=Number(val)===m.n;s.attempts=0;s.blocked=false;s.help=false;feedback=''}else{ s.attempts++;feedback='Das Maß stimmt noch nicht. Miss erneut.';if(s.attempts>=3){s.blocked=true;s.help=true}}persist();render()};act('unblock',()=>{s.attempts=0;s.blocked=false;s.help=false;persist();render()});act('skip',()=>{if(!test)return;const id=M[s.mi].id;s.values[id]=M[s.mi].n;s.approximateMeasures??={};s.approximateMeasures[id]=false;render()});act('retrymeasure',()=>{if(!test)return;const id=M[s.mi].id;delete s.values[id];if(s.approximateMeasures)delete s.approximateMeasures[id];if(s.toleranceAcknowledged)delete s.toleranceAcknowledged[id];s.attempts=0;s.blocked=false;feedback='';render()});if(p==='measure')showToleranceNotice(M[s.mi]);}

const quizNames={"1":"Bohrplatte","2":"Stufenstück","3":"Platte mit zwei Bohrungen","4":"Winkelplatte","5":"Befestigungsplatte mit drei Bohrungen"};
const quizData={"1":[{"id":"wide","x":62,"y":19,"w":176,"h":25,"label":"Obere Maßlinie","opts":["Die Maßlinie ist zu dick.","Die Maßzahl braucht ein mm.","Die Maßpfeile sind zu klein."],"good":0},{"id":"diameter","x":184,"y":164,"w":76,"h":30,"label":"Bohrungsangabe","opts":["Die Maßzahl steht zu weit oben.","Das Durchmesserzeichen fehlt.","Die Körperkante muss dünner sein."],"good":1},{"id":"height","x":256,"y":62,"w":34,"h":96,"label":"Senkrechte Bemaßung"},{"id":"edge","x":54,"y":83,"w":29,"h":60,"label":"Linke Körperkante"},{"id":"hole","x":125,"y":85,"w":50,"h":50,"label":"Bohrung und Mittellinien"}],"2":[{"id":"arrow","x":55,"y":32,"w":119,"h":29,"label":"Obere Maßlinie","opts":["Die Maßzahl ist zu groß.","Ein Maßpfeil fehlt.","Die Maßhilfslinien sind zu dick."],"good":1},{"id":"unit","x":56,"y":188,"w":196,"h":29,"label":"Untere Maßzahl","opts":["Bei der Maßzahl darf die Einheit mm nicht stehen.","Die Maßzahl muss senkrecht stehen.","Die Körperkante ist zu dick."],"good":0},{"id":"leftheight","x":25,"y":65,"w":28,"h":117,"label":"Linke Bemaßung"},{"id":"stepheight","x":254,"y":60,"w":45,"h":57,"label":"Rechte Bemaßung"},{"id":"step","x":153,"y":96,"w":98,"h":33,"label":"Stufe des Werkstücks"},{"id":"bottomedge","x":85,"y":164,"w":138,"h":25,"label":"Untere Körperkante"}],"3":[{"id":"number","x":148,"y":37,"w":25,"h":17,"label":"Gesamtlänge","opts":["Die Maßzahl steht unter statt über der Maßlinie.","Die Maßpfeile fehlen.","Die Maßzahl braucht ein mm."],"good":0},{"id":"edge","x":53,"y":104,"w":30,"h":54,"label":"Linke Körperkante","opts":["Die sichtbare Körperkante muss eine breite durchgezogene Linie sein.","Die Körperkante muss eine dünne Linie sein.","Die Linie ist eine richtige Mittellinie."],"good":0},{"id":"centerlines","x":91,"y":110,"w":39,"h":39,"label":"Erste Bohrung","opts":["Die Bohrung ist zu klein.","Die Mittellinien fehlen.","Das Durchmesserzeichen ist falsch."],"good":1},{"id":"position2","x":124,"y":45,"w":23,"h":20,"label":"Zweite Bohrungsposition"},{"id":"position1","x":61,"y":67,"w":59,"h":15,"label":"Erste Bohrungsposition"},{"id":"height","x":277,"y":84,"w":38,"h":91,"label":"Gesamthöhe"},{"id":"otherhole","x":189,"y":109,"w":42,"h":42,"label":"Zweite Bohrung"},{"id":"dia","x":225,"y":197,"w":88,"h":25,"label":"Bohrungsangabe"},{"id":"centerheight","x":258,"y":133,"w":19,"h":42,"label":"Höhe der Bohrungsmitte"}],"4":[{"id":"extension","x":137,"y":47,"w":19,"h":29,"label":"Rechte Maßhilfslinie oben","opts":["Die Maßhilfslinie muss dick sein.","Die Maßhilfslinie ragt nicht über die Maßlinie hinaus.","Die Maßlinie muss gestrichelt sein."],"good":1},{"id":"orientation","x":16,"y":106,"w":26,"h":43,"label":"Linke Maßzahl","opts":["Die senkrechte Maßzahl muss von rechts lesbar sein.","Die Maßzahl braucht die Einheit mm.","Die Höhe muss als Durchmesser angegeben werden."],"good":0},{"id":"hollowarrow","x":233,"y":190,"w":20,"h":16,"label":"Rechter Maßpfeil unten","opts":["Der Maßpfeil ist zu lang.","Die Maßhilfslinie muss dick sein.","Der Maßpfeil ist nicht ausgefüllt."],"good":2},{"id":"offsetnumber","x":174,"y":201,"w":30,"h":12,"label":"Maßzahl der Gesamtlänge","opts":["Die Maßzahl muss mittig über der Maßlinie stehen.","Die Maßzahl ist zu klein.","Die Maßlinie muss dicker sein."],"good":0},{"id":"topnumber","x":88,"y":44,"w":32,"h":14,"label":"Obere Maßzahl"},{"id":"step","x":132,"y":83,"w":27,"h":30,"label":"Senkrechte Stufenkante"},{"id":"hole","x":185,"y":129,"w":40,"h":40,"label":"Bohrung und Mittellinien"},{"id":"diameter","x":224,"y":84,"w":38,"h":19,"label":"Durchmesserangabe"},{"id":"heightlower","x":253,"y":143,"w":20,"h":40,"label":"Höhe der Bohrungsmitte"},{"id":"rightheight","x":274,"y":116,"w":29,"h":69,"label":"Höhe des unteren Schenkels"},{"id":"bottomedge","x":94,"y":170,"w":72,"h":17,"label":"Untere Körperkante"},{"id":"leftedge","x":55,"y":82,"w":20,"h":50,"label":"Linke Körperkante"}],"5":[{"id":"dashed","x":57,"y":22,"w":207,"h":14,"label":"Oberste Maßlinie","opts":["Die Maßlinie muss eine schmale Volllinie sein.","Die Maßlinie muss als breite Volllinie gezeichnet werden.","Die Maßzahl darf nicht über der Linie stehen."],"good":0},{"id":"arrowmissing","x":207,"y":35,"w":23,"h":15,"label":"Rechtes Ende der zweiten Maßlinie","opts":["Die Maßzahl muss senkrecht stehen.","Ein Maßpfeil fehlt.","Die Maßlinie muss gestrichelt sein."],"good":1},{"id":"unit","x":91,"y":44,"w":44,"h":13,"label":"Maßzahl zur mittleren Bohrung","opts":["Die Zahl muss unter der Linie stehen.","Die Maßzahl muss größer sein.","Die Einheit mm darf bei der Maßzahl nicht stehen."],"good":2},{"id":"solidcenter","x":139,"y":139,"w":42,"h":42,"label":"Mittlere Bohrung","opts":["Die Mittellinien müssen schmale Strichpunktlinien sein.","Die Mittellinien müssen breite Volllinien sein.","Die Bohrung muss eckig sein."],"good":0},{"id":"rightorientation","x":298,"y":115,"w":20,"h":48,"label":"Maßzahl der Gesamthöhe","opts":["Die Maßzahl muss von links lesbar sein.","Die Maßzahl muss von rechts lesbar sein.","Die Maßzahl muss mit Ø beginnen."],"good":1},{"id":"firstposition","x":65,"y":59,"w":32,"h":18,"label":"Maß zur ersten Bohrungsmitte"},{"id":"thirdposition","x":125,"y":31,"w":34,"h":14,"label":"Maß zur dritten Bohrungsmitte"},{"id":"firsthole","x":84,"y":104,"w":32,"h":32,"label":"Erste Bohrung"},{"id":"thirdhole","x":204,"y":104,"w":32,"h":32,"label":"Dritte Bohrung"},{"id":"heightmiddle","x":268,"y":158,"w":20,"h":35,"label":"Höhe der mittleren Bohrungsmitte"},{"id":"heightupper","x":288,"y":120,"w":10,"h":75,"label":"Höhe der oberen Bohrungsmitten"},{"id":"firstdia","x":76,"y":206,"w":60,"h":20,"label":"Durchmesserangabe der äußeren Bohrungen"},{"id":"middledia","x":183,"y":221,"w":51,"h":21,"label":"Durchmesserangabe der mittleren Bohrung"},{"id":"edge","x":54,"y":137,"w":19,"h":44,"label":"Linke Körperkante"},{"id":"bottom","x":191,"y":183,"w":63,"h":14,"label":"Untere Körperkante"}]};
function qualityDrawing(q,found=[]){
 const ink='#18252e', H=q>=4?260:q===2?235:240;
 let parts=['<svg class="quality-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 '+H+'" role="group" aria-label="Technische Zeichnung zur Fehlersuche">'];
 const line=(x,y,X,Y,w=.55,dash='')=>parts.push('<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+ink+'" stroke-width="'+w+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>');
 const path=(d,w=1.65,dash='')=>parts.push('<path d="'+d+'" stroke="'+ink+'" stroke-width="'+w+'" fill="none" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>');
 const text=(x,y,t,angle=0)=>parts.push('<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="7.5" fill="'+ink+'" '+(angle?'transform="rotate('+angle+' '+x+' '+y+')"':'')+'>'+esc(t)+'</text>');
 const arrow=(x,y,dx,dy)=>{const ex=x+dx*5,ey=y+dy*5,nx=-dy*1.35,ny=dx*1.35;parts.push('<path d="M'+x+' '+y+' L'+(ex+nx)+' '+(ey+ny)+' L'+(ex-nx)+' '+(ey-ny)+' Z" fill="'+ink+'"/>')};
 const horizontal=(x,X,y,t,{thick=false,noRight=false,below=false}={})=>{line(x,y,X,y,thick?2.3:.55);arrow(x,y,1,0);if(!noRight)arrow(X,y,-1,0);text((x+X)/2,below?y+10:y-4,t)};
 const vertical=(x,y,Y,t,side=-1)=>{line(x,y,x,Y);arrow(x,y,0,1);arrow(x,Y,0,-1);text(x+side*4,(y+Y)/2,t,-90)};
 const hole=(x,y,r,center=true)=>{parts.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+ink+'" stroke-width="1.5"/>');if(center){line(x-r-5,y,x+r+5,y,.5,'7 2 1 2');line(x,y-r-5,x,y+r+5,.5,'7 2 1 2')}};
 if(q===1){
   path('M70 70 H230 V150 H70 Z');hole(150,110,16);
   line(70,67,70,32);line(230,67,230,32);horizontal(70,230,36,'80',{thick:true});
   line(233,70,268,70);line(233,150,268,150);vertical(264,70,150,'40');
   path('M161.3 121.3 L202 174 H246',.55);arrow(161.3,121.3,.586,.81);text(225,170,'16');
   line(150,91,150,46);horizontal(70,150,50,'40');
   line(169,110,254,110);vertical(250,110,150,'20');
 }else if(q===2){
   path('M64 70 H164 V110 H244 V180 H64 Z');
   line(64,67,64,46);line(164,67,164,46);horizontal(64,164,50,'50',{noRight:true});
   line(64,183,64,204);line(244,183,244,204);horizontal(64,244,200,'90 mm');
   line(61,70,40,70);line(61,180,40,180);vertical(44,70,180,'55');
   line(167,70,268,70);line(247,110,268,110);vertical(264,70,110,'20');
 }else if(q===3){
   path('M70 90 H250 V170 H70');path('M70 170 V90',1.65,'8 5');
   hole(110,130,14,false);hole(210,130,14,true);
   line(70,87,70,38);line(250,87,250,38);horizontal(70,250,42,'90',{below:true});
   line(210,111,210,52);horizontal(70,210,56,'70');
   line(110,111,110,66);horizontal(70,110,70,'20');
   line(253,90,288,90);line(253,170,288,170);vertical(284,90,170,'40');
   line(229,130,274,130);vertical(270,130,170,'20');
   path('M220 140 L244 208 H309',.55);arrow(220,140,.333,.943);text(276,204,'2 × Ø 14');
 }else if(q===4){
   path('M65 78 H145 V118 H245 V178 H65 Z');
   hole(205,148,12);
   // Obere Maßhilfslinie endet rechts fälschlich genau an der Maßlinie.
   line(65,75,65,54);line(145,75,145,58);horizontal(65,145,58,'40');
   // Linke Maßzahl steht fälschlich waagerecht.
   line(62,78,41,78);line(62,178,41,178);
   line(45,78,45,178);arrow(45,78,0,1);arrow(45,178,0,-1);text(30,128,'50');
   line(248,118,283,118);line(248,178,283,178);vertical(279,118,178,'30');
   line(222,148,269,148);vertical(265,148,178,'15');
   line(205,165,205,202);line(245,181,245,216);line(65,181,65,216);
   // Ein nicht ausgefüllter Maßpfeil und eine nicht mittige Maßzahl.
   line(205,198,245,198);arrow(205,198,1,0);path('M245 198 L240 196.65 L240 199.35 Z',.55);text(225,194,'20');
   line(65,212,245,212);arrow(65,212,1,0);arrow(245,212,-1,0);text(189,208,'90');
   path('M213.5 139.5 L234 98 H262',.55);arrow(213.5,139.5,.443,-.896);text(248,94,'Ø 12');
 }else if(q===5){
   path('M60 90 H260 V190 H60 Z');
   hole(100,120,10);hole(220,120,10);hole(160,160,16,false);
   // Falsche Volllinien an der Bohrungsmitte.
   line(139,160,181,160,.5);line(160,139,160,181,.5);
   line(60,87,60,24);line(260,87,260,24);
   // Falsche gestrichelte Maßlinie für die Gesamtlänge.
   line(60,28,260,28,.55,'5 3');arrow(60,28,1,0);arrow(260,28,-1,0);text(160,24,'100');
   line(220,105,220,38);horizontal(60,220,42,'80',{noRight:true});
   line(160,139,160,52);horizontal(60,160,56,'50 mm');
   line(100,105,100,66);horizontal(60,100,70,'20');
   line(263,90,312,90);line(263,190,312,190);
   // Maßzahl ist von links statt von rechts lesbar.
   line(308,90,308,190);arrow(308,90,0,1);arrow(308,190,0,-1);text(304,140,'50',90);
   line(235,120,298,120);vertical(294,120,190,'35');
   line(181,160,284,160);vertical(280,160,190,'15');
   path('M95 128.66 L83 216 H137',.55);arrow(95,128.66,-.136,.991);text(110,212,'2 × Ø 10');
   path('M168 173.86 L190 232 H242',.55);arrow(168,173.86,.354,.935);text(216,228,'Ø 16');
 }
 const zones=quizData[q];
 for(let i=0;i<zones.length;i++){const z=zones[i],done=found.includes(z.id);parts.push('<rect class="quality-zone'+(done?' solved':'')+'" data-quality-zone="'+i+'" x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.h+'" rx="2" tabindex="0" role="button" aria-label="Zeichnungsbereich '+(i+1)+'"/>')}
 return parts.join('')+'</svg>';
}
function showQuiz(q,message=''){
 const z=quizData[q],found=s.quizzes[q]||[],total=z.filter(a=>a.good!==undefined).length;

 const overlay=$('#modal');
 overlay.innerHTML='<div class="overlay quality-fullscreen"><section class="quality-fullscreen-page" role="dialog" aria-modal="true" aria-labelledby="qualitytitle">'+
 '<div class="quality-top"><div><h2 id="qualitytitle">Qualitätskontrolle '+q+' – '+esc(quizNames[q])+'</h2><strong class="quality-count">'+found.length+' / '+total+' Fehler gefunden</strong></div><button type="button" class="secondary" id="quizexit">← Zurück zur Auswahl</button></div>'+
 '<p class="quality-instruction">Tippe auf die Stelle, an der du einen Fehler vermutest. Wähle anschließend die passende Erklärung.</p>'+
 '<div class="diagram quality-diagram" id="qualitypicture">'+qualityDrawing(q,found)+'</div>'+
 '<div class="quality-bottom"><div id="question" aria-live="polite">'+(message?'<p>'+esc(message)+'</p>':'')+(found.length===total?'<p class="success">Alle Fehler gefunden! Gut gemacht.</p>':'')+'</div>'+
 '<details class="quality-terms"><summary>Symbole und schwierige Wörter</summary><div class="quality-terms-content">'+combinedHelp(glossaryPages.bonus)+'</div></details></div></section></div>';
 act('quizexit',()=>{overlay.innerHTML='';render();});
 const qa=$('#question');
 function select(i){
   const item=z[i];if(!item)return;
   if(found.includes(item.id)){qa.textContent='Diesen Fehler hast du schon erklärt.';return;}
   if(item.good===undefined){qa.textContent='Diese Stelle ist richtig. Suche weiter.';return;}
   qa.innerHTML='<p><strong>'+esc(item.label)+': Warum ist das falsch?</strong></p><div class="quality-answers">'+item.opts.map((o,j)=>'<button type="button" class="secondary quality-answer" data-answer="'+j+'" style="width:100%;margin-bottom:7px">'+esc(o)+'</button>') .join('')+'</div><p id="qfeedback" role="status"></p>';
   qa.querySelectorAll('.quality-answer').forEach(b=>b.onclick=()=>{if(+b.dataset.answer===item.good){s.quizzes[q]=[...found,item.id];persist();showQuiz(q,'Richtig! Du hast den Fehler erklärt.')}else $('#qfeedback').textContent='Noch nicht richtig. Überlege erneut.';});
 }
 document.querySelectorAll('[data-quality-zone]').forEach(el=>{
   el.onclick=e=>{e.stopPropagation();select(Number(el.dataset.qualityZone));};
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(Number(el.dataset.qualityZone));}};
 });
 act('qualitypicture',()=>{qa.textContent='Dort hast du keinen Fehler gefunden. Suche weiter.';});
}
function login(){s=fresh();conn(true);render();persist()}
async function begin(){if(new URLSearchParams(location.search).has('test')||location.pathname.endsWith('/testmodus.html')){try{await teacherAuth();test=true;s=fresh();s.watched=true;conn(true);render();return}catch{app.innerHTML='<p class="notice">Der Testmodus ist nur für angemeldete Lehrkräfte verfügbar. <a href="lehrkraft.html">Zur Anmeldung</a></p>';return}}
s=getStore(KEY);if(s&&Date.now()-s.created>=7*86400000){setStore(KEY,null);s=null}if(s){if(s.quizVersion!==2){s.quizzes={};s.quizVersion=2}if(s.checklistVersion!==2){s.done={};s.checklistVersion=2}if(s.introVersion!==TECH.introVersion){s.introVersion=TECH.introVersion;s.videoRanges=[];s.watched=false;if(s.page==='worksheet')s.page='video'}conn(true);render();persist();if(s.id||!validSession)return}else{s=fresh();conn(true);render();persist()}
if(validSession){try{let token=randomHex(32),who={code:sessionCode,token};let sessions=await rest('tech_sessions','select=id,created_at&code=eq.'+sessionCode,{student:who});if(!sessions.length)return;let alias='Gerät '+token.slice(0,6).toUpperCase();let rows=await rest('tech_progress','select=id',{method:'POST',student:who,body:{session_id:sessions[0].id,first_name:alias,token},prefer:'return=representation'});if(s){Object.assign(s,who,{id:rows[0].id,alias,created:Date.parse(sessions[0].created_at)});conn(true);persist()}}catch{if(s){conn(false);render()}}}}
begin();setInterval(()=>{if(s&&!test){if(Date.now()-s.created>=7*86400000){setStore(KEY,null);s=null;location.reload();return}if(s.id){if(connected)heartbeat();else persist()}}},15000);window.addEventListener('online',()=>persist());
