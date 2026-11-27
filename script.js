"use strict";
/* ---------- utilities ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hash=s=>{let h=5381;for(const c of"vx26|"+s)h=((h<<5)+h+c.charCodeAt(0))>>>0;return h.toString(16)};
const iso=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.toISOString().slice(0,10)};
const inr=n=>"₹"+Number(n).toLocaleString("en-IN");
const rid=p=>p+"-"+Math.floor(1000+Math.random()*9000);
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const SLOTS=["09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM","02:00 PM","02:30 PM","03:00 PM","03:30 PM","04:00 PM","04:30 PM"];

/* ---------- data layer ---------- */
const KEY="vitalis_hms_v1";
const seed=()=>({
 users:[
  {id:"U-ADM",user:"ABHINAV",pw:hash("abhinav123"),role:"ADMIN",name:"Abhinav",active:true},
  {id:"U-D1",doc:"DOC-101",user:"dr.sharma@vitalis.org",pw:hash("Doctor@123"),role:"DOCTOR",name:"Dr. Ananya Sharma, MD",spec:"Cardiology",exp:"14 years",fee:800,active:true},
  {id:"U-D2",doc:"DOC-102",user:"dr.menon@vitalis.org",pw:hash("Doctor@123"),role:"DOCTOR",name:"Dr. Rohan Menon, MS",spec:"Neurology",exp:"11 years",fee:950,active:true},
  {id:"U-D3",doc:"DOC-103",user:"dr.kapoor@vitalis.org",pw:hash("Doctor@123"),role:"DOCTOR",name:"Dr. Meera Kapoor, DNB",spec:"Orthopedics",exp:"9 years",fee:700,active:true},
  {id:"U-S1",user:"reception@vitalis.org",pw:hash("Staff@123"),role:"STAFF",name:"Priya Nair",active:true},
  {id:"U-P1",pid:"PAT-2026-001",user:"arjun.verma@gmail.com",pw:hash("Patient@123"),role:"PATIENT",name:"Arjun Verma",active:true},
  {id:"U-P2",pid:"PAT-2026-002",user:"sneha.kulkarni@gmail.com",pw:hash("Patient@123"),role:"PATIENT",name:"Sneha Kulkarni",active:true}],
 patients:[
  {pid:"PAT-2026-001",name:"Arjun Verma",age:38,gender:"Male",blood:"O+",phone:"+91 98450 11223",email:"arjun.verma@gmail.com",hist:"Mild hypertension, lifestyle managed. No known drug allergies.",on:iso(-12)},
  {pid:"PAT-2026-002",name:"Sneha Kulkarni",age:29,gender:"Female",blood:"A+",phone:"+91 98450 44556",email:"sneha.kulkarni@gmail.com",hist:"Seasonal allergic rhinitis. Penicillin sensitivity.",on:iso(-5)}],
 appts:[
  {id:"APT-8801",pid:"PAT-2026-001",pn:"Arjun Verma",doc:"DOC-101",dn:"Dr. Ananya Sharma, MD",spec:"Cardiology",date:iso(0),slot:"10:00 AM",reason:"Routine cardiac evaluation and ECG review",st:"Scheduled"},
  {id:"APT-8802",pid:"PAT-2026-002",pn:"Sneha Kulkarni",doc:"DOC-102",dn:"Dr. Rohan Menon, MS",spec:"Neurology",date:iso(0),slot:"11:00 AM",reason:"Recurring migraine, visual aura assessment",st:"Completed"}],
 rx:[{id:"RX-5001",apt:"APT-8802",pid:"PAT-2026-002",pn:"Sneha Kulkarni",doc:"DOC-102",dn:"Dr. Rohan Menon, MS",dx:"Episodic migraine",meds:[{n:"Sumatriptan 50mg",d:"1 tablet",f:"At onset, as needed",t:"10 days"},{n:"Naproxen 250mg",d:"1 tablet",f:"Twice daily after meals",t:"5 days"}],note:"Stay hydrated, limit screen glare, follow up in 2 weeks.",date:iso(0)}],
 inv:[{id:"INV-9001",apt:"APT-8802",pid:"PAT-2026-002",pn:"Sneha Kulkarni",items:[{d:"Neurology consultation",c:"Consultation",a:950},{d:"Pharmacy: Sumatriptan and Naproxen",c:"Medicine",a:420},{d:"Digital neuro-screening panel",c:"Lab",a:650}],total:2020,paid:false,method:null,rcpt:null,date:iso(0),paidAt:null}],
 log:[{id:"LOG-1",ts:new Date().toLocaleString(),role:"SYSTEM",who:"Vitalis core",act:"SYSTEM_INITIALIZED",det:"Role isolation and audit logging are active."}]});
let DB=lsGet(KEY,null)||seed();
const save=()=>lsSet(KEY,DB);
let ME=(()=>{try{return JSON.parse(sessionStorage.getItem("vx_me"))}catch{return null}})();
const setMe=u=>{ME=u;try{u?sessionStorage.setItem("vx_me",JSON.stringify(u)):sessionStorage.removeItem("vx_me")}catch{}};
const audit=(act,det,role=ME?.role||"ANON",who=ME?.name||"Unknown")=>{DB.log.unshift({id:rid("LOG"),ts:new Date().toLocaleString(),role,who,act,det});DB.log.length=Math.min(DB.log.length,120);save()};
const allow=(...r)=>!!ME&&r.includes(ME.role);

