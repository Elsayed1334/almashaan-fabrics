// طبقة Firestore + Firebase Auth عبر REST — مشروع beauty-center-9ea55 (مجموعات المشعان للأقمشة)
window.FBFB=(function(){
const KEY='AIzaSyBNl5VQKROndCfSU_rJkBsPnDnozosGLNs';
const BASE='https://firestore.googleapis.com/v1/projects/beauty-center-9ea55/databases/(default)/documents';
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts';
const enc=v=>({stringValue:String(v)});

// ---------- الجلسة ----------
function sess(){try{return JSON.parse(sessionStorage.getItem('fb_auth')||'null')}catch(e){return null}}
function saveSess(a){if(a)sessionStorage.setItem('fb_auth',JSON.stringify(a));else sessionStorage.removeItem('fb_auth')}
async function signIn(email,password){
 const r=await fetch(AUTH+':signInWithPassword?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'auth');
 const a={uid:j.localId,idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000-60000};saveSess(a);return a}
async function signUp(email,password){
 const r=await fetch(AUTH+':signUp?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'signup');
 const a={uid:j.localId,idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000-60000};saveSess(a);return a}
async function token(){
 const a=sess();if(!a)throw new Error('no session');
 if(Date.now()<a.exp)return a.idToken;
 const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+KEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refreshToken)});
 const j=await r.json();if(!r.ok){saveSess(null);throw new Error('refresh')}
 const na={uid:j.user_id,idToken:j.id_token,refreshToken:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000-60000};saveSess(na);return na.idToken}
async function afetch(url,opt){
 const t=await token();
 opt=opt||{};opt.headers=Object.assign({},opt.headers,{Authorization:'Bearer '+t});
 return fetch(url,opt)}
function normPhone(p){let d=String(p).replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='966'+d.slice(1);return d}
function staffEmail(u){u=String(u).toLowerCase();return u.includes('@')?u:u+'@staff.beautycenter.app'}
async function staffSignIn(username,password){return await signIn(staffEmail(username),password)}
function custEmail(phone){return 'c'+normPhone(phone)+'@cust.almashaan.app'}
function custPass(pin){return 'fb'+String(pin)+'!x'}
async function custSignIn(phone,pin){
 try{return await signIn(custEmail(phone),custPass(pin))}
 catch(e){return await signUp(custEmail(phone),custPass(pin))}}
function isAdminSess(){
 const a=sess();return a&&a.email&&false} // يتحدد من bc_staff في admin.js
async function myRole(){
 const a=sess();if(!a)return null;
 const r=await afetch(BASE+'/bc_staff/'+a.uid+'?key='+KEY);
 if(!r.ok)return null;
 const j=await r.json();return (j.fields&&j.fields.role&&j.fields.role.stringValue)||null}

// ---------- الأقمشة ----------
function fdoc(f){return{name:enc(f.name),code:enc(f.code||''),kind:enc(f.kind||'سادة'),type:enc(f.type||''),price:{doubleValue:+f.price||0},colors:enc(f.colors||''),status:enc(f.status||'متاح'),photo:enc(f.photo||''),video:enc(f.video||''),note:enc(f.note||''),created:enc(f.created||new Date().toISOString())}}
function fdec(d){const f=d.fields||{};return{id:d.name.split('/').pop(),name:(f.name||{}).stringValue||'',code:(f.code||{}).stringValue||'',kind:(f.kind||{}).stringValue||'سادة',type:(f.type||{}).stringValue||'',price:+((f.price||{}).doubleValue||(f.price||{}).integerValue||0),colors:(f.colors||{}).stringValue||'',status:(f.status||{}).stringValue||'متاح',photo:(f.photo||{}).stringValue||'',video:(f.video||{}).stringValue||'',note:(f.note||{}).stringValue||'',created:(f.created||{}).stringValue||''}}
async function listFabrics(){
 const r=await fetch(BASE+'/fb_fabrics?key='+KEY+'&pageSize=1000');
 if(!r.ok)throw new Error('list');
 const j=await r.json();return(j.documents||[]).map(fdec).sort((a,b)=>(b.created>a.created?1:-1))}
async function addFabric(f){
 const r=await afetch(BASE+'/fb_fabrics?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:fdoc(f)})});
 if(!r.ok)throw new Error('add');return fdec(await r.json())}
async function updateFabric(id,f){
 const mask='updateMask.fieldPaths=name&updateMask.fieldPaths=code&updateMask.fieldPaths=kind&updateMask.fieldPaths=type&updateMask.fieldPaths=price&updateMask.fieldPaths=colors&updateMask.fieldPaths=status&updateMask.fieldPaths=photo&updateMask.fieldPaths=video&updateMask.fieldPaths=note';
 const r=await afetch(BASE+'/fb_fabrics/'+id+'?key='+KEY+'&'+mask,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:fdoc(f)})});
 if(!r.ok)throw new Error('upd');return fdec(await r.json())}
