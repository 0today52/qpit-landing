/* =========================================================
   큐핏 — GA4 이벤트 보내기 (랜딩 index.html · 앱 app/index.html 공통)
   - GA4 태그(gtag.js, G-TMPZK6HQ5Q) 자체는 각 페이지 <head>에 직접 넣어 둠 (사용자 요청, GA4 설치 확인이 잘 되게)
     → 이 파일은 그 태그 다음에 불러오고, 이벤트 보내는 함수 qpitTrack(이름, 값)만 만듦
   - 쿠키 안내·거부 기능은 사용자 요청으로 뺌 → 항상 수집
   - 주소 끝에 ?debug_events 를 붙이면 GA4 'DebugView'에 바로 보이고 콘솔에도 찍힘
   ========================================================= */
(function () {
  var debug = /[?&]debug_events/.test(location.search);

  // 예전에 쿠키 안내에서 '거부'를 눌러 저장된 값이 있으면 지움 (이제는 쓰지 않음)
  try { localStorage.removeItem('qpit_cookie_consent'); } catch (e) {}

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }

  /* 이벤트 보내기 */
  window.qpitTrack = function (name, params) {
    var p = {};
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) p[k] = params[k];
    if (debug) {
      p.debug_mode = true;   // DebugView에 보이게
      if (window.console) console.log('[GA4]', name, p);
    }
    window.gtag('event', name, p);
  };
})();