/* ---------- ui helpers ---------- */
const toast=(m,e)=>{const t=document.createElement("div");t.className="toast"+(e?" e":"");t.textContent=m;$("#toasts").append(t);setTimeout(()=>t.remove(),4000)};
const modal=h=>{$("#modal").innerHTML=`<div class="modal" onclick="if(event.target===this)closeModal()"><div class="card pad" role="dialog" aria-modal="true">${h}</div></div>`};
const closeModal=()=>{$("#modal").innerHTML=""};
const tag=(s)=>`<span class="tag ${{Completed:"ok",Paid:"ok",Cancelled:"",Unpaid:"wn",Scheduled:"wn"}[s]||""}">${esc(s)}</span>`;
const table=(h,rows,empty="Nothing here yet.")=>`<div class="tw"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.join(""):`<tr><td colspan="${h.length}" class="mu" style="text-align:center;padding:32px">${empty}</td></tr>`}</tbody></table></div>`;
const head=(t,s,a="")=>`<div class="row sp" style="margin-bottom:18px"><div><h2 style="font-size:26px">${t}</h2><p class="mu sm">${s}</p></div>${a}</div>`;
const stat=(l,v)=>`<div class="card stat"><span class="mu sm">${l}</span><b>${v}</b></div>`;
const theme=()=>document.documentElement.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");
const toggleTheme=()=>{const n=theme()==="dark"?"light":"dark";document.documentElement.dataset.theme=n;lsSet("vx_theme",n);render()};
const themeBtn=()=>`<button class="btn g s" onclick="toggleTheme()" aria-label="Switch colour theme">${theme()==="dark"?"Light mode":"Dark mode"}</button>`;
{const t=lsGet("vx_theme",null);if(t)document.documentElement.dataset.theme=t}

/* ---------- domain logic ---------- */
const taken=(doc,date,slot,pid)=>DB.appts.some(a=>a.st!=="Cancelled"&&a.date===date&&a.slot===slot&&(a.doc===doc||(pid&&a.pid===pid)));
function login(user,pw,role){
 const u=DB.users.find(x=>x.user.toLowerCase()===user.trim().toLowerCase());
 if(!u){audit("LOGIN_FAILED","Unknown account: "+user.slice(0,40),"ANON",user.slice(0,40));return"No account matches that ID."}
 if(!u.active){audit("LOGIN_BLOCKED","Suspended account attempted sign-in.",u.role,u.name);return"This account is suspended. Contact the administrator."}
 if(u.pw!==hash(pw)){audit("LOGIN_FAILED","Incorrect password.",u.role,u.name);return"Incorrect password."}
 if(u.role!==role){audit("RBAC_BLOCKED",`${u.role} tried the ${role} portal.`,u.role,u.name);return`These credentials belong to the ${u.role} portal, not ${role}.`}
 const {pw:_,...safe}=u;setMe(safe);audit("LOGIN_SUCCESS","Signed in.");return null}
const logout=()=>{audit("LOGOUT","Signed out.");setMe(null);UI.tab="home";render();toast("Signed out.")};
function book(pid,doc,date,slot,reason){
 if(!allow("PATIENT","STAFF","ADMIN"))return toast("Your role can’t book appointments.",1);
 if(ME.role==="PATIENT")pid=ME.pid;
 const p=DB.patients.find(x=>x.pid===pid),d=DB.users.find(x=>x.doc===doc);
 if(!p||!d||!date||!slot)return toast("Choose a patient, doctor, date and time slot.",1);
 if(taken(doc,date,slot,pid))return toast("That slot was just taken. Pick another time.",1);
 const a={id:rid("APT"),pid,pn:p.name,doc,dn:d.name,spec:d.spec,date,slot,reason:reason.trim()||"General consultation",st:"Scheduled"};
 DB.appts.unshift(a);audit("APPOINTMENT_BOOKED",`${a.id}: ${p.pid} with ${d.name}, ${date} ${slot}`);save();
 toast(`Booked ${a.id} for ${date} at ${slot}.`);UI.slot="";go("home")}
function cancel(id){const a=DB.appts.find(x=>x.id===id);if(!a)return;
 if(ME.role==="PATIENT"&&a.pid!==ME.pid||ME.role==="DOCTOR"&&a.doc!==ME.doc)return toast("You can only cancel your own appointments.",1);
 a.st="Cancelled";audit("APPOINTMENT_CANCELLED",id);save();render();toast(id+" cancelled.")}
function pay(id){const i=DB.inv.find(x=>x.id===id);if(!i||i.paid)return;
 if(ME.role==="PATIENT"&&i.pid!==ME.pid)return toast("Not your invoice.",1);
 i.paid=true;i.method=$("#pm").value;i.rcpt=`RCP-${new Date().getFullYear()}-${Math.floor(1e5+Math.random()*9e5)}`;i.paidAt=new Date().toLocaleString();
 audit("PAYMENT_SETTLED",`${id} via ${i.method} (${i.rcpt})`);save();toast("Payment received. Receipt "+i.rcpt);showInv(id);render()}

/* ---------- state + router ---------- */
const UI={tab:"home",doc:"DOC-101",date:iso(0),slot:"",reason:"",pat:""};
const go=t=>{UI.tab=t;UI.fx=1;render()};
const NAV={PATIENT:[["home","Overview"],["book","Book a visit"],["rx","Prescriptions"],["bill","Billing"]],DOCTOR:[["home","Schedule"],["write","Write prescription"],["issued","Issued"]],STAFF:[["home","Front desk"],["reg","Register patient"],["book","Schedule a visit"],["bill","Billing"]],ADMIN:[["home","Operations"],["users","Accounts"],["audit","Audit log"]]};

