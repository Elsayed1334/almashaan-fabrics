/* المشعان للأقمشة — لوحة المحل (مدير + موظفين بصلاحيات) */
'use strict';
const $=s=>document.querySelector(s);
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,2000)}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','&gt;':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}

let FABRICS=[],ORDERS=[],EMPS=[],editing=null,pendingPhoto='',pendingVideoFile=null,keepVideo='';
let ME={role:null,name:''}; // admin | sada | matraz
const KIND_LBL={sada:'سادة',matraz:'مطرز'};

/* ---------- دخول ---------- */
let loginTab='admin';
function switchLoginTab(t){
  loginTab=t;
  document.querySelectorAll('[data-ltab]').forEach(b=>b.classList.toggle('active',b.dataset.ltab===t));
  $('#loginHint').textContent=t==='admin'?'نفس بيانات دخولك في تطبيق بيوتي سنتر.':'اسم المستخدم وكلمة المرور اللي المدير سجّلك بيهم.';
}
async function login(){
  const btn=$('#loginBtn');btn.disabled=true;btn.innerHTML='<span class="spinner"></span>لحظة...';
  try{
    if(loginTab==='admin'){
      await FBFB.staffSignIn($('#admUser').value.trim(),$('#admPass').value);
      const role=await FBFB.myRole();
      if(role!=='admin'){toast('هذا الحساب ليس حساب مدير');FBFB.saveSess(null);}
      else{ME={role:'admin',name:'المدير'};enterPanel();}
    }else{
      const me=await FBFB.empSignIn($('#admUser').value.trim(),$('#admPass').value);
      if(!me.role){toast('هذا الحساب ليس حساب موظف');FBFB.saveSess(null);}
      else{ME={role:me.role,name:me.name||'موظف'};enterPanel();}
    }
  }catch(e){toast('بيانات الدخول غير صحيحة')}
  btn.disabled=false;btn.textContent='دخول';
}
async function tryRestore(){
  if(!FBFB.sess())return;
  try{
    const role=await FBFB.myRole();
    if(role==='admin'){ME={role:'admin',name:'المدير'};enterPanel();return}
  }catch(e){}
  try{
    const me=await FBFB.empMe();
    if(me&&me.role){ME={role:me.role,name:me.name||'موظف'};enterPanel()}
  }catch(e){}
}
function enterPanel(){
  $('#loginView').hidden=true;$('#panelView').hidden=false;
  const isAdm=ME.role==='admin';
  // الموظف يشوف الطلبات بس
  document.querySelector('[data-aview="fabrics"]').hidden=!isAdm;
  $('#empsTab').hidden=!isAdm;
  if(isAdm){refreshFabrics();refreshEmps();switchAview('fabrics')}
  else switchAview('orders');
  refreshOrders();
  setInterval(refreshOrders,60000);
}
function switchAview(v){
  document.querySelectorAll('[data-aview]').forEach(x=>x.classList.toggle('active',x.dataset.aview===v));
  $('#aview-fabrics').hidden=v!=='fabrics';
  $('#aview-orders').hidden=v!=='orders';
  $('#aview-emps').hidden=v!=='emps';
}

