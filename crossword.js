'use strict';
const crosswordEntries=[[1,0,1,"v","MASSBEZUGSKANTE","Kante, an der du mit dem Messen beginnst."],[2,1,0,"h","MASSHILFSLINIE","Dünne Linie, die zeigt, wo ein Maß beginnt oder endet."],[3,3,1,"h","STRICHPUNKTLINIE","Linienart aus langen und kurzen Strichen; sie wird für Mittellinien verwendet."],[4,5,5,"h","WERKSTÜCK","Gegenstand, der bearbeitet oder gezeichnet wird."],[5,5,13,"v","KÖRPERKANTE","Sichtbarer Rand eines Gegenstands in der Zeichnung."],[6,6,3,"v","BEMASSUNG","Alle Linien, Pfeile und Zahlen, die die Größe eines Gegenstands angeben."],[7,7,9,"v","MASSPFEIL","Kleiner, spitzer und ausgefüllter Pfeil am Ende einer Maßlinie."],[8,7,15,"v","DURCHMESSER","Breite eines Kreises, gemessen genau durch seine Mitte."],[9,8,3,"h","MASSSTAB","Verhältnis zwischen der Größe der Zeichnung und der tatsächlichen Größe."],[10,9,11,"v","VOLLLINIE","Linie ohne Unterbrechungen."],[11,11,0,"h","MASSZAHL","Zahl, die die tatsächliche Größe in Millimetern angibt."],[12,13,5,"h","MITTELLINIE","Linie, die durch die Mitte einer Bohrung verläuft."],[13,15,5,"h","MASSLINIE","Dünne Linie zwischen zwei Maßhilfslinien."],[14,17,1,"h","BOHRUNGSTIEFE","Sie gibt an, wie weit ein Loch in den Gegenstand hineinreicht."]];