/* ---------- landing + login ---------- */
let LR="PATIENT";
const DEMO={PATIENT:["arjun.verma@gmail.com","Patient@123"],DOCTOR:["dr.sharma@vitalis.org","Doctor@123"],STAFF:["reception@vitalis.org","Staff@123"],ADMIN:["ABHINAV","abhinav123"]};
function renderLanding(){
 const docs=DB.users.filter(u=>u.role==="DOCTOR");
 return `<header class="top"><div class="logo"><span class="mark"></span>Vitalis Health</div><nav><a href="#departments">Departments</a><a href="#specialists">Specialists</a><button onclick="portal('DOCTOR')">Clinician access</button></nav><div class="row"><button class="btn g s" onclick="portal('STAFF')">Staff portal</button><button class="btn s" onclick="portal('PATIENT')">Patient portal and billing</button><button class="btn s" onclick="portal(LR)">Sign in</button>${themeBtn()}</div></header>
<div class="land"><section class="hero"><span class="orb" style="width:180px;height:180px;right:-50px;top:12%"></span><span class="orb" style="width:90px;height:90px;left:8%;bottom:6%;border-radius:50%;animation-delay:-5s"></span>
 <div><h1>Care that keeps its appointments.</h1><p class="mu" style="margin-top:14px;max-width:46ch">Book a specialist, read your prescriptions and settle bills in one place. Staff and doctors work from the same record, so nothing gets double-booked.</p>
 <svg class="pulse" viewBox="0 0 420 64" aria-hidden="true" style="margin-top:28px"><path d="M0 36h110l14-26 22 48 18-34 12 12h244"/></svg>
 <div class="stage"><canvas id="syr" aria-hidden="true"></canvas></div>
 <div class="stats"><div><b><span class="cnt" data-t="99.9">0</span>%</b><span class="mu sm">System uptime</span></div><div><b><span class="cnt" data-t="24">0</span>/7</b><span class="mu sm">Emergency care</span></div><div><b><span class="cnt" data-t="15000">0</span>+</b><span class="mu sm">Patient records</span></div><div><b><span class="cnt" data-t="100">0</span>%</b><span class="mu sm">Role-isolated access</span></div></div>
 </div>
 <div class="grid g2">${docs.map(d=>`<div class="card pad"><div class="b">${esc(d.name)}</div><div class="mu sm">${esc(d.spec)} · ${esc(d.exp)}</div><div class="sm" style="margin-top:6px">Consultation ${inr(d.fee)}</div></div>`).join("")}</div></section>
 <template id="loginTpl"><form class="card pad" onsubmit="doLogin(event)" style="display:grid;gap:14px"><div class="row sp"><div><h2 style="font-size:24px">Sign in</h2><p class="mu sm">Pick your portal, then enter your details.</p></div><button type="button" class="btn g s" onclick="closeModal()">Close</button></div>
 <div class="seg" role="tablist">${Object.keys(NAV).map(r=>`<button type="button" class="${LR===r?"on":""}" onclick="LR='${r}';render();openLogin()">${r[0]+r.slice(1).toLowerCase()}</button>`).join("")}</div>
 <p id="err" class="tag bd" style="display:none;border-radius:8px;padding:8px 10px"></p>
 <div><label for="u">Email or admin ID</label><input id="u" required autocomplete="username"></div>
 <div><label for="p">Password</label><input id="p" type="password" required autocomplete="current-password"></div>
 <button class="btn">Enter ${LR.toLowerCase()} portal</button>
 <button type="button" class="btn g" onclick="$('#u').value='${DEMO[LR][0]}';$('#p').value='${DEMO[LR][1]}'">Fill demo ${LR.toLowerCase()} login</button>
 <p class="mu sm">Demo project: data is stored only in this browser.</p></form></template></div>
<section class="band"><div class="acts">
<a class="act" href="#specialists"><span class="b">Our service providers</span><span class="mu sm">${docs.length} specialists on call</span></a>
<button class="act" onclick="portal('PATIENT')"><span class="b">Book an appointment</span><span class="mu sm">Live slots, no double bookings</span></button>
<button class="act hot" onclick="sos()"><span class="b row" style="gap:10px"><span class="beacon"></span>Have an emergency?</span><span class="sm">Call 1-800-900, open 24/7</span></button></div></section>
<section id="departments" class="sec"><h2>Departments</h2><p class="mu">Diagnostics, records and specialist consultations in one network.</p>
<div class="deps">${[["Cardiology","Non-invasive cardiac imaging, interventional procedures and preventive heart clinics."],["Neurology","Migraine care, neuro-electrophysiology and stroke rehabilitation."],["Orthopedics","Arthroscopy, sports injury recovery and spine rehabilitation."]].map((d,i)=>`<div class="dep rv" style="transition-delay:${i*100}ms"><h3 style="font-size:22px">${d[0]}</h3><p class="mu">${d[1]}</p></div>`).join("")}</div></section>
<section id="specialists" class="sec" style="padding-top:0"><h2>Specialists</h2><p class="mu">Sign in to the patient portal to see live availability.</p>
<div class="spc">${docs.map((d,i)=>`<div class="card pad tilt rv" style="transition-delay:${i*120}ms"><div class="row"><div class="av">${esc(d.name.replace(/^Dr\.\s*/,"").split(" ").map(w=>w[0]).slice(0,2).join(""))}</div><div><div class="b">${esc(d.name)}</div><div class="mu sm">${esc(d.spec)} · ${esc(d.exp)}</div></div></div><div class="row sp" style="margin:16px 0"><span class="mu sm">Consultation fee</span><span class="b">${inr(d.fee)}</span></div><button class="btn" style="width:100%" onclick="portal('PATIENT')">Schedule consultation</button></div>`).join("")}</div></section>
<footer class="foot"><div style="max-width:340px"><div class="logo"><span class="mark"></span>Vitalis Health</div><p class="mu sm" style="margin-top:10px">Hospital management with role-based access, conflict-free scheduling and a full audit trail.</p></div>
<div><div class="b sm">Portals</div><button onclick="portal('PATIENT')">Patient</button><button onclick="portal('DOCTOR')">Doctor</button><button onclick="portal('STAFF')">Front desk and billing</button><button onclick="portal('ADMIN')">Administration</button></div>
<div><div class="b sm">Contact</div><p class="mu sm">Emergency: 1-800-900<br>HAL 2nd Stage, Bengaluru<br>care@vitalishealth.org</p></div></footer>`}
function doLogin(e){e.preventDefault();const r=login($("#u").value,$("#p").value,LR);
 if(r){const b=$("#err");b.textContent=r;b.style.display="block";return}
 UI.tab="home";closeModal();render();toast("Welcome, "+ME.name+".")}

