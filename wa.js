/* واتساب نسيج — الرقم والرسالة في مكان واحد، عدّل هنا بس */
window.WA_CONFIG = {
  number: '966509384995',
  message: 'السلام عليكم، شفت موقع نسيج وعايز أعرف التفاصيل'
};
(function () {
  var CFG = window.WA_CONFIG;
  if (!CFG || !CFG.number) return;
  var waLink = 'https://wa.me/' + String(CFG.number).replace(/\D/g, '') + '?text=' + encodeURIComponent(CFG.message);
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.6.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.7-.9-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.6c-1.7 0-3.4-.5-4.8-1.3l-3.4.9.9-3.3c-.9-1.5-1.4-3.1-1.4-4.8 0-4.9 4-8.9 8.9-8.9s8.9 4 8.9 8.9-4 8.5-9.1 8.5zm0-19.6C6.1 2 1.3 6.8 1.3 12.7c0 1.9.5 3.7 1.4 5.3L1 23l5.1-1.3c1.5.8 3.2 1.3 5 1.3 5.9 0 10.7-4.8 10.7-10.7S17.9 2 12 2z"/></svg>';
  var css = ''
    + '#waFab{position:fixed;inset-inline-start:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9000;display:inline-flex;align-items:center;gap:9px;background:#25D366;color:#08351B;border:none;border-radius:999px;padding:13px 18px;font:800 14px/1 Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;box-shadow:0 10px 26px rgba(0,0,0,.28);cursor:pointer;text-decoration:none}'
    + '#waFab svg{width:22px;height:22px;flex:0 0 auto}'
    + '#waFab:active{transform:scale(.97)}'
    + '#waSheet{position:fixed;inset:0;z-index:9001;display:none;align-items:flex-end;justify-content:center;background:rgba(4,20,31,.55);padding:14px}'
    + '#waSheet.on{display:flex}'
    + '#waCard{background:#FBF5EF;color:#0B2534;border-radius:20px;max-width:400px;width:100%;padding:22px 18px 14px;position:relative;box-shadow:0 20px 50px rgba(0,0,0,.38);font:400 15px/1.7 Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;text-align:start;border:1px solid rgba(193,145,82,.45)}'
    + '#waCard h3{margin:0 0 6px;font-family:Amiri,serif;font-size:19px;font-weight:700;color:#06283D}'
    + '#waCard p{margin:0 0 14px;font-size:14px;color:#5F7280}'
    + '#waGo{display:flex;align-items:center;justify-content:center;gap:8px;background:#25D366;color:#08351B;text-decoration:none;border-radius:12px;padding:13px;font-weight:800;font-size:15px}'
    + '#waGo svg{width:20px;height:20px}'
    + '#waLater{display:block;width:100%;text-align:center;margin-top:6px;background:none;border:none;color:#6B7A83;font:700 13px Cairo,sans-serif;padding:9px;cursor:pointer}'
    + '#waX{position:absolute;inset-inline-end:8px;top:6px;background:none;border:none;font-size:22px;line-height:1;color:#9AA6AE;cursor:pointer;padding:4px 8px}'
    + '@media (max-width:480px){#waFab{padding:12px 14px;font-size:13px}#waFab span{display:none}}';
  function boot() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    /* الروابط الثابتة في الصفحة تاخد نفس الرقم والرسالة من الكونفيج */
    ['hdWa', 'heroWa', 'ctWa'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.href = waLink;
    });
    var fab = document.createElement('a');
    fab.id = 'waFab'; fab.href = waLink; fab.target = '_blank'; fab.rel = 'noopener';
    fab.setAttribute('aria-label', 'تواصل معنا على واتساب');
    fab.innerHTML = ICON + '<span>كلّمنا على واتساب</span>';
    document.body.appendChild(fab);
    var seen = false;
    try { seen = localStorage.getItem('wa_promo_seen') === '1'; } catch (e) {}
    if (seen) return;
    var sheet = document.createElement('div');
    sheet.id = 'waSheet';
    sheet.innerHTML = '<div id="waCard" role="dialog" aria-modal="true" aria-labelledby="waH">'
      + '<button id="waX" aria-label="إغلاق">×</button>'
      + '<h3 id="waH">جرّب الخدمة، ولو عجبك كلّمنا</h3>'
      + '<p>لو حابب تعرف أسعار الأقمشة أو تحجز، ابعتلنا على واتساب وهنرد عليك بنفسنا.</p>'
      + '<a id="waGo" href="' + waLink + '" target="_blank" rel="noopener">' + ICON + ' <span>كلّمنا على واتساب</span></a>'
      + '<button id="waLater">بعدين</button>'
      + '</div>';
    document.body.appendChild(sheet);
    function close() { sheet.classList.remove('on'); try { localStorage.setItem('wa_promo_seen', '1'); } catch (e) {} }
    document.getElementById('waX').onclick = close;
    document.getElementById('waLater').onclick = close;
    document.getElementById('waGo').onclick = close;
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    setTimeout(function () { sheet.classList.add('on'); }, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* يخفي زرار الواتساب العائم وهو البانر مفتوح */
(function () {
  var st = document.createElement('style');
  st.textContent = 'body.wa-open #waFab{visibility:hidden!important;pointer-events:none!important}';
  document.head.appendChild(st);
  function sync() {
    var sh = document.getElementById('waSheet');
    if (sh) document.body.classList.toggle('wa-open', sh.classList.contains('on'));
  }
  var mo = new MutationObserver(sync);
  mo.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();
