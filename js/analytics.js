/* =========================================================
   큐핏 — GA4 연결 (랜딩 index.html · 앱 app/index.html 공통)
   - 측정 ID : G-TMPZK6HQ5Q
   - 페이지에서 qpitTrack(이름, 값) 을 부르면 GA4 이벤트로 보냄
   - 쿠키 안내·거부 기능은 사용자 요청으로 뺌 (거부하면 데이터를 볼 수 없어서) → 항상 수집
   - 주소 끝에 ?debug_events 를 붙이면 GA4 'DebugView'에 바로 보이고 콘솔에도 찍힘
   ========================================================= */
(function () {
  var GA_ID = 'G-TMPZK6HQ5Q';
  var debug = /[?&]debug_events/.test(location.search);

  // 예전에 쿠키 안내에서 '거부'를 눌러 저장된 값이 있으면 지움 (이제는 쓰지 않음)
  try { localStorage.removeItem('qpit_cookie_consent'); } catch (e) {}

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'   // 광고용은 쓰지 않음
  });
  gtag('js', new Date());
  gtag('config', GA_ID, debug ? { debug_mode: true } : {});

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  /* 이벤트 보내기 */
  window.qpitTrack = function (name, params) {
    if (debug && window.console) console.log('[GA4]', name, params || {});
    gtag('event', name, params || {});
  };
})();