/* ---------- shell ---------- */
function renderShell(){
 const nav=NAV[ME.role];if(!nav.some(n=>n[0]===UI.tab))UI.tab="home";
 return `<div class="shell"><aside class="side"><div class="logo" style="margin:4px 8px 16px"><span class="mark"></span>Vitalis</div>
 ${nav.map(n=>`<button class="nav ${UI.tab===n[0]?"on":""}" onclick="go('${n[0]}')">${n[1]}</button>`).join("")}
 <div style="margin-top:auto;display:grid;gap:8px;padding:8px"><div class="sm"><div class="b">${esc(ME.name)}</div><div class="mu">${ME.role.toLowerCase()} · ${esc(ME.pid||ME.doc||ME.id)}</div></div>${themeBtn()}<button class="btn g s" onclick="logout()">Sign out</button></div></aside>
 <main class="main ${UI.fx?"tabin":""}">${VIEWS[ME.role](UI.tab)}</main></div>`}

/* ---------- shared fragments ---------- */
const apptRows=(list,act)=>list.map(a=>`<tr><td class="b">${a.id}</td><td>${esc(a.pn)}<div class="mu sm">${esc(a.dn)}, ${esc(a.spec)}</div></td><td>${a.date}<div class="mu sm">${a.slot}</div></td><td class="mu sm" style="max-width:240px">${esc(a.reason)}</td><td>${tag(a.st)}</td><td>${act(a)}</td></tr>`);
const apptHead=["ID","Patient / Doctor","When","Reason","Status",""];
const cancelBtn=a=>a.st==="Scheduled"?`<button class="btn d s" onclick="cancel('${a.id}')">Cancel</button>`:"";
function bookForm(who){
 const docs=DB.users.filter(u=>u.role==="DOCTOR");
 return `<div class="card pad" style="max-width:760px;display:grid;gap:16px">
 <div class="grid g2">${who}<div><label>Doctor</label><select onchange="UI.doc=this.value;UI.slot='';render()">${docs.map(d=>`<option value="${d.doc}" ${d.doc===UI.doc?"selected":""}>${esc(d.name)} (${d.spec})</option>`).join("")}</select></div>
 <div><label>Date</label><input type="date" min="${iso()}" value="${UI.date}" onchange="UI.date=this.value;UI.slot='';render()"></div></div>
 <div><label>Time (struck-through slots are already booked)</label><div class="slots">${SLOTS.map(s=>`<button type="button" class="slot ${UI.slot===s?"on":""}" ${taken(UI.doc,UI.date,s,ME.role==="PATIENT"?ME.pid:UI.pat||DB.patients[0]?.pid)?"disabled":""} onclick="UI.slot='${s}';render()">${s}</button>`).join("")}</div></div>
 <div><label>Reason for visit</label><input value="${esc(UI.reason)}" oninput="UI.reason=this.value" placeholder="e.g. Follow-up blood pressure check"></div>
 <button class="btn" onclick="book(ME.role==='PATIENT'?ME.pid:UI.pat||DB.patients[0]?.pid,UI.doc,UI.date,UI.slot,UI.reason)">Confirm appointment</button></div>`}
const invTable=(list,staff)=>table(["Invoice","Patient","Total","Status","Receipt",""],list.map(i=>`<tr><td class="b">${i.id}</td><td>${esc(i.pn)}<div class="mu sm">${i.pid}</div></td><td class="b">${inr(i.total)}</td><td>${tag(i.paid?"Paid":"Unpaid")}</td><td class="sm">${i.rcpt||"–"}</td><td><button class="btn ${i.paid?"g":""} s" onclick="showInv('${i.id}')">${i.paid?"View receipt":staff?"Record payment":"Pay now"}</button></td></tr>`),"No invoices yet.");
const rxList=(list)=>list.length?list.map(r=>`<div class="card pad row sp"><div><span class="tag">${r.id}</span> <span class="mu sm">${r.date}</span><h3 style="font-size:18px;margin-top:6px">${esc(r.dx)}</h3><p class="mu sm">${esc(r.pn)} · ${esc(r.dn)} · ${r.meds.length} medicine(s)</p></div><button class="btn s" onclick="showRx('${r.id}')">Open</button></div>`).join(""):`<div class="card pad mu">No prescriptions yet.</div>`;

