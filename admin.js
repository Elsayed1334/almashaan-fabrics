/* المشعان للأقمشة — لوحة صاحب المحل */
'use strict';
const $=s=>document.querySelector(s);
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,2000)}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}

let FABRICS=[],ORDERS=[],editing=null,pendingPhoto='',pendingVideoFile=null,keepVideo='';

/* ---------- دخول ---------- */
async function login(){
  const btn=$('#loginBtn');btn.disabled=true;btn.innerHTML='<span class="spinner"></span>لحظة...';
  try{
    await FBFB.staffSignIn($('#admUser').value.trim(),$('#admPass').value);
    const role=await FBFB.myRole();
    if(role!=='admin'){toast('هذا الحساب ليس حساب مدير');FBFB.saveSess(null);}
    else{enterPanel();}
  }catch(e){toast('بيانات الدخول غير صحيحة')}
  btn.disabled=false;btn.textContent='دخول';
}
async function tryRestore(){
  if(!FBFB.sess())return;
  try{const role=await FBFB.myRole();if(role==='admin')enterPanel();}catch(e){}
}
function enterPanel(){
  $('#loginView').hidden=true;$('#panelView').hidden=false;
  refreshFabrics();refreshOrders();
  setInterval(refreshOrders,60000);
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
      '<div class="fc-meta">'+esc(f.type||'')+(f.price?' — '+f.price+' ر.س/م':'')+'</div>'+
      '<span class="badge '+(f.status==='متاح'?'ok':'out')+'">'+esc(f.status)+'</span>'+
      (f.video?'<span class="badge hasvid">▶</span>':'')+'</div>';
    d.onclick=()=>openForm(f);
    w.append(d);
  });
}
function openForm(f){
  editing=f||null;pendingPhoto=f?f.photo:'';pendingVideoFile=null;keepVideo=f?f.video:'';
  $('#fabricFormTitle').textContent=f?'تعديل قماش':'قماش جديد';
  $('#fName').value=f?f.name:'';$('#fType').value=f?f.type:'';
  $('#fPrice').value=f&&f.price?f.price:'';$('#fColors').value=f?f.colors:'';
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
    const data={name,type:$('#fType').value.trim(),price:parseFloat($('#fPrice').value)||0,
      colors:$('#fColors').value.trim(),status:$('#fStatus').value,note:$('#fNote').value.trim(),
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
    ORDERS=await FBFB.listOrders();renderOrders();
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
      '<div class="muted small">'+esc(o.name)+' — '+esc(o.phone)+'</div>'+
      '<div class="muted small">'+o.meters+' متر'+(o.date?' — استلام '+esc(o.date):'')+'</div>'+
      (o.notes?'<div class="order-notes">'+esc(o.notes)+'</div>':'')+
      '<div class="order-status" style="display:flex;gap:8px;align-items:center">'+
      '<span class="status-pill '+st[1]+'">'+st[0]+'</span>'+
      (next?'<button class="chip" data-adv="'+o.id+'" data-to="'+next+'">'+NEXT_LBL[o.status]+' ←</button>':'')+
      '</div></div>';
  }).join('');
}

/* ---------- ربط ---------- */
$('#loginBtn').addEventListener('click',login);
$('#admPass').addEventListener('keydown',e=>{if(e.key==='Enter')login()});
document.querySelectorAll('[data-aview]').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('[data-aview]').forEach(x=>x.classList.toggle('active',x===b));
  $('#aview-fabrics').hidden=b.dataset.aview!=='fabrics';
  $('#aview-orders').hidden=b.dataset.aview!=='orders';
}));
$('#addFabricBtn').addEventListener('click',()=>openForm(null));
$('#closeFabricForm').addEventListener('click',()=>$('#fabricFormModal').hidden=true);
$('#saveFabricBtn').addEventListener('click',saveFabric);
$('#delFabricBtn').addEventListener('click',delFabric);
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
$('#admOrderList').addEventListener('click',async e=>{
  const id=e.target.dataset&&e.target.dataset.adv,to=e.target.dataset&&e.target.dataset.to;
  if(id&&to){try{await FBFB.setOrderStatus(id,to);refreshOrders();}catch(err){toast('تعذر التحديث')}}
});
tryRestore();