/* ---------- الأقمشة ---------- */
async function refreshFabrics(){
  try{FABRICS=await FBFB.listFabrics();renderAdmFabrics();}catch(e){toast('تعذر جلب الأقمشة')}
}
function renderAdmFabrics(){
  const w=$('#admFabricList');w.innerHTML='';
  if(!FABRICS.length){w.innerHTML='<div class="empty" style="grid-column:1/-1">لا توجد أقمشة بعد — ضيف أول قماش</div>';return}
  FABRICS.forEach(f=>{
    const d=document.createElement('div');d.className='fabric-card';
    d.innerHTML=
      (f.photo?'<img loading="lazy" src="'+f.photo+'">':'<div class="noimg">🧵</div>')+
      '<div class="fc-body"><div class="fc-name">'+esc(f.name)+'</div>'+
      '<div class="fc-meta">'+(f.code?'كود: '+esc(f.code)+' — ':'')+esc(f.kind||'سادة')+' — '+esc(f.type||'')+(f.price?' — '+f.price+' ر.س/م':'')+'</div>'+
      '<span class="badge '+(f.status==='متاح'?'ok':'out')+'">'+esc(f.status)+'</span>'+
      (f.video?'<span class="badge hasvid">▶</span>':'')+'</div>';
    d.onclick=()=>openForm(f);
    w.append(d);
  });
}
function openForm(f){
  editing=f||null;pendingPhoto=f?f.photo:'';pendingVideoFile=null;keepVideo=f?f.video:'';
  $('#fabricFormTitle').textContent=f?'تعديل قماش':'قماش جديد';
  $('#fName').value=f?f.name:'';$('#fCode').value=f?f.code||'':'';$('#fKind').value=f?f.kind||'سادة':'سادة';
  $('#fType').value=f?f.type:'';
  $('#fPrice').value=f&&f.price?f.price:'';$('#fUnit').value=(f&&f.unit)||'متر';
  colorRows(f?f.colors:'');
  $('#fStatus').value=f?f.status:'متاح';$('#fNote').value=f?f.note:'';
  $('#photoPreview').innerHTML=pendingPhoto?'<img src="'+pendingPhoto+'" style="max-width:140px;border-radius:10px">':'';
  $('#videoInfo').textContent=f&&f.video?'يوجد فيديو محفوظ — اختر ملفًا جديدًا لاستبداله':'';
  $('#fPhoto').value='';$('#fVideo').value='';
  $('#delFabricBtn').hidden=!f;
  $('#fabricFormModal').hidden=false;
}
function readPhoto(file){return new Promise((res,rej)=>{
  const r=new FileReader();
  r.onload=()=>{const img=new Image();
    img.onload=()=>{const mx=800,sc=Math.min(1,mx/Math.max(img.width,img.height));
      const cv=document.createElement('canvas');
      cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      res(cv.toDataURL('image/jpeg',0.72))};
    img.onerror=()=>rej(new Error('img'));img.src=r.result};
  r.onerror=()=>rej(new Error('read'));r.readAsDataURL(file)})}
function readB64(file){return new Promise((res,rej)=>{
  const r=new FileReader();
  r.onload=()=>res(String(r.result).split(',')[1]||'');
  r.onerror=()=>rej(new Error('read'));r.readAsDataURL(file)})}