function showInv(id){const i=DB.inv.find(x=>x.id===id);if(!i)return;
 if(ME.role==="PATIENT"&&i.pid!==ME.pid)return toast("Not your invoice.",1);
 modal(`<div class="row sp"><div><h3 style="font-size:22px">Invoice ${i.id}</h3><p class="mu sm">${esc(i.pn)} · ${i.pid} · ${i.date}</p></div>${tag(i.paid?"Paid":"Unpaid")}</div>
 <div style="margin:14px 0">${table(["Item","Type","Amount"],i.items.map(x=>`<tr><td>${esc(x.d)}</td><td class="mu">${esc(x.c)}</td><td class="b">${inr(x.a)}</td></tr>`))}</div>
 <div class="row sp b" style="font-size:18px"><span>Total</span><span>${inr(i.total)}</span></div>
 ${i.paid?`<p class="tag ok" style="margin-top:14px;border-radius:8px;padding:8px 10px">Receipt ${i.rcpt} · ${esc(i.method)} · ${i.paidAt}</p>`
 :`<div class="row" style="margin-top:16px"><select id="pm" style="flex:1"><option>UPI</option><option>Credit / debit card</option><option>Cash at counter</option><option>Health insurance</option></select><button class="btn" onclick="pay('${i.id}')">Confirm payment</button></div>`}
 <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn g" onclick="closeModal()">Close</button></div>`)}
function showRx(id){const r=DB.rx.find(x=>x.id===id);if(!r)return;
 if(ME.role==="PATIENT"&&r.pid!==ME.pid)return toast("Not your prescription.",1);
 modal(`<div class="row sp"><div><h3 style="font-size:22px">${esc(r.dn)}</h3><p class="mu sm">Prescription ${r.id} · ${r.date}</p></div></div>
 <p style="margin:12px 0"><span class="mu sm">Patient</span><br><b>${esc(r.pn)}</b> (${r.pid})<br><span class="mu sm">Diagnosis</span><br><b>${esc(r.dx)}</b></p>
 ${table(["Medicine","Dose","How often","For"],r.meds.map(m=>`<tr><td class="b">${esc(m.n)}</td><td>${esc(m.d)}</td><td>${esc(m.f)}</td><td>${esc(m.t)}</td></tr>`))}
 <p class="card pad sm" style="margin-top:14px;background:var(--sf2)">${esc(r.note)}</p>
 <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn g" onclick="window.print()">Print</button><button class="btn" onclick="closeModal()">Close</button></div>`)}

