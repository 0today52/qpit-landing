/* =========================================================
   큐핏 — GA4 연결 + 쿠키 사용 안내 (랜딩 index.html · 앱 app/index.html 공통)
   - 측정 ID : G-TMPZK6HQ5Q
   - 페이지에서 qpitTrack(이름, 값) 을 부르면 GA4 이벤트로 보냄
   - 쿠키 안내
       · 페이지에 [data-cookie-slot] 자리(랜딩 푸터)가 있으면 그 안에 안내 문구 + 거부/확인 버튼을 넣음 (언제든 바꿀 수 있음)
       · 자리가 없는 페이지(앱)는 처음 방문 때만 화면 아래에 안내가 뜸
       · 확인 → 통계 수집 / 거부 → 이 브라우저에서는 GA4를 끔 (선택은 브라우저에 저장, 랜딩·앱 공통)
   - 주소 끝에 ?debug_events 를 붙이면 GA4 'DebugView'에 바로 보이고 콘솔에도 찍힘
   ========================================================= */
(function () {
  var GA_ID = 'G-TMPZK6HQ5Q';
  var KEY = 'qpit_cookie_consent';            // 'granted' | 'denied'
  var TEXT = '큐핏은 더 나은 서비스를 위해 쿠키(Google Analytics)로 방문 통계를 수집해요.';
  var debug = /[?&]debug_events/.test(location.search);

  function getChoice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setChoice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  var choice = getChoice();
  var enabled = choice !== 'denied';
  var loaded = false;

  function loadGA() {
    if (loaded) return;
    loaded = true;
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
  }
  if (enabled) loadGA();

  /* 이벤트 보내기 : 거부했으면 보내지 않음 */
  window.qpitTrack = function (name, params) {
    if (debug && window.console) console.log('[GA4]', name, params || {});
    if (!enabled) return;
    gtag('event', name, params || {});
  };

  /* 동의 바꾸기 (푸터 버튼 · 앱 안내 버튼 공통) */
  function decide(v) {
    choice = v;
    setChoice(v);
    if (v === 'granted') {
      enabled = true;
      if (loaded) gtag('consent', 'update', { analytics_storage: 'granted' });
      else loadGA();
    } else {
      enabled = false;
      if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });   // 지금부터 쿠키 저장·수집 중지
    }
  }

  /* ---------- 푸터 자리에 넣기 (랜딩) ---------- */
  function renderSlot(slot) {
    function stateText() {
      if (choice === 'granted') return '현재 : 수집에 동의함';
      if (choice === 'denied') return '현재 : 수집 거부함';
      return '';
    }
    slot.innerHTML =
      '<p class="qp-slot__text">' + TEXT + '</p>' +
      '<div class="qp-slot__row">' +
      '<span class="qp-slot__state" aria-live="polite"></span>' +
      '<button type="button" class="qp-slot__btn qp-slot__btn--no">거부</button>' +
      '<button type="button" class="qp-slot__btn qp-slot__btn--ok">확인</button>' +
      '</div>';
    var state = slot.querySelector('.qp-slot__state');
    var no = slot.querySelector('.qp-slot__btn--no');
    var ok = slot.querySelector('.qp-slot__btn--ok');
    function paint() {
      state.textContent = stateText();
      no.setAttribute('aria-pressed', choice === 'denied' ? 'true' : 'false');
      ok.setAttribute('aria-pressed', choice === 'granted' ? 'true' : 'false');
    }
    no.addEventListener('click', function () { decide('denied'); paint(); });
    ok.addEventListener('click', function () { decide('granted'); paint(); });
    paint();
  }

  /* ---------- 화면 아래 안내 (푸터 자리가 없는 페이지 = 앱, 처음 방문 때만) ---------- */
  var css =
    '.qp-cookie{position:fixed;left:50%;bottom:20px;z-index:2147483000;transform:translateX(-50%);' +
    'display:flex;align-items:center;gap:16px;width:max-content;max-width:calc(100% - 32px);padding:14px 16px 14px 22px;' +
    'border-radius:16px;background:rgba(15,26,34,.92);color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.22);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'font-size:14px;line-height:1.5;letter-spacing:-.02em;word-break:keep-all}' +
    '.qp-cookie__text{margin:0}' +
    '.qp-cookie__btns{display:flex;gap:8px;flex-shrink:0}' +
    '.qp-cookie__btn{height:36px;padding:0 16px;border:0;border-radius:10px;font:inherit;font-weight:700;cursor:pointer}' +
    '.qp-cookie__btn--no{background:rgba(255,255,255,.12);color:#fff}' +
    '.qp-cookie__btn--ok{background:#6DE7E8;color:#0f1a22}' +
    '@media (max-width:600px){.qp-cookie{flex-direction:column;align-items:stretch;gap:12px;padding:16px;bottom:12px;font-size:13px}' +
    '.qp-cookie__btn{flex:1}}';

  function showBanner() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var box = document.createElement('div');
    box.className = 'qp-cookie';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', '쿠키 사용 안내');
    box.innerHTML =
      '<p class="qp-cookie__text">' + TEXT + '</p>' +
      '<div class="qp-cookie__btns">' +
      '<button type="button" class="qp-cookie__btn qp-cookie__btn--no">거부</button>' +
      '<button type="button" class="qp-cookie__btn qp-cookie__btn--ok">확인</button>' +
      '</div>';
    document.body.appendChild(box);
    box.querySelector('.qp-cookie__btn--ok').addEventListener('click', function () { decide('granted'); box.remove(); });
    box.querySelector('.qp-cookie__btn--no').addEventListener('click', function () { decide('denied'); box.remove(); });
  }

  function init() {
    var slot = document.querySelector('[data-cookie-slot]');
    if (slot) renderSlot(slot);
    else if (!choice) showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