function addColorRow(nm,hx){
  const row=document.createElement('div');
  row.style.cssText='display:flex;gap:8px;align-items:center;margin-top:6px';
  row.innerHTML='<input type="color" class="cPick" value="'+(hx||'#000000')+'" style="width:44px;height:38px;padding:2px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer">'+
    '<input type="text" class="cName" placeholder="اسم اللون (اختياري)" value="'+(nm||'').replace(/"/g,'&quot;')+'" style="flex:1">'+
    '<button type="button" class="cDel" style="background:none;border:none;font-size:1.1rem;cursor:pointer;color:#999">✕</button>';
  row.querySelector('.cDel').onclick=()=>{row.remove()};
  const pick=row.querySelector('.cPick'), nameInp=row.querySelector('.cName');
  nameInp.addEventListener('input',()=>{
    const nm=nameInp.value.trim();
    if(!nm)return;
    const g=guessHex(nm);
    if(g!=='#000000'||/^#/.test(nm)) pick.value=g;
  });
  $('#colorsList').appendChild(row);
}
const COLOR_HEX={'اسود':'#111111','بلاك':'#111111','ابيض':'#ffffff','هوايت':'#ffffff','وايت':'#ffffff','احمر':'#c0392b','ريد':'#c0392b','ازرق':'#2e5fa3','بلو':'#2e5fa3','اخضر':'#27ae60','جرين':'#27ae60','اصفر':'#f1c40f','يلو':'#f1c40f','وردي':'#e91e63','بينك':'#e91e63','زهري':'#f8a5c2','بنفسجي':'#8e44ad','موف':'#8e44ad','بيج':'#e8dcc4','سكري':'#e8dcc4','بني':'#795548','براون':'#795548','رمادي':'#808080','جري':'#808080','جراي':'#808080','ذهبي':'#d4af37','جولد':'#d4af37','فضي':'#c0c0c0','برتقالي':'#e67e22','اورنج':'#e67e22','اورانج':'#e67e22','سماوي':'#5dade2','كحلي':'#1b2a4a','نيلي':'#2c3e50','عنابي':'#800000','نبيتي':'#722f37','زيتي':'#556b2f','كاكي':'#8a865d','بترولي':'#0e6e6e','تركواز':'#40e0d0','فوشيا':'#ff00ff','خردلي':'#b8860b','عسلي':'#c98a2c','كشمير':'#d2b48c','برونزي':'#a97142','نحاسي':'#b87333','مرجاني':'#ff7f50','خوخي':'#ffdab9','ليموني':'#d9e021','نعناعي':'#98ff98','لافندر':'#b57edc','لبني':'#f4e4c1'};
function guessHex(nm){
  if(/^#/.test(nm))return nm;
  const k=nm.replace(/[\u064B-\u0652]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');
  for(const key in COLOR_HEX){const kk=key.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');if(kk===k)return COLOR_HEX[key]}
  return '#000000';
}
function colorRows(csv){
  $('#colorsList').innerHTML='';
  const items=(csv||'').split(/[,،\/]/).map(c=>c.trim()).filter(Boolean);
  if(!items.length){addColorRow('','#000000');return}
  items.forEach(c=>{const p=c.split('|');addColorRow(p[1]?p[0]:(/^#/.test(p[0])?'':p[0]),p[1]||guessHex(p[0]))});
}
function collectColors(){
  return [...document.querySelectorAll('#colorsList > div')].map(r=>{
    const hx=r.querySelector('.cPick').value,nm=r.querySelector('.cName').value.trim();
    return nm?nm+'|'+hx:hx;
  }).join(',');
}
async function saveFabric(){
  const name=$('#fName').value.trim();
  if(name.length<2){toast('اكتب اسم القماش');return}
  const btn=$('#saveFabricBtn');btn.disabled=true;btn.innerHTML='<span class="spinner"></span>جاري الحفظ...';
  try{
    let videoId=keepVideo;
    if(pendingVideoFile){
      if(pendingVideoFile.size>12*1024*1024){toast('الفيديو أكبر من 12MB — قصّره وجرب');btn.disabled=false;btn.textContent='حفظ القماش';return}
      btn.innerHTML='<span class="spinner"></span>جاري رفع الفيديو...';
      const b64=await readB64(pendingVideoFile);
      videoId=await FBFB.uploadVideo(b64);
    }
    const data={name,code:$('#fCode').value.trim(),kind:$('#fKind').value,type:$('#fType').value.trim(),price:parseFloat($('#fPrice').value)||0,
      colors:collectColors(),unit:$('#fUnit').value,status:$('#fStatus').value,note:$('#fNote').value.trim(),
      photo:pendingPhoto,video:videoId,created:editing?editing.created:new Date().toISOString()};
    if(editing)await FBFB.updateFabric(editing.id,data);
    else await FBFB.addFabric(data);
    $('#fabricFormModal').hidden=true;
    toast('اتحفظ ✅');refreshFabrics();
  }catch(e){toast('تعذر الحفظ — جرب تاني')}
  btn.disabled=false;btn.textContent='حفظ القماش';
}
async function delFabric(){
  if(!editing)return;
  if(!confirm('تحذف «'+editing.name+'» نهائيًا؟'))return;
  try{await FBFB.delFabric(editing.id);$('#fabricFormModal').hidden=true;toast('اتحذف');refreshFabrics();}
  catch(e){toast('تعذر الحذف')}
}

/* ---------- الطلبات ---------- */
const ST={new:['جديد','st-new'],sewing:['قيد التفصيل','st-sewing'],ready:['جاهز','st-ready'],done:['اتسلّم','st-done']};
const NEXT={new:'sewing',sewing:'ready',ready:'done'};
const NEXT_LBL={new:'ابدأ التفصيل',sewing:'جهّز للاستلام',ready:'تسليم'};
async function refreshOrders(){
  try{
    ORDERS=ME.role==='admin'?await FBFB.listOrders():await FBFB.listOrdersByKind(KIND_LBL[ME.role]||ME.role);
    renderOrders();
    const n=ORDERS.filter(o=>o.status==='new').length;
    $('#newCount').textContent=n?'('+n+')':'';
  }catch(e){}
}
function renderOrders(){
  const w=$('#admOrderList');
  if(!ORDERS.length){w.innerHTML='<div class="empty">لا توجد طلبات بعد</div>';return}
  w.innerHTML=ORDERS.map(o=>{
    const st=ST[o.status]||ST.new;
    const next=NEXT[o.status];
    return '<div class="order-card">'+
      '<div class="order-head"><span class="order-fabric">'+esc(o.fabric)+'</span>'+
      '<span class="order-track">'+esc(o.track)+'</span></div>'+
      '<div class="muted small">'+esc(o.kind||'سادة')+' — '+esc(o.orderType||'حجز قماش')+(o.seller?' — البائع: '+esc(o.seller):'')+'</div>'+
      (o.receipt?'<img class="order-receipt" loading="lazy" src="'+o.receipt+'" data-rcpt="'+o.id+'">':'')+
      '<div class="muted small">'+esc(o.name)+' — '+esc(o.phone)+'</div>'+
      '<div class="muted small">'+o.meters+' متر'+(o.date?' — استلام '+esc(o.date):'')+'</div>'+
      (o.notes?'<div class="order-notes">'+esc(o.notes)+'</div>':'')+
      '<div class="order-status" style="display:flex;gap:8px;align-items:center">'+
      '<span class="status-pill '+st[1]+'">'+st[0]+'</span>'+
      (next?'<button class="chip" data-adv="'+o.id+'" data-to="'+next+'">'+NEXT_LBL[o.status]+' ←</button>':'')+
      '</div></div>';
  }).join('');
}

/* ---------- الموظفين ---------- */
async function refreshEmps(){
  try{
    EMPS=await FBFB.listEmps();
    const w=$('#empList');
    w.innerHTML=EMPS.length?EMPS.map(u=>
      '<div class="card" style="display:flex;align-items:center;gap:10px;padding:12px 14px">'+
      '<b style="flex:1">'+esc(u.name)+' <span class="muted">('+esc(u.username)+') — '+esc(KIND_LBL[u.role]||u.role)+'</span></b>'+
      '<button class="chip" data-delemp="'+u.uid+'" data-ename="'+esc(u.name)+'">حذف</button></div>'
    ).join(''):'<div class="empty">لا يوجد موظفين بعد</div>';
  }catch(e){}
}
async function addEmp(){
  const u=$('#eUser').value.trim(),n=$('#eName').value.trim(),p=$('#ePass').value,r=$('#eRole').value;
  if(u.length<2){toast('اكتب اسم المستخدم');return}
  if(n.length<2){toast('اكتب اسم الموظف');return}
  if(p.length<6){toast('كلمة المرور 6 أحرف على الأقل');return}
  const btn=$('#addEmpBtn');btn.disabled=true;
  try{
    await FBFB.addEmp(u,n,p,r);
    $('#eUser').value='';$('#eName').value='';$('#ePass').value='';
    toast('اتضاف ✅');refreshEmps();
  }catch(e){toast('تعذر الإضافة — ممكن اسم المستخدم مستخدم قبل كده')}
  btn.disabled=false;
}

/* ---------- ربط ---------- */
document.querySelectorAll('[data-ltab]').forEach(b=>b.addEventListener('click',()=>switchLoginTab(b.dataset.ltab)));
$('#loginBtn').addEventListener('click',login);
$('#admPass').addEventListener('keydown',e=>{if(e.key==='Enter')login()});
document.querySelectorAll('[data-aview]').forEach(b=>b.addEventListener('click',()=>switchAview(b.dataset.aview)));
$('#addFabricBtn').addEventListener('click',()=>openForm(null));
$('#closeFabricForm').addEventListener('click',()=>$('#fabricFormModal').hidden=true);
$('#saveFabricBtn').addEventListener('click',saveFabric);
$('#addColorBtn').addEventListener('click',()=>addColorRow('','#000000'));
$('#delFabricBtn').addEventListener('click',delFabric);
$('#addEmpBtn').addEventListener('click',addEmp);
$('#empList').addEventListener('click',async e=>{
  const uid=e.target.dataset&&e.target.dataset.delemp;
  if(!uid)return;
  if(!confirm('تحذف الموظف «'+(e.target.dataset.ename||'')+'»؟ لن يقدر يدخل تاني.'))return;
  try{await FBFB.delEmp(uid);refreshEmps();}catch(err){toast('تعذر الحذف')}
});
$('#fPhoto').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;
  try{pendingPhoto=await readPhoto(f);
    $('#photoPreview').innerHTML='<img src="'+pendingPhoto+'" style="max-width:140px;border-radius:10px">';}
  catch(err){toast('تعذر قراءة الصورة')}
});
$('#fVideo').addEventListener('change',e=>{
  const f=e.target.files[0];pendingVideoFile=f||null;
  $('#videoInfo').textContent=f?('ملف جاهز للرفع: '+(f.size/1048576).toFixed(1)+'MB'):'';
});
$('#admOrderList').addEventListener('click',e=>{
  const rid=e.target.dataset&&e.target.dataset.rcpt;
  if(rid){const o=ORDERS.find(x=>x.id===rid);if(o&&o.receipt){const w=window.open('','_blank');w.document.write('<img src="'+o.receipt+'" style="max-width:100%">');}return}
});
$('#admOrderList').addEventListener('click',async e=>{
  const id=e.target.dataset&&e.target.dataset.adv,to=e.target.dataset&&e.target.dataset.to;
  if(id&&to){try{await FBFB.setOrderStatus(id,to,ME.name);refreshOrders();}catch(err){toast('تعذر التحديث')}}
});
tryRestore();