/* ---------- role views ---------- */
const VIEWS={
PATIENT(t){const pid=ME.pid,p=DB.patients.find(x=>x.pid===pid)||{},ap=DB.appts.filter(a=>a.pid===pid),rx=DB.rx.filter(r=>r.pid===pid),iv=DB.inv.filter(i=>i.pid===pid);
 if(t==="book")return head("Book a visit","Slots update live, so you can’t double-book.")+bookForm("");
 if(t==="rx")return head("Prescriptions","Issued by your doctors.")+`<div class="grid">${rxList(rx)}</div>`;
 if(t==="bill")return head("Billing","Itemised invoices and receipts.")+`<div class="card">${invTable(iv)}</div>`;
 return head("Hello, "+esc(ME.name.split(" ")[0]),`${pid} · ${p.age||"–"} yrs · ${p.gender||"–"} · Blood group ${p.blood||"–"}`,`<button class="btn" onclick="go('book')">Book a visit</button>`)+
 `<div class="grid g4" style="margin-bottom:16px">${stat("Visits",ap.length)}${stat("Prescriptions",rx.length)}${stat("Amount due",inr(iv.filter(i=>!i.paid).reduce((s,i)=>s+i.total,0)))}</div>
 <div class="card">${table(apptHead,apptRows(ap,cancelBtn),"No visits yet. Book your first one.")}</div>`},
DOCTOR(t){const mine=DB.appts.filter(a=>a.doc===ME.doc),open=mine.filter(a=>a.st==="Scheduled"),rx=DB.rx.filter(r=>r.doc===ME.doc);
 if(t==="write")return head("Write prescription","Attach it to a scheduled consultation.")+(open.length?`<form class="card pad" style="max-width:760px;display:grid;gap:14px" onsubmit="issueRx(event)">
 <div><label>Consultation</label><select id="ra">${open.map(a=>`<option value="${a.id}">${a.id} · ${esc(a.pn)} · ${a.date} ${a.slot}</option>`).join("")}</select></div>
 <div><label>Diagnosis</label><input id="rd" required></div>
 <div><div class="row sp"><label style="margin:0">Medicines</label><button type="button" class="btn g s" onclick="addMed()">Add medicine</button></div><div id="meds" style="display:grid;gap:8px;margin-top:6px">${medRow()}</div></div>
 <div><label>Instructions</label><textarea id="rn" rows="2"></textarea></div><button class="btn">Sign and attach</button></form>`:`<div class="card pad mu">No scheduled consultations are waiting.</div>`);
 if(t==="issued")return head("Issued prescriptions","")+`<div class="grid">${rxList(rx)}</div>`;
 return head(esc(ME.name),`${esc(ME.spec)} · ${ME.doc}`,`<button class="btn" onclick="go('write')">Write prescription</button>`)+`<div class="card">${table(apptHead,apptRows(mine,a=>a.st==="Scheduled"?`<button class="btn s" onclick="go('write')">Prescribe</button>`:""),"No appointments assigned yet.")}</div>`},
STAFF(t){const P=DB.patients;
 if(t==="reg")return head("Register patient","Creates a unique ID and a portal login (password Patient@123).")+`<form class="card pad" style="max-width:760px;display:grid;gap:14px" onsubmit="regPat(event)">
 <div class="grid g2"><div><label>Full name</label><input id="rn1" required></div><div><label>Email (login)</label><input id="re" type="email" required></div></div>
 <div class="grid g2"><div><label>Age</label><input id="ra1" type="number" min="0" max="125" required></div><div><label>Gender</label><select id="rg"><option>Female</option><option>Male</option><option>Other</option></select></div>
 <div><label>Blood group</label><select id="rb">${["O+","O-","A+","A-","B+","B-","AB+","AB-"].map(b=>`<option>${b}</option>`).join("")}</select></div><div><label>Phone</label><input id="rp" required></div></div>
 <div><label>History and allergies</label><textarea id="rh" rows="2"></textarea></div><button class="btn">Create record</button></form>`;
 if(t==="book")return head("Schedule a visit","Book on behalf of a registered patient.")+bookForm(`<div><label>Patient</label><select onchange="UI.pat=this.value;UI.slot='';render()">${P.map(p=>`<option value="${p.pid}" ${p.pid===UI.pat?"selected":""}>${p.pid} · ${esc(p.name)}</option>`).join("")}</select></div>`);
 if(t==="bill")return head("Billing","Create invoices and record payments.")+`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start"><form class="card pad" style="display:grid;gap:12px" onsubmit="mkInv(event)"><div><label>Patient</label><select id="bp">${P.map(p=>`<option value="${p.pid}">${p.pid} · ${esc(p.name)}</option>`).join("")}</select></div>
 <div id="lines" style="display:grid;gap:8px"><label>Line items</label>${lineRow("Specialist consultation",800)}${lineRow("Pharmacy and diagnostics",450)}</div>
 <button type="button" class="btn g s" onclick="$('#lines').insertAdjacentHTML('beforeend',lineRow('',''))">Add line</button><button class="btn">Generate invoice</button></form>
 <div class="card">${invTable(DB.inv,1)}</div></div>`;
 return head("Front desk","")+`<div class="grid g4" style="margin-bottom:16px">${stat("Patients",P.length)}${stat("Appointments",DB.appts.length)}${stat("Unpaid invoices",DB.inv.filter(i=>!i.paid).length)}${stat("Collected",inr(DB.inv.filter(i=>i.paid).reduce((s,i)=>s+i.total,0)))}</div>
 <div class="card">${table(["ID","Name","Age / sex","Blood","Contact","Registered"],P.map(p=>`<tr><td class="b">${p.pid}</td><td>${esc(p.name)}</td><td>${p.age} / ${esc(p.gender)}</td><td>${esc(p.blood)}</td><td class="sm">${esc(p.phone)}<br>${esc(p.email)}</td><td class="sm">${p.on}</td></tr>`))}</div>`},
ADMIN(t){
 if(t==="users")return head("Accounts","Suspend or restore access.")+`<div class="card">${table(["ID","Name","Login","Role","Status",""],DB.users.map(u=>`<tr><td class="sm">${u.id}</td><td class="b">${esc(u.name)}</td><td class="sm">${esc(u.user)}</td><td><span class="tag">${u.role}</span></td><td>${tag(u.active?"Paid":"Cancelled").replace(u.active?"Paid":"Cancelled",u.active?"Active":"Suspended")}</td><td>${u.id===ME.id?'<span class="mu sm">You</span>':`<button class="btn s ${u.active?"d":"g"}" onclick="toggleUser('${u.id}')">${u.active?"Suspend":"Restore"}</button>`}</td></tr>`))}</div>`;
 const logRows=n=>DB.log.slice(0,n).map(l=>`<tr><td class="sm mu" style="white-space:nowrap">${esc(l.ts)}</td><td><span class="tag ${/FAILED|BLOCKED/.test(l.act)?"bd":""}">${l.act}</span></td><td class="sm">${esc(l.who)} (${l.role})</td><td class="sm mu">${esc(l.det)}</td></tr>`);
 if(t==="audit")return head("Audit log","Every sign-in, booking, prescription and payment.")+`<div class="card">${table(["Time","Event","Actor","Details"],logRows(120))}</div>`;
 return head("Operations","Hospital-wide snapshot.",`<button class="btn g" onclick="DB=seed();save();audit('DATABASE_RESET','Baseline restored.');render();toast('Baseline data restored.')">Restore demo data</button>`)+
 `<div class="grid g4" style="margin-bottom:16px">${stat("Accounts",DB.users.length)}${stat("Doctors",DB.users.filter(u=>u.role==="DOCTOR").length)}${stat("Prescriptions",DB.rx.length)}${stat("Revenue",inr(DB.inv.filter(i=>i.paid).reduce((s,i)=>s+i.total,0)))}</div>
 <div class="card"><div class="pad b">Recent activity</div>${table(["Time","Event","Actor","Details"],logRows(6))}</div>`}};

