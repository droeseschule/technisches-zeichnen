'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=['','Einfach','Mittel','Schwer'];
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
function say(s){if(!('speechSynthesis' in window)){alert('Vorlesen wird von diesem Browser nicht unterstützt.');return}speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(s);u.lang='de-DE';u.rate=.88;speechSynthesis.speak(u)}
function getStore(key,session=false){try{return JSON.parse((session?sessionStorage:localStorage).getItem(key)||'null')}catch{return null}}
function setStore(key,data,session=false){try{let st=session?sessionStorage:localStorage;data===null?st.removeItem(key):st.setItem(key,JSON.stringify(data))}catch{}}
async function request(path,{method='GET',body,auth,student,prefer}={}){let h={apikey:TECH.key,'Content-Type':'application/json'};if(auth)h.Authorization='Bearer '+auth;if(student)h['X-Client-Info']='tech:'+student.code+':'+student.token;if(prefer)h.Prefer=prefer;let r=await fetch(TECH.url+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok){let e=new Error('Verbindung/Anfrage fehlgeschlagen ('+r.status+').');e.status=r.status;throw e}let t=await r.text();return t?JSON.parse(t):null}
const rest=(table,query='',opt={})=>request('/rest/v1/'+table+(query?'?'+query:''),opt);
async function teacherAuth(){let a=getStore('techTeacher',true);if(!a)throw Error('Bitte als Lehrkraft anmelden.');if(a.expires_at<Date.now()/1000+60){let n=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:a.refresh_token}});a={...n,expires_at:Date.now()/1000+n.expires_in};setStore('techTeacher',a,true)}let rows=await rest('tech_teachers','select=user_id',{auth:a.access_token});if(!rows.length)throw Error('Dieses Konto ist nicht für Technik freigeschaltet.');return a}
function act(id,fn){let e=document.getElementById(id);if(e)e.onclick=fn}
function diagram(s){return '<div class="diagram">'+s+'</div>'}