async function delFabric(id){
 const r=await afetch(BASE+'/fb_fabrics/'+id+'?key='+KEY,{method:'DELETE'});
 if(!r.ok)throw new Error('del')}

// ---------- الفيديو مقطعًا (بديل Storage) ----------
function rid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
async function uploadVideo(b64){ // b64 كامل — يتقسم لقطع ~700KB
 const vid=rid(),CH=700*1024,chunks=[];
 for(let i=0;i<b64.length;i+=CH)chunks.push(b64.slice(i,i+CH));
 const r=await afetch(BASE+'/fb_media/'+vid+'?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{count:{integerValue:String(chunks.length)},created:enc(new Date().toISOString())}})});
 if(!r.ok)throw new Error('vmeta');
 for(let i=0;i<chunks.length;i++){
  const cr=await afetch(BASE+'/fb_media/'+vid+'/chunks/c'+i+'?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{d:enc(chunks[i])}})});
  if(!cr.ok)throw new Error('vchunk'+i)}
 return vid}
async function fetchVideo(vid){
 const r=await fetch(BASE+'/fb_media/'+vid+'?key='+KEY);
 if(!r.ok)throw new Error('vmeta');
 const j=await r.json();const n=+((j.fields||{}).count||{}).integerValue||0;
 const parts=[];
 for(let i=0;i<n;i++){
  const cr=await fetch(BASE+'/fb_media/'+vid+'/chunks/c'+i+'?key='+KEY);
  if(!cr.ok)throw new Error('vchunk'+i);
  const cj=await cr.json();parts.push((cj.fields||{}).d.stringValue||'')}
 return parts.join('')}

// ---------- الطلبات ----------
function odoc(o){return{name:enc(o.name),phone:enc(o.phone),fabric:enc(o.fabric),fabricId:enc(o.fabricId||''),kind:enc(o.kind||'سادة'),seller:enc(o.seller||''),orderType:enc(o.orderType||'حجز قماش'),receipt:enc(o.receipt||''),meters:{doubleValue:+o.meters||0},notes:enc(o.notes||''),date:enc(o.date||''),status:enc(o.status||'new'),track:enc(o.track),created:enc(o.created||new Date().toISOString())}}
function odec(d){const f=d.fields||{};return{id:d.name.split('/').pop(),name:(f.name||{}).stringValue||'',phone:(f.phone||{}).stringValue||'',fabric:(f.fabric||{}).stringValue||'',fabricId:(f.fabricId||{}).stringValue||'',kind:(f.kind||{}).stringValue||'',seller:(f.seller||{}).stringValue||'',orderType:(f.orderType||{}).stringValue||'',receipt:(f.receipt||{}).stringValue||'',meters:+((f.meters||{}).doubleValue||(f.meters||{}).integerValue||0),notes:(f.notes||{}).stringValue||'',date:(f.date||{}).stringValue||'',status:(f.status||{}).stringValue||'new',track:(f.track||{}).stringValue||'',created:(f.created||{}).stringValue||''}}
async function addOrder(o){
 const r=await fetch(BASE+'/fb_orders?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:odoc(o)})});
 if(!r.ok)throw new Error('order');return odec(await r.json())}
async function listOrders(){
 const r=await afetch(BASE+'/fb_orders?key='+KEY+'&pageSize=1000');
 if(!r.ok)throw new Error('olist');
 const j=await r.json();return(j.documents||[]).map(odec).sort((a,b)=>(b.created>a.created?1:-1))}
async function myOrders(phone){
 const q={structuredQuery:{from:[{collectionId:'fb_orders'}],where:{fieldFilter:{field:{fieldPath:'phone'},op:'EQUAL',value:{stringValue:normPhone(phone)}}},limit:100}};
 const r=await afetch(BASE+':runQuery?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)});
 if(!r.ok)throw new Error('myorders');
 const j=await r.json();return j.filter(x=>x.document).map(x=>odec(x.document)).sort((a,b)=>(b.created>a.created?1:-1))}
async function setOrderStatus(id,st,seller){
 const fields={status:enc(st)};let mask='updateMask.fieldPaths=status';
 if(seller){fields.seller=enc(seller);mask+='&updateMask.fieldPaths=seller'}
 const r=await afetch(BASE+'/fb_orders/'+id+'?key='+KEY+'&'+mask,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields})});
 if(!r.ok)throw new Error('ost')}
async function listOrdersByKind(kind){
 const q={structuredQuery:{from:[{collectionId:'fb_orders'}],where:{fieldFilter:{field:{fieldPath:'kind'},op:'EQUAL',value:{stringValue:kind}}},limit:500}};
 const r=await afetch(BASE+':runQuery?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)});
 if(!r.ok)throw new Error('olist');
 const j=await r.json();return j.filter(x=>x.document).map(x=>odec(x.document)).sort((a,b)=>(b.created>a.created?1:-1))}

// ---------- موظفو المحل (صلاحيات سادة/مطرز) ----------
function empEmail(u){u=String(u).toLowerCase();return u.includes('@')?u:u+'@staff.almashaan.app'}
async function empSignIn(username,password){
 const a=await signIn(empEmail(username),password);
 const r=await afetch(BASE+'/fb_staff/'+a.uid+'?key='+KEY);
 if(!r.ok){saveSess(null);throw new Error('nostaff')}
 const j=await r.json();const f=j.fields||{};
 return{role:(f.role||{}).stringValue||'',name:(f.name||{}).stringValue||''}}
async function empMe(){
 const a=sess();if(!a)return null;
 const r=await afetch(BASE+'/fb_staff/'+a.uid+'?key='+KEY);
 if(!r.ok)return null;
 const j=await r.json();const f=j.fields||{};
 return{role:(f.role||{}).stringValue||'',name:(f.name||{}).stringValue||''}}
async function addEmp(username,name,password,role){
 const keep=sess();
 const a=await signUp(empEmail(username),password);
 saveSess(keep);
 const f={name:enc(name),username:enc(username),role:enc(role)};
 const r=await afetch(BASE+'/fb_staff/'+a.uid+'?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});
 if(!r.ok)throw new Error('save')}
async function listEmps(){
 const r=await afetch(BASE+'/fb_staff?key='+KEY+'&pageSize=200');if(!r.ok)throw new Error('emps');
 const j=await r.json();return(j.documents||[]).map(d=>({uid:d.name.split('/').pop(),name:(d.fields.name||{}).stringValue||'',username:(d.fields.username||{}).stringValue||'',role:(d.fields.role||{}).stringValue||''}))}
async function delEmp(uid){
 const r=await afetch(BASE+'/fb_staff/'+uid+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('delemp')}

return{signIn,signUp,staffSignIn,custSignIn,empSignIn,empMe,addEmp,listEmps,delEmp,listOrdersByKind,myRole,sess,saveSess,normPhone,listFabrics,addFabric,updateFabric,delFabric,uploadVideo,fetchVideo,addOrder,listOrders,myOrders,setOrderStatus,rid};
})();