/* ---------- form handlers ---------- */
const medRow=()=>`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))"><input placeholder="Medicine" class="mn" required><input placeholder="Dose" class="md" required><input placeholder="How often" class="mf" required><input placeholder="For how long" class="mt" required></div>`;
const addMed=()=>$("#meds").insertAdjacentHTML("beforeend",medRow());
const lineRow=(d,a)=>`<div class="grid" style="grid-template-columns:3fr 1.4fr 1fr"><input class="ld" value="${esc(d)}" placeholder="Description"><select class="lc"><option>Consultation</option><option>Medicine</option><option>Lab</option></select><input class="la" type="number" min="0" value="${a}" placeholder="₹"></div>`;
function issueRx(e){e.preventDefault();if(!allow("DOCTOR"))return;
 const a=DB.appts.find(x=>x.id===$("#ra").value);if(!a||a.doc!==ME.doc)return toast("That appointment isn’t on your schedule.",1);
 const meds=[...document.querySelectorAll("#meds>div")].map(r=>({n:r.querySelector(".mn").value.trim(),d:r.querySelector(".md").value.trim(),f:r.querySelector(".mf").value.trim(),t:r.querySelector(".mt").value.trim()})).filter(m=>m.n);
 if(!meds.length)return toast("Add at least one medicine.",1);
 const r={id:rid("RX"),apt:a.id,pid:a.pid,pn:a.pn,doc:ME.doc,dn:ME.name,dx:$("#rd").value.trim(),meds,note:$("#rn").value.trim()||"Follow the prescribed dosage.",date:iso()};
 DB.rx.unshift(r);a.st="Completed";audit("PRESCRIPTION_ISSUED",`${r.id} for ${a.pid}`);save();toast("Prescription "+r.id+" attached to the patient record.");go("home")}
function regPat(e){e.preventDefault();if(!allow("STAFF","ADMIN"))return;
 const g=i=>$("#"+i).value.trim(),email=g("re").toLowerCase(),phone=g("rp");
 const dup=DB.patients.find(p=>p.email.toLowerCase()===email||p.phone===phone);
 if(dup)return toast(`Already registered as ${dup.pid} (${dup.name}).`,1);
 const n=String(DB.patients.length+1).padStart(3,"0"),pid="PAT-2026-"+n;
 DB.patients.push({pid,name:g("rn1"),age:+g("ra1"),gender:g("rg"),blood:g("rb"),phone,email,hist:g("rh")||"No prior conditions reported.",on:iso()});
 DB.users.push({id:"U-P"+n,pid,user:email,pw:hash("Patient@123"),role:"PATIENT",name:g("rn1"),active:true});
 audit("PATIENT_REGISTERED",`${pid} ${g("rn1")}`);save();toast("Registered "+pid+".");go("home")}
function mkInv(e){e.preventDefault();if(!allow("STAFF","ADMIN"))return;
 const p=DB.patients.find(x=>x.pid===$("#bp").value);
 const items=[...document.querySelectorAll("#lines>.grid")].map(r=>({d:r.querySelector(".ld").value.trim(),c:r.querySelector(".lc").value,a:Math.max(0,+r.querySelector(".la").value||0)})).filter(x=>x.d&&x.a>0);
 if(!p||!items.length)return toast("Add at least one line with an amount above ₹0.",1);
 const total=items.reduce((s,i)=>s+i.a,0),i={id:rid("INV"),apt:"DIRECT",pid:p.pid,pn:p.name,items,total,paid:false,method:null,rcpt:null,date:iso(),paidAt:null};
 DB.inv.unshift(i);audit("INVOICE_GENERATED",`${i.id} ${inr(total)} for ${p.pid}`);save();toast(`Invoice ${i.id} for ${inr(total)} created.`);render()}
function toggleUser(id){if(!allow("ADMIN"))return;const u=DB.users.find(x=>x.id===id);if(!u)return;u.active=!u.active;audit("ACCOUNT_STATUS_CHANGED",`${u.user} is now ${u.active?"active":"suspended"}`);save();render()}

/* ---------- landing extras: emergency, counters, 3D syringe ---------- */
const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
let raf=0,ro;
const sos=()=>modal(`<div class="row"><span class="beacon"></span><div><h3 style="font-size:22px">Emergency line</h3><p class="mu sm">Ambulance and trauma triage, open around the clock</p></div></div>
<p class="card pad" style="margin:16px 0;background:var(--sf2)"><span class="mu sm">Call toll-free</span><br><a href="tel:1800900" style="font:600 32px Fraunces,Georgia,serif;color:var(--bd);text-decoration:none">1-800-900</a></p>
<p class="sm"><b>Emergency entrance:</b> Gate 2, 100 Feet Road, HAL 2nd Stage, Bengaluru. Cardiac cath-lab and neuro-trauma teams are on standby.</p>
<div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" onclick="closeModal()">Got it</button></div>`);
addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
function counters(){
 const run=e=>{const T=+e.dataset.t,dec=T%1!==0,s=performance.now(),fmt=v=>dec?v.toFixed(1):Math.floor(v).toLocaleString("en-IN");
  if(reduced){e.textContent=fmt(T);return}
  const f=n=>{const p=Math.min((n-s)/1400,1);e.textContent=fmt(T*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){run(x.target);io.unobserve(x.target)}}),{threshold:.4});
 document.querySelectorAll(".cnt").forEach(e=>io.observe(e))}
