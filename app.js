/* المشعان للأقمشة — واجهة العميل */
'use strict';
const $=s=>document.querySelector(s);
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,2000)}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
const COLOR_HEX={'اسود':'#111111','بلاك':'#111111','ابيض':'#ffffff','هوايت':'#ffffff','وايت':'#ffffff','احمر':'#c0392b','ريد':'#c0392b','ازرق':'#2e5fa3','بلو':'#2e5fa3','اخضر':'#27ae60','جرين':'#27ae60','اصفر':'#f1c40f','يلو':'#f1c40f','وردي':'#e91e63','بينك':'#e91e63','زهري':'#f8a5c2','بنفسجي':'#8e44ad','موف':'#8e44ad','بيج':'#e8dcc4','سكري':'#e8dcc4','بني':'#795548','براون':'#795548','رمادي':'#808080','جري':'#808080','جراي':'#808080','ذهبي':'#d4af37','جولد':'#d4af37','فضي':'#c0c0c0','برتقالي':'#e67e22','اورنج':'#e67e22','اورانج':'#e67e22','سماوي':'#5dade2','كحلي':'#1b2a4a','نيلي':'#2c3e50','عنابي':'#800000','نبيتي':'#722f37','زيتي':'#556b2f','كاكي':'#8a865d','بترولي':'#0e6e6e','تركواز':'#40e0d0','فوشيا':'#ff00ff','خردلي':'#b8860b','عسلي':'#c98a2c','كشمير':'#d2b48c','برونزي':'#a97142','نحاسي':'#b87333','مرجاني':'#ff7f50','خوخي':'#ffdab9','ليموني':'#d9e021','نعناعي':'#98ff98','لافندر':'#b57edc','لبني':'#f4e4c1'};
function colorHex(nm){
  if(/^#/.test(nm))return nm;
  const k=nm.replace(/[\u064B-\u0652]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');
  for(const key in COLOR_HEX){const kk=key.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');if(kk===k)return COLOR_HEX[key]}
  return '#888888';
}

let FABRICS=[];
let selType='الكل';
let pendingReceipt='';
function readReceiptImg(file){return new Promise((res,rej)=>{
  const r=new FileReader();
  r.onload=()=>{const img=new Image();
    img.onload=()=>{const mx=700,sc=Math.min(1,mx/Math.max(img.width,img.height));
      const cv=document.createElement('canvas');
      cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      res(cv.toDataURL('image/jpeg',0.7))};
    img.onerror=()=>rej(new Error('img'));img.src=r.result};
  r.onerror=()=>rej(new Error('read'));r.readAsDataURL(file)})}
const videoCache={}; // videoId -> objectURL

async function boot(){
  try{
    FABRICS=await FBFB.listFabrics();
    save('fb_fabrics_cache',FABRICS);
  }catch(e){
    FABRICS=load('fb_fabrics_cache',[]);
    if(FABRICS.length)toast('وضع عدم الاتصال — بيانات محفوظة');
  }
  renderTypes();renderFabrics();
}

/* ---------- الكتالوج ---------- */
function renderTypes(){
  const types=['الكل',...new Set(FABRICS.map(f=>f.type).filter(Boolean))];
  const w=$('#typeChips');w.innerHTML='';
  types.forEach(t=>{
    const b=document.createElement('button');b.className='chip'+(t===selType?' sel':'');b.textContent=t;
    b.onclick=()=>{selType=t;renderTypes();renderFabrics()};
    w.append(b);
  });
}
function renderFabrics(){
  const q=($('#searchBox').value||'').trim();
  const w=$('#fabricList');w.innerHTML='';
  const list=FABRICS.filter(f=>
    (selType==='الكل'||f.type===selType)&&
    (!q||f.name.includes(q)||(f.type||'').includes(q)));
  if(!list.length){w.innerHTML='<div class="empty" style="grid-column:1/-1">لا توجد أقمشة مطابقة</div>';return}
  list.forEach(f=>{
    const d=document.createElement('div');d.className='fabric-card';
    d.innerHTML=
      (f.photo?'<img loading="lazy" src="'+f.photo+'" alt="'+esc(f.name)+'">':'<div class="noimg">🧵</div>')+
      '<div class="fc-body">'+
      '<div class="fc-name">'+esc(f.name)+'</div>'+
      '<div class="fc-meta">'+(f.code?esc(f.code)+' — ':'')+esc(f.kind||'سادة')+' — '+esc(f.type||'')+'</div>'+
      (f.price?'<div class="fc-price">'+f.price+' <small>ر.س / '+esc(f.unit||'متر')+'</small></div>':'')+
      '<span class="badge '+(f.status==='متاح'?'ok':'out')+'">'+esc(f.status)+'</span>'+
      (f.video?'<span class="badge hasvid">▶ فيديو</span>':'')+
      '</div>';
    d.onclick=()=>openFabric(f);
    w.append(d);
  });
}

/* ---------- تفاصيل القماش ---------- */
async function openFabric(f){
  const d=$('#fabricDetail');
  const colors=(f.colors||'').split(/[,،\/]/).map(c=>c.trim()).filter(Boolean).map(c=>{const p=c.split('|');const nm=p[0];return{nm,hx:p[1]||colorHex(nm)}});
  d.innerHTML=
    '<div class="fd-media">'+
    (f.photo?'<img src="'+f.photo+'" alt="'+esc(f.name)+'">':'')+
    (f.video?'<div id="vidWrap" style="margin-top:10px"><button class="big-btn ghost" id="loadVid">▶ تحميل الفيديو</button></div>':'')+
    '</div>'+
    '<div class="fd-name">'+esc(f.name)+'</div>'+
    '<div class="fd-type">'+(f.code?'كود: '+esc(f.code)+' — ':'')+esc(f.kind||'سادة')+' — '+esc(f.type||'')+(f.status?' — '+esc(f.status):'')+'</div>'+
    (f.price?'<div class="fd-price">'+f.price+' ر.س / '+esc(f.unit||'متر')+'</div>':'')+
    (colors.length?'<div class="fd-colors">'+colors.map(c=>'<span class="color-dot" title="'+esc(c.nm)+'" style="background:'+esc(c.hx)+'"></span>').join('')+'</div>':'')+
    (f.note?'<div class="fd-note">'+esc(f.note)+'</div>':'')+
    (f.status==='متاح'?'<button class="big-btn primary" id="orderThis">احجز / اطلب تفصيل</button>':'<div class="muted" style="text-align:center;margin-top:10px">نفد حاليًا — تابعنا للتوفير من جديد</div>');
  $('#fabricModal').hidden=false;
  const ob=$('#orderThis');
  if(ob)ob.onclick=()=>{ $('#fabricModal').hidden=true; openOrder(f); };
  const lv=$('#loadVid');
  if(lv)lv.onclick=async()=>{
    lv.innerHTML='<span class="spinner"></span>جاري تحميل الفيديو...';
    try{
      let url=videoCache[f.video];
      if(!url){
        const b64=await FBFB.fetchVideo(f.video);
        const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
        url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
        videoCache[f.video]=url;
      }
      $('#vidWrap').innerHTML='<video controls playsinline preload="metadata" src="'+url+'"></video>';
    }catch(e){lv.textContent='تعذر تحميل الفيديو — جرب لاحقًا'}
  };
}

/* ---------- الطلب ---------- */
let currentFabric=null;
function openOrder(f){
  currentFabric=f;
  pendingReceipt='';$('#receiptPreview').innerHTML='';$('#oReceipt').value='';
  $('#oType').value='حجز قماش';$('#tailorNote').hidden=true;
  $('#orderFabricName').textContent='القماش: '+f.name+(f.price?' — '+f.price+' ر.س/'+(f.unit||'متر'):'');
  const isPiece=(f.unit||'متر')==='قطعة';
  $('#oQtyLbl').textContent=isPiece?'عدد القطع':'عدد الأمتار';
  $('#oMeters').placeholder=isPiece?'مثال: 1':'مثال: 3';
  $('#oMeters').step=isPiece?'1':'0.5';
  const me=load('fb_me',{});
  $('#oName').value=me.name||'';$('#oPhone').value=me.phone||'';
  $('#orderModal').hidden=false;
}
async function sendOrder(){
  const name=$('#oName').value.trim(), phone=$('#oPhone').value.trim();
  const meters=parseFloat($('#oMeters').value)||0;
  const notes=$('#oNotes').value.trim(), date=$('#oDate').value||'';
  if(name.length<2){toast('اكتب اسمك');return}
  if(phone.replace(/\D/g,'').length<9){toast('اكتب رقم جوال صحيح');return}
  if(meters<=0){toast((currentFabric.unit||'متر')==='قطعة'?'حدد عدد القطع':'حدد عدد الأمتار');return}
  if(!date){toast('حدد يوم الاستلام');return}
  const btn=$('#sendOrder');btn.disabled=true;btn.innerHTML='<span class="spinner"></span>جاري الإرسال...';
  try{
    const track=('AM'+Date.now().toString(36).toUpperCase().slice(-6));
    const orderType=$('#oType').value;
    await FBFB.addOrder({name,phone:FBFB.normPhone(phone),fabric:currentFabric.name,fabricId:currentFabric.id,kind:currentFabric.kind||'سادة',orderType,receipt:pendingReceipt,meters,unit:currentFabric.unit||'متر',notes,date,track});
    save('fb_me',{name,phone});
    $('#orderModal').hidden=true;
    $('#trackNum').textContent=track;
    const waMsg=['طلب جديد من تطبيق المشعان للأقمشة','رقم التتبع: '+track,'الاسم: '+name,'الجوال: '+FBFB.normPhone(phone),'القماش: '+currentFabric.name,'النوع: '+(currentFabric.kind||'سادة'),'الطلب: '+orderType,'الكمية: '+meters+' '+(currentFabric.unit||'متر'),'يوم الاستلام: '+date]
      .concat(orderType==='تفصيل'?['ملحوظة: هحضر للمحل لأخذ المقاسات وتفاصيل الموديل، ويتم التوجه للمصمم الموجود بالصالة بعد أخذ القماش — والمبلغ المحول يشمل فقط قيمة القماش']:[])
      .concat(notes?['ملاحظات: '+notes]:[])
      .concat(pendingReceipt?['✅ صورة التحويل مرفقة مع الطلب']:[]).join('\n');
    $('#waSend').href='https://wa.me/966539826606?text='+encodeURIComponent(waMsg);
    $('#doneModal').hidden=false;
    $('#oNotes').value='';$('#oMeters').value='';$('#oDate').value='';
  }catch(e){
    toast('تعذر إرسال الطلب — تأكد من الاتصال وجرب تاني');
  }
  btn.disabled=false;btn.textContent='إرسال الطلب';
}

/* ---------- تتبع الطلبات ---------- */
const ST={new:['جديد','st-new'],sewing:['قيد التفصيل','st-sewing'],ready:['جاهز للاستلام','st-ready'],done:['اتسلّم','st-done']};
async function trackOrders(){
  const phone=$('#trackPhone').value.trim(), pin=$('#trackPin').value.trim();
  if(phone.replace(/\D/g,'').length<9){toast('اكتب رقم جوال صحيح');return}
  if(pin.length<4){toast('اكتب PIN من 4 أرقام على الأقل');return}
  const btn=$('#trackBtn');btn.disabled=true;btn.innerHTML='<span class="spinner"></span>لحظة...';
  try{
    await FBFB.custSignIn(phone,pin);
    const orders=await FBFB.myOrders(phone);
    const w=$('#myOrders');
    if(!orders.length){w.innerHTML='<div class="empty">لا توجد طلبات على هذا الرقم</div>'}
    else{
      w.innerHTML=orders.map(o=>{
        const st=ST[o.status]||ST.new;
        return '<div class="order-card">'+
          '<div class="order-head"><span class="order-fabric">'+esc(o.fabric)+'</span>'+
          '<span class="order-track">'+esc(o.track)+'</span></div>'+
          '<div class="muted small">'+esc(o.orderType||'حجز قماش')+' — '+o.meters+' متر'+(o.date?' — استلام '+esc(o.date):'')+(o.receipt?' — ✅ إيصال مرفق':'')+'</div>'+
          '<div class="order-status"><span class="status-pill '+st[1]+'">'+st[0]+'</span></div>'+
          (o.notes?'<div class="order-notes">'+esc(o.notes)+'</div>':'')+
          '</div>';
      }).join('');
    }
  }catch(e){
    toast('تعذر الجلب — تأكد من الرقم والـ PIN');
  }
  btn.disabled=false;btn.textContent='عرض طلباتي';
}

/* ---------- ربط ---------- */
function show(name){
  const inApp=name!=='welcome';
  $('#hero').hidden=inApp;$('#topbar').hidden=!inApp;$('#tabbar').hidden=!inApp;
  $('#view-welcome').hidden=name!=='welcome';
  $('#view-catalog').hidden=name!=='catalog';
  $('#view-track').hidden=name!=='track';
  document.querySelectorAll('.tabt').forEach(x=>x.classList.toggle('active',x.dataset.view===name));
  window.scrollTo(0,0);
}
document.querySelectorAll('.tabt').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));
$('#goCatalog').addEventListener('click',()=>show('catalog'));
$('#goTrack').addEventListener('click',()=>show('track'));
$('#searchBox').addEventListener('input',renderFabrics);
$('#closeFabric').addEventListener('click',()=>$('#fabricModal').hidden=true);
$('#closeOrder').addEventListener('click',()=>$('#orderModal').hidden=true);
$('#sendOrder').addEventListener('click',sendOrder);
$('#oType').addEventListener('change',e=>{$('#tailorNote').hidden=e.target.value!=='تفصيل'});
$('#oReceipt').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;
  try{pendingReceipt=await readReceiptImg(f);
    $('#receiptPreview').innerHTML='<img src="'+pendingReceipt+'" style="max-width:120px;border-radius:10px">';}
  catch(err){toast('تعذر قراءة الصورة')}
});
$('#trackBtn').addEventListener('click',trackOrders);
$('#doneOk').addEventListener('click',()=>{$('#doneModal').hidden=true;show('track')});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
boot();
