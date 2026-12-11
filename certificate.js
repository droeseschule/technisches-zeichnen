'use strict';
let certificateName='',certificateUrl='';
const certificateImagePath='material/urkunde.png';
function certificateMarkup(){
 return '<section class="certificate-section"><h2>Deine Urkunde</h2><p>Trage deinen Namen ein und speichere deine persönliche Urkunde auf dem iPad.</p>'+
 '<canvas id="certificateCanvas" width="1586" height="992" role="img" aria-label="Urkunde zum Bestehen des Lehrgangs Technisches Zeichnen" hidden></canvas>'+
 '<form id="certificateForm"><label for="certificateName">Dein Name</label><input id="certificateName" type="text" maxlength="80" autocomplete="off" autocapitalize="words" required placeholder="Vor- und Nachname" value="'+esc(certificateName)+'"><div class="toolbar"><button id="certificateSave" disabled>Urkunde speichern / teilen</button><a id="certificateOpen" class="button secondary" target="_blank" rel="noopener" hidden>Urkunde öffnen</a></div></form>'+
 '<p id="certificateStatus" role="status" class="muted">Urkunde wird geladen …</p><p class="muted">Auf dem iPad: Teilen → In Dateien sichern oder Bild sichern. Dein Name wird nur auf diesem Gerät verarbeitet und nicht an die Lehrkraft übertragen.</p></section>';
}
function paintCertificate(canvas,img,name){
 const ctx=canvas.getContext('2d');const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight;
 ctx.drawImage(img,0,0,w,h);
 // Name above the existing writing line of the original artwork.
 const maxWidth=w*.410;let fontSize=h*.045;
 ctx.fillStyle='#141414';ctx.textAlign='center';ctx.textBaseline='alphabetic';
 ctx.font='bold '+fontSize+'px Arial, sans-serif';
 while(fontSize>h*.018&&ctx.measureText(name).width>maxWidth){fontSize-=1;ctx.font='bold '+fontSize+'px Arial, sans-serif';}
 ctx.fillText(name,w*.539,h*.786,maxWidth);
}
function initCertificate(){
 const canvas=$('#certificateCanvas'),form=$('#certificateForm'),name=$('#certificateName'),save=$('#certificateSave'),open=$('#certificateOpen'),status=$('#certificateStatus');
 if(!canvas||!form)return;
 const img=new Image();let ready=false;
 const clean=v=>v.trim().replace(/\s+/g,' ');
 const draw=()=>{certificateName=name.value;const value=clean(name.value);save.disabled=!ready||!value;if(ready)paintCertificate(canvas,img,value);};
 name.oninput=()=>{if(certificateUrl){URL.revokeObjectURL(certificateUrl);certificateUrl='';}open.hidden=true;draw();};
 img.onload=()=>{ready=true;canvas.hidden=false;status.textContent='';draw();};
 img.onerror=()=>{ready=false;save.disabled=true;status.textContent='Die Urkundengrafik ist noch nicht verfügbar. Bitte informiere deine Lehrkraft.';};
 img.src=certificateImagePath;
 form.onsubmit=async e=>{
  e.preventDefault();const value=clean(name.value);if(!ready||!value)return;
  paintCertificate(canvas,img,value);
  try{
   const data=canvas.toDataURL('image/png'),raw=atob(data.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
   const filename='Urkunde_Technisches_Zeichnen.png';
   const blob=new Blob([bytes],{type:'image/png'});
   if(certificateUrl)URL.revokeObjectURL(certificateUrl);
   certificateUrl=URL.createObjectURL(blob);open.href=certificateUrl;open.hidden=false;
   if(typeof File==='function'&&navigator.share&&navigator.canShare){
    const file=new File([blob],filename,{type:'image/png'});
    if(navigator.canShare({files:[file]})){
     try{await navigator.share({files:[file],title:'Meine Urkunde – Technisches Zeichnen'});status.textContent='Du kannst deine Urkunde über das Teilen-Menü auf deinem iPad sichern.';return;}
     catch(err){if(err.name==='AbortError'){status.textContent='Teilen abgebrochen. Du kannst die Urkunde erneut öffnen.';return;}}
    }
   }
   const a=document.createElement('a');a.href=certificateUrl;a.download=filename;document.body.appendChild(a);a.click();a.remove();
   status.textContent='Falls der Download nicht startet, tippe auf „Urkunde öffnen“ und verwende das Teilen-Menü.';
  }catch{status.textContent='Die Urkunde konnte nicht gespeichert werden. Versuche es erneut.';}
 };
 draw();
}