function syringe(){
 cancelAnimationFrame(raf);ro&&ro.disconnect();
 const cv=$("#syr");if(!cv)return;
 const c=cv.getContext("2d"),box=cv.parentElement;let W=1,H=1;
 const fit=()=>{const r=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=Math.max(r.width,1);H=Math.max(r.height,1);cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)};
 const TAU=Math.PI*2;
 const cyl=(r1,r2,h,y,n,col)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,b=(i+1)/n*TAU;return{p:[[Math.cos(a)*r1,y-h/2,Math.sin(a)*r1],[Math.cos(b)*r1,y-h/2,Math.sin(b)*r1],[Math.cos(b)*r2,y+h/2,Math.sin(b)*r2],[Math.cos(a)*r2,y+h/2,Math.sin(a)*r2]],c:col((a+b)/2)}});
 const cap=(r,y,n,col)=>({p:Array.from({length:n},(_,i)=>{const a=i/n*TAU;return[Math.cos(a)*r,y,Math.sin(a)*r]}),c:col});
 const L=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
 const t0=performance.now();
 const frame=now=>{
  if(!cv.isConnected)return;
  const t=reduced?1.2:(now-t0)/1000,dark=theme()==="dark";
  const fy=Math.sin(t*1.3)*9,pump=reduced?10:(Math.sin(t*1.6)+1)*16;
  const rx=.24+Math.sin(t*.7)*.06,ry=.35+Math.sin(t*.65)*.3,rz=-.62+Math.cos(t*.5)*.04,k=H/340;
  const T=p=>{let[x,y,z]=p,a=Math.cos(rx),b=Math.sin(rx);[y,z]=[y*a-z*b,y*b+z*a];a=Math.cos(ry);b=Math.sin(ry);[x,z]=[x*a+z*b,-x*b+z*a];a=Math.cos(rz);b=Math.sin(rz);[x,y]=[x*a-y*b,x*b+y*a];return[x*k,(y+fy)*k,z*k]};
  const P=p=>{const s=640/(640+p[2]);return[W/2+p[0]*s,H/2+p[1]*s]};
  const spec=a=>Math.pow(Math.max(0,Math.cos(a-.5)),4);
  const glass=a=>dark?`rgba(190,215,255,${.1+spec(a)*.4})`:`rgba(37,86,224,${.08+spec(a)*.3})`;
  const sh=Math.max(28,78-pump);
  const parts=[
   ...cyl(26,26,6,-132+pump,24,a=>L(222,80,45+Math.cos(a)*14)),cap(26,-135+pump,24,L(222,85,62)),
   ...cyl(6.5,6.5,86,-88+pump,14,a=>L(215,18,72+Math.cos(a)*18)),
   ...cyl(19,19,13,-44+pump,22,a=>L(222,40,16+Math.cos(a)*8)),
   ...cyl(18.6,18.6,sh,41-sh/2,22,a=>L(222,90,52+Math.cos(a)*14,.92)),
   ...cyl(33,33,6,-68,26,a=>dark?`rgba(226,232,240,${.7+Math.cos(a)*.2})`:`rgba(255,255,255,${.85+Math.cos(a)*.1})`),
   ...cyl(21.5,21.5,114,-11,26,glass),
   ...cyl(13,9.5,16,54,18,a=>L(222,70,40+Math.cos(a)*14)),
   ...cyl(6.5,4.5,11,67,14,a=>L(210,25,78+Math.cos(a)*14)),
   ...cyl(2.1,.7,74,108,10,a=>L(210,30,82+Math.cos(a)*12))
  ].map(s=>{const p=s.p.map(T);return{p,c:s.c,z:p.reduce((q,v)=>q+v[2],0)/p.length}}).sort((a,b)=>b.z-a.z);
  c.clearRect(0,0,W,H);
  const [gx,gy]=P(T([0,0,0])),gr=150*k,g=c.createRadialGradient(gx,gy,10,gx,gy,gr);
  g.addColorStop(0,dark?"rgba(107,147,255,.28)":"rgba(37,86,224,.16)");g.addColorStop(1,"rgba(37,86,224,0)");
  c.fillStyle=g;c.beginPath();c.arc(gx,gy,gr,0,TAU);c.fill();
  c.strokeStyle=dark?"rgba(255,255,255,.16)":"rgba(16,24,40,.2)";c.lineWidth=.6;
  for(const s of parts){const q=s.p.map(P);c.beginPath();q.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.closePath();c.fillStyle=s.c;c.fill();c.stroke()}
  c.lineCap="round";
  [-46,-33,-20,-7,6,19,32].forEach((y,i)=>{const sp=i%2?.24:.42,a=P(T([Math.sin(-sp)*21.8,y,-Math.cos(sp)*21.8])),b=P(T([Math.sin(sp)*21.8,y,-Math.cos(sp)*21.8]));
   c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.strokeStyle=dark?"rgba(255,255,255,.7)":"rgba(16,24,40,.6)";c.lineWidth=i%2?1:1.6;c.stroke()});
  if(!reduced)raf=requestAnimationFrame(frame)};
 fit();ro=new ResizeObserver(()=>{fit();if(reduced)frame(0)});ro.observe(box);
 frame(t0)}
function render(){$("#app").innerHTML=ME?renderShell():renderLanding();UI.fx=0;if(ME)cancelAnimationFrame(raf);else{syringe();counters();fx()}}
const openLogin=()=>{modal($("#loginTpl").innerHTML);setTimeout(()=>$("#u")?.focus(),50)};
const portal=r=>{LR=r;render();openLogin()};
function fx(){
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.15});
 document.querySelectorAll(".rv").forEach(e=>io.observe(e));
 if(reduced)return;
 document.querySelectorAll(".tilt").forEach(e=>{
  e.addEventListener("mousemove",v=>{const r=e.getBoundingClientRect(),x=(v.clientX-r.left)/r.width-.5,y=(v.clientY-r.top)/r.height-.5;e.style.transform=`perspective(900px) rotateX(${(-y*8).toFixed(2)}deg) rotateY(${(x*8).toFixed(2)}deg) translateY(-4px)`});
  e.addEventListener("mouseleave",()=>{e.style.transform=""})})}
render();