const crosswordCells={};
function crosswordKeys(e){return Array.from(e[4],(_,i)=>(e[1]+(e[3]==='v'?i:0))+':'+(e[2]+(e[3]==='h'?i:0)))}
crosswordEntries.forEach(e=>crosswordKeys(e).forEach((k,i)=>{
 const cell=crosswordCells[k]??={answer:e[4][i],words:[]};
 if(cell.answer!==e[4][i])throw Error('Kreuzworträtsel: ungültige Kreuzung');
 cell.words.push(e[0]);if(i===0)cell.number=e[0];
}));
let crosswordActive=0,crosswordPdfUrl='';
function crosswordValues(){return s.crossword??={};}
function crosswordMarkup(){
 const values=crosswordValues();
 let cells='';
 for(let r=0;r<18;r++)for(let c=0;c<17;c++){
  const k=r+':'+c,cell=crosswordCells[k];if(!cell)continue;
  cells+='<div class="cw-cell" style="grid-row:'+(r+1)+';grid-column:'+(c+1)+'">'+(cell.number?'<span class="cw-number">'+cell.number+'</span>':'')+'<input type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Zeile '+(r+1)+', Spalte '+(c+1)+'" data-cw="'+k+'" value="'+esc(values[k]||'')+'"></div>';
 }
 const clues=dir=>crosswordEntries.filter(e=>e[3]===dir).map(e=>'<button type="button" class="secondary cw-clue" data-cw-word="'+e[0]+'"><strong>'+e[0]+'.</strong> '+esc(e[5])+' <small>('+e[4].length+')</small></button>').join('');
 return '<p>Tippe auf eine Frage oder auf ein Kästchen und trage die Buchstaben ein. Schreibe ß als SS. Ä, Ö und Ü bleiben jeweils ein Buchstabe.</p>'+
 '<p class="muted" id="cwactive" aria-live="polite">Wähle eine Frage.</p><div class="cw-scroll"><div class="cw-grid">'+cells+'</div></div>'+
 '<div class="cw-clues"><div><h3>Waagerecht →</h3>'+clues('h')+'</div><div><h3>Senkrecht ↓</h3>'+clues('v')+'</div></div>'+
 '<div class="toolbar"><button type="button" id="cwcheck">Rätsel überprüfen</button><button type="button" class="secondary" id="cwsave">PDF speichern / teilen</button><button type="button" class="secondary" id="cwreset">Kreuzworträtsel neu starten</button></div>'+
 '<p id="cwstatus" role="status" class="muted"></p><a id="cwopen" class="button secondary" hidden target="_blank" rel="noopener">PDF öffnen</a>'+
 '<p class="muted">Du kannst auch ein unvollständiges Rätsel speichern. Auf dem iPad: Teilen → In Dateien sichern. Danach kannst du es ausdrucken und auf Papier weiter ausfüllen.</p>';
}
function initCrossword(){
 if(s.page!=='crossword')return;
 const inputs=new Map(Array.from(document.querySelectorAll('[data-cw]'),e=>[e.dataset.cw,e]));
 const clues=Array.from(document.querySelectorAll('[data-cw-word]'));
 const values=crosswordValues();
 const select=(n,key,focus=true)=>{
  const e=crosswordEntries.find(e=>e[0]===n);if(!e)return;crosswordActive=n;
  const keys=crosswordKeys(e);
  inputs.forEach((v,k)=>v.parentElement.classList.toggle('cw-selected',keys.includes(k)));
  clues.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.cwWord)===n)));
  $('#cwactive').textContent=e[0]+'. '+(e[3]==='h'?'Waagerecht: ':'Senkrecht: ')+e[5];
  if(focus){const el=inputs.get(key||keys.find(k=>!values[k])||keys[0]);el?.focus();el?.select();}
 };
 clues.forEach(b=>b.onclick=()=>select(Number(b.dataset.cwWord)));
 inputs.forEach((el,k)=>{
  const cell=crosswordCells[k];
  el.onfocus=()=>{if(!cell.words.includes(crosswordActive))select(cell.words[0],k,false);el.select();};
  el.onclick=()=>{if(!cell.words.includes(crosswordActive))select(cell.words[0],k,false);el.select();};
  el.oninput=()=>{
   const letters=el.value.toUpperCase().replace(/[^A-ZÄÖÜ]/g,'');
   const e=crosswordEntries.find(e=>e[0]===crosswordActive)||crosswordEntries.find(e=>e[0]===cell.words[0]);
   const keys=crosswordKeys(e);let at=keys.indexOf(k);
   if(!letters){delete values[k];el.value='';}
   else for(const letter of letters){if(at>=keys.length)break;const dest=keys[at++];values[dest]=letter;inputs.get(dest).value=letter;}
   el.value=values[k]||'';persist();
   $('#cwstatus').textContent='';
   if(letters&&keys[at]){inputs.get(keys[at]).focus();inputs.get(keys[at]).select();}
  };
  el.onkeydown=e=>{
   let nextKey;const [r,c]=k.split(':').map(Number);
   const offsets={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
   if(offsets[e.key]){const [dr,dc]=offsets[e.key];nextKey=(r+dr)+':'+(c+dc);const dir=dc?'h':'v';const entry=cell.words.map(n=>crosswordEntries.find(e=>e[0]===n)).find(e=>e[3]===dir);if(entry)select(entry[0],k,false);}
   if(e.key==='Backspace'&&!el.value){const entry=crosswordEntries.find(e=>e[0]===crosswordActive);if(entry){const keys=crosswordKeys(entry);nextKey=keys[keys.indexOf(k)-1];}}
   if(nextKey&&inputs.has(nextKey)){e.preventDefault();inputs.get(nextKey).focus();inputs.get(nextKey).select();}
  };
 });
 act('cwcheck',()=>{
  const solved=crosswordEntries.filter(e=>crosswordKeys(e).every((k,i)=>values[k]===e[4][i])).length;
  $('#cwstatus').textContent=solved===14?'Alles richtig! Du hast das Kreuzworträtsel gelöst.':solved+' von 14 Begriffen sind richtig. Du kannst weiterarbeiten oder deinen Stand speichern.';
 });
 act('cwreset',()=>{if(confirm('Willst du das Kreuzworträtsel wirklich neu starten?')){s.crossword={};crosswordActive=0;persist();render();}});
 act('cwsave',()=>saveCrosswordPdf(values));
 if(crosswordPdfUrl){URL.revokeObjectURL(crosswordPdfUrl);crosswordPdfUrl='';}
 const current=crosswordEntries.find(e=>e[0]===crosswordActive);if(current)select(current[0],null,false);
}
function crosswordPdf(values){
 // Self-contained A4 vector PDF, no network/font downloads; WinAnsi supports Ä, Ö, Ü and ß.
 const W=595.28,H=841.89,ops=[];
 const n=x=>Number(x.toFixed(2));
 const hex=t=>Array.from(t,c=>{const code=c.charCodeAt(0);return (code<=255?code:code===8211?150:code===8226?149:63).toString(16).padStart(2,'0')}).join('');
 const text=(x,y,t,size=10,bold=false)=>ops.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf 1 0 0 1 '+n(x)+' '+n(H-y)+' Tm <'+hex(t)+'> Tj ET');
 const line=(x,y,X,Y)=>ops.push(n(x)+' '+n(H-y)+' m '+n(X)+' '+n(H-Y)+' l S');
 const rect=(x,y,w,h)=>ops.push(n(x)+' '+n(H-y-h)+' '+n(w)+' '+n(h)+' re S');
 const wrap=(t,limit)=>{const a=[];let l='';for(const w of t.split(' ')){if(l&&l.length+w.length+1>limit){a.push(l);l=w}else l+=(l?' ':'')+w;}if(l)a.push(l);return a;};
 ops.push('0.15 0.36 0.47 rg 0 0 0 RG 0 819.21 595.28 22.68 re f','1 1 1 rg');
 text(42,15,'TECHNIK / KLASSE 7',10,true);ops.push('0.09 0.15 0.2 rg 0.09 0.15 0.2 RG');
 text(42,62,'Kreuzworträtsel',25,true);text(42,84,'Technisches Zeichnen - Regeln der Bemaßung',14,true);
 text(42,116,'Name: ________________________________',10);text(430,116,'Datum: _____________',10);
 text(42,143,'Löse das Rätsel. Schreibe ß als SS. Ä, Ö und Ü bleiben jeweils ein Buchstabe.',10);
 const cell=19.55908,x0=131.3858,y0=155.9055;
 ops.push('0.7 w');
 Object.entries(crosswordCells).sort().forEach(([key,c])=>{
  const [r,col]=key.split(':').map(Number),x=x0+col*cell,y=y0+r*cell;
  rect(x,y,cell,cell);
  if(c.number)text(x+1.6,y+6.2,String(c.number),6,true);
  const v=String(values[key]||'').toUpperCase();
  if(/^[A-ZÄÖÜ]$/.test(v)){
   const charWidth=v==='I'?3.1:v==='M'||v==='W'?10.5:8.2;
   text(x+(cell-charWidth)/2,y+15.2,v,12,true);
  }
 });
 for(const [dir,x,title] of [['h',42,'Waagerecht'],['v',309,'Senkrecht']]){
  let y=535;text(x,y,title,12,true);y+=18;
  for(const e of crosswordEntries.filter(e=>e[3]===dir)){
   text(x,y,e[0]+'.',9,true);
   const lines=wrap(e[5],47);for(const l of lines){text(x+23,y,l,9);y+=11.6;}y+=4;
  }
 }
 ops.push('0.6 w');line(42,808,553,808);text(42,823,'TECHNISCHES ZEICHNEN - Fachbegriffe wiederholen',9);
 const stream=ops.join('\n')+'\n';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const start=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
 return pdf;
}
async function saveCrosswordPdf(values){
 const status=$('#cwstatus'), filename='Kreuzwortraetsel_Technisches_Zeichnen.pdf';
 const blob=new Blob([crosswordPdf(values)],{type:'application/pdf'});
 if(crosswordPdfUrl)URL.revokeObjectURL(crosswordPdfUrl);
 crosswordPdfUrl=URL.createObjectURL(blob);
 const open=$('#cwopen');open.href=crosswordPdfUrl;open.hidden=false;
 try{
  if(typeof File==='function'&&navigator.share&&navigator.canShare){
   const file=new File([blob],filename,{type:'application/pdf'});
   if(navigator.canShare({files:[file]})){
    await navigator.share({files:[file],title:'Kreuzworträtsel – Technisches Zeichnen'});
    status.textContent='Du kannst das PDF über „In Dateien sichern“ auf dem iPad ablegen.';return;
   }
  }
 }catch(e){if(e.name==='AbortError'){status.textContent='Teilen abgebrochen. Du kannst das PDF erneut öffnen.';return;}}
 const a=document.createElement('a');a.href=crosswordPdfUrl;a.download=filename;document.body.appendChild(a);a.click();a.remove();
 status.textContent='Falls der Download nicht startet, tippe auf „PDF öffnen“ und verwende das Teilen-Menü.';
}
