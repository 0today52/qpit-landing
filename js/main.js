/* =========================================================
   큐핏 랜딩 — 인터랙션
   ========================================================= */
gsap.registerPlugin(ScrollTrigger);

var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 이벤트 기록 → GA4 (js/analytics.js 의 qpitTrack) ----------
   앱(app/index.html)의 track()과 같은 방식. 모든 이벤트에 page_type: 'landing' 이 붙음
   page_view 는 GA4가 페이지를 열 때 자동으로 보냄
   주소 끝에 ?debug_events 를 붙이면 GA4 DebugView·콘솔에서 확인 가능 */
function track(eventName, params) {
  var data = { page_type: 'landing' };
  for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) data[k] = params[k];
  if (window.qpitTrack) window.qpitTrack(eventName, data);
}

/* 헤더 메뉴로 순간 이동할 때 : 섹션 4(줄자 카드)를 지나쳐도 스크롤 잠금·자동 회전을 하지 않게 표시 */
var navJumpAt = -10000;

/* =========================================================
   섹션 1
   - 제목 : 로드 시 첫 줄은 한 덩어리, 둘째 줄은 글자 단위로 말랑하게 튀어 오름
   - 고민 문구 : 섹션 고정 후 스크롤마다 한 문장씩 굴러 올라오고 이모지가 팝
   ========================================================= */
(function initS1() {
  var section = document.querySelector('#s1');
  if (!section) return;

  var title = section.querySelector('.s1__title');
  var stage = section.querySelector('.s1__pains');
  var items = Array.prototype.slice.call(section.querySelectorAll('.s1__pain'));
  var texts = items.map(function (item) { return item.querySelector('.s1__pain-text'); });
  var icons = items.map(function (item) { return item.querySelector('.s1__pain-icon'); });
  var lead = section.querySelector('.s1__lead');                 // 부제 "많은 분들이 이런 고민을 하고 있어요"

  if (reduced) return; // 모션 줄이기 설정이면 정적인 목록 그대로

  /* ---------- 제목 글자 쪼개기 ---------- */
  title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());

  var titleChars = [];
  Array.prototype.slice.call(title.querySelectorAll('.s1__title-line')).forEach(function (line, lineIndex) {
    var text = line.textContent.trim();
    line.textContent = '';
    line.setAttribute('aria-hidden', 'true');

    // 첫 줄은 한 덩어리
    if (lineIndex === 0) {
      var chunk = document.createElement('span');
      chunk.className = 's1__char';
      chunk.textContent = text;
      line.appendChild(chunk);
      titleChars.push(chunk);
      return;
    }

    // 둘째 줄은 글자 단위 (단어별로 묶어 줄바꿈 방지)
    text.split(/\s+/).forEach(function (word, wordIndex) {
      if (wordIndex > 0) line.appendChild(document.createTextNode(' '));
      var wordEl = document.createElement('span');
      wordEl.className = 's1__word';
      Array.from(word).forEach(function (ch) {
        var span = document.createElement('span');
        span.className = 's1__char';
        span.textContent = ch;
        wordEl.appendChild(span);
        titleChars.push(span);
      });
      line.appendChild(wordEl);
    });
  });

  /* ---------- 고민 문구 무대 준비 ---------- */
  stage.classList.add('is-stack');
  items.forEach(function (item) { item.classList.remove('is-active'); });

  var moQuery = window.matchMedia('(max-width: 767px)');

  /* 간격은 문장 글자 크기(PC 46px) 기준 값 → 화면 크기에 맞춰 비례
     PC   : 뒤 문장은 작아지고 흐려지며, 셋째부터는 사라짐
     모바일 : 뒤 문장을 줄이거나 흐리지 않음 */
  var PC_GAP = { prev: -129, prevStep: 48, next: 121, nextStep: 76, nextScale: 0.75, farOpacity: 0, blur: true };
  var MO_GAP = { prev: -92, prevStep: 38, next: 76, nextStep: 76, nextScale: 1, farOpacity: 0.13, blur: false };

  function unit() {
    return parseFloat(window.getComputedStyle(items[0]).fontSize) / 46;
  }

  function itemState(index, active) {
    var delta = index - active;
    var g = moQuery.matches ? MO_GAP : PC_GAP;
    var s = unit();

    if (delta < 0) {
      return {
        y: (g.prev - (Math.abs(delta) - 1) * g.prevStep) * s,
        scale: 0.78,
        opacity: 0,
        filter: g.blur ? 'blur(' + (6 * s) + 'px)' : 'blur(0px)'
      };
    }

    if (delta === 0) {
      return { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' };
    }

    return {
      y: (g.next + (delta - 1) * g.nextStep) * s,
      scale: g.nextScale,
      opacity: delta === 1 ? 0.24 : (delta === 2 ? 0.13 : g.farOpacity),
      filter: !g.blur ? 'blur(0px)' : 'blur(' + ((delta === 1 ? 1.5 : 3) * s) + 'px)'
    };
  }

  /* 아이콘을 문장 끝에 붙이고, 무대 높이를 문장 + 뒤 두 문장 자리만큼 잡음 */
  function layoutStage() {
    items.forEach(function (item, i) {
      item.style.setProperty('--pain-text-half', (texts[i].offsetWidth / 2) + 'px');
    });
    var g = moQuery.matches ? MO_GAP : PC_GAP;
    stage.style.height = (items[0].offsetHeight + (g.next + g.nextStep) * unit()) + 'px';

    // 화면 크기가 바뀌면 현재 단계 위치를 다시 맞춤
    if (introDone) {
      items.forEach(function (item, i) {
        var st = itemState(i, current);
        gsap.set(item, { y: st.y, scale: st.scale, opacity: st.opacity, filter: st.filter });
      });
    }
  }

  layoutStage();
  window.addEventListener('resize', layoutStage);
  if (document.fonts) document.fonts.ready.then(layoutStage);

  /* 처음엔 숨겨 둠 (제목 등장 후 올라옴) */
  gsap.set(items, {
    y: function (i) { return itemState(i, 0).y + 70; },
    scale: function (i) { return itemState(i, 0).scale * 0.7; },
    opacity: 0,
    filter: function (i) { return itemState(i, 0).filter; },
    transformOrigin: '50% 50%'
  });
  gsap.set(icons, { opacity: 0, scale: 0.3 });
  gsap.set(lead, { autoAlpha: 0, y: 30 });


  var current = 0;      // 지금 보이는 단계
  var introDone = false;
  var pendingStep = 0;  // 등장 중에 스크롤된 단계

  /* 도착한 문장 눌림 + 이모지 팝 */
  function popActive(activeIndex, delay) {
    var text = texts[activeIndex];
    gsap.killTweensOf(text);
    gsap.timeline({ delay: delay + 0.04 })
      .to(text, { scaleX: 1.04, scaleY: 0.9, transformOrigin: '50% 100%', duration: 0.08, ease: 'sine.out' })
      .to(text, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.2, 0.4)' });

    icons.forEach(function (icon, index) {
      gsap.killTweensOf(icon);
      if (index === activeIndex) {
        gsap.fromTo(icon, { scale: 0.3, rotation: -28 }, {
          scale: 1, rotation: 0, duration: 0.65, delay: delay, ease: 'elastic.out(1.3, 0.42)'
        });
        gsap.to(icon, { opacity: 1, duration: 0.15, delay: delay });
      } else {
        gsap.to(icon, { opacity: 0, scale: 0.7, rotation: 12, duration: 0.2, ease: 'power2.in' });
      }
    });
  }

  /* 문장들이 함께 흐르고, 도착하는 문장만 살짝 튕김 */
  function goToStep(activeIndex) {
    if (activeIndex === current) return;
    current = activeIndex;

    items.forEach(function (item, index) {
      var state = itemState(index, activeIndex);
      var arriving = index === activeIndex;
      var gone = state.opacity === 0;
      gsap.to(item, {
        y: state.y,
        scale: state.scale,
        duration: arriving ? 0.6 : 0.5,
        ease: arriving ? 'back.out(1.2)' : 'power3.out',
        overwrite: 'auto'
      });
      gsap.to(item, {
        opacity: state.opacity,
        filter: state.filter,
        duration: gone ? 0.22 : 0.4,
        ease: gone ? 'power1.out' : 'power2.out',
        overwrite: 'auto'
      });
    });

    popActive(activeIndex, 0.12);
  }

  /* 고민 문구 첫 등장
     새로고침 등으로 이미 섹션 중간(step)에 있으면 처음부터 그 단계 모습으로 등장
     (예전엔 0단계로 등장시킨 뒤 바로 그 단계로 옮겨서, 늦게 시작한 등장 트윈이 덮어써 제목이 사라진 채 0단계로 남았음) */
  function playPainIntro(step) {
    current = step;
    gsap.to(items, {
      y: function (i) { return itemState(i, step).y; },
      scale: function (i) { return itemState(i, step).scale; },
      duration: 0.6,
      ease: 'back.out(2)',
      stagger: 0.09,
      overwrite: 'auto'
    });
    gsap.to(items, {
      opacity: function (i) { return itemState(i, step).opacity; },
      filter: function (i) { return itemState(i, step).filter; },
      duration: 0.3,
      ease: 'power2.out',
      stagger: 0.09
    });
    popActive(step, 0.22);
  }

  /* ---------- 등장 타임라인 (로드 시 1회) ---------- */
  gsap.set(titleChars, { autoAlpha: 0, y: 60, scaleX: 0.7, scaleY: 1.3, transformOrigin: '50% 100%' });

  // 폰트(G마켓 산스)가 다 불러와진 뒤 시작해야 글자 위치가 튀지 않음
  var intro = gsap.timeline({ paused: true });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { intro.play(); });

  intro.to(titleChars, {
    keyframes: [
      { autoAlpha: 1, y: -8, scaleX: 0.92, scaleY: 1.12, duration: 0.22, ease: 'power2.out' },
      { y: 0, scaleX: 1.08, scaleY: 0.9, duration: 0.1, ease: 'sine.inOut' },
      { scaleX: 1, scaleY: 1, duration: 0.35, ease: 'back.out(3)' }
    ],
    stagger: 0.045
  }, 0.15)
    // 차례대로 : 제목 → 연결 문구 → 고민 문구 (2026-11-17 사용자 요청, 앞 것이 거의 다 나왔을 때 다음 것이 이어서 올라옴)
    .to(lead, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.1')
    .addLabel('pains', '-=0.15')
    .add(function () {
      introDone = true;
      playPainIntro(pendingStep);
    }, 'pains');

  /* ---------- 스크롤 : 섹션 고정 후 한 문장씩 전환 ---------- */
  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=' + (items.length * 60) + '%',
    pin: true,
    invalidateOnRefresh: true,
    onRefresh: layoutStage,
    onUpdate: function (self) {
      var step = Math.min(items.length - 1, Math.floor(self.progress * items.length));
      if (introDone) goToStep(step);
      else pendingStep = step;
    }
  });
})();

/* =========================================================
   섹션 2
   - 제목 : 화면에 들어오면 "부담이 됩니다" 뒤로 메인 컬러 띠가 왼쪽부터 깔림
   - 수치 : 섹션 고정(PC) + 수치 영역 페이드인 + 숫자 0부터 카운트업
            (HD현대마린솔루션 at a Glance 참고)
   ========================================================= */
(function initS2() {
  var section = document.querySelector('#s2');
  if (!section) return;

  var title = section.querySelector('.s2__title');
  var hlBg = section.querySelector('.s2__hl-bg');
  if (!title || !hlBg) return;

  if (reduced) return; // 모션 줄이기 설정이면 띠가 깔린 상태 그대로

  gsap.set(hlBg, { scaleX: 0, transformOrigin: '0 50%' });

  var highlight = gsap.to(hlBg, {
    scaleX: 1,
    duration: 0.42,
    ease: 'power3.inOut',
    paused: true
  });

  // 켜짐/꺼짐 지점을 벌려 둬야 경계에서 on/off가 반복되지 않음
  ScrollTrigger.create({
    trigger: title,
    start: 'top 70%',
    invalidateOnRefresh: true,
    onEnter: function () { highlight.timeScale(1).play(); }
  });

  ScrollTrigger.create({
    trigger: title,
    start: 'top bottom',
    invalidateOnRefresh: true,
    onLeaveBack: function () { highlight.timeScale(1.15).reverse(); }
  });

  /* ---------- 수치 ---------- */
  var stats = section.querySelector('.s2__stats');
  var nums = Array.prototype.slice.call(section.querySelectorAll('.s2__num'));

  // 숫자는 0에서 시작 (목표값은 HTML 원래 글자)
  var targets = nums.map(function (el) { return parseInt(el.textContent.replace(/[^\d]/g, ''), 10) || 0; });
  nums.forEach(function (el) { el.textContent = '0'; });
  gsap.set(stats, { opacity: 0 });

  // 0 → 목표값, 0.8초 일정한 속도
  function countUp() {
    nums.forEach(function (el, i) {
      var obj = { v: 0 };
      gsap.to(obj, {
        v: targets[i],
        duration: 0.8,
        ease: 'none',
        onUpdate: function () { el.textContent = Math.floor(obj.v).toLocaleString(); }
      });
    });
  }

  // 섹션이 화면 40% 지점에 오면 수치 영역이 나타나며 카운트 시작 (1회)
  gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 40%',
      once: true,
      onEnter: countUp
    }
  }).to(stats, { opacity: 1, duration: 0.5 });

  /* ---------- 마무리 문구 "이제 큐핏이 한 번에 정리해 드릴게요" (2026-11-17 섹션 1에서 옮김) ----------
     문구가 올라와 자리 잡은 뒤(0.6초) '한 번에'에 메인 컬러 띠가 깔림, 되돌아가면 걷힘 */
  var close = section.querySelector('.s2__close-text');
  var closeBg = section.querySelector('.s2__close-bg');
  var closeShown = false;

  gsap.set(close, { autoAlpha: 0, y: 60 });
  gsap.set(closeBg, { scaleX: 0, transformOrigin: '0 50%' });
  var closeHl = gsap.to(closeBg, { scaleX: 1, duration: 0.42, ease: 'power3.inOut', paused: true });

  // fadeOthers : PC(고정 화면)에선 제목·수치가 사라지고 문구가 그 자리(화면 가운데)에 옴
  function showClose(on, fadeOthers) {
    if (on === closeShown) return;
    closeShown = on;
    if (on) {
      if (fadeOthers) gsap.to([title, stats], { autoAlpha: 0, duration: 0.5, ease: 'power1.out', overwrite: 'auto' });
      gsap.to(close, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'back.out(1.2)', overwrite: 'auto' });
      closeHl.pause().timeScale(1); // timeScale(1)만 하면 되감기 중이던 띠가 바로 앞으로 재생돼 지연이 무시됨
      gsap.delayedCall(0.7, function () { if (closeShown) closeHl.play(); });
    } else {
      if (fadeOthers) gsap.to([title, stats], { autoAlpha: 1, duration: 0.5, ease: 'power1.out', overwrite: 'auto' });
      gsap.to(close, { autoAlpha: 0, y: 60, duration: 0.4, ease: 'power2.in', overwrite: 'auto' });
      closeHl.timeScale(1.15).reverse();
    }
  }

  var mm = gsap.matchMedia();

  // PC : 섹션 고정 — 앞 한 화면은 제목·수치, 뒤 한 화면은 마무리 문구
  mm.add('(min-width: 1025px)', function () {
    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=200%',
      pin: true,
      onUpdate: function (self) { showClose(self.progress >= 0.5, true); }
    });
    return function () { showClose(false, true); };
  });

  // 태블릿·모바일 : 고정 없이 수치 아래에서 화면에 들어오면 올라옴
  mm.add('(max-width: 1024px)', function () {
    ScrollTrigger.create({
      trigger: close,
      start: 'top 85%',
      onEnter: function () { showClose(true, false); }
    });
    ScrollTrigger.create({
      trigger: close,
      start: 'top bottom',
      onLeaveBack: function () { showClose(false, false); }
    });
    return function () { showClose(false, false); };
  });

})();

/* =========================================================
   섹션 3
   - 구독 서비스 태그 : 섹션이 보이면 위에서 떨어져 쌓임 (Matter.js 물리)
   - 마우스로 잡아서 던질 수 있고, 스치면 살짝 밀림
   (스컹크웍스 푸터 키워드 태그 참고)
   ========================================================= */
(function initS3() {
  var section = document.querySelector('#s3');
  var stage = section ? section.querySelector('.s3__pile') : null;
  if (!stage || !window.Matter) return;
  if (reduced) return;                       // 모션 줄이기 : 정적 더미 그대로

  var M = Matter;
  var Engine = M.Engine, Runner = M.Runner, Bodies = M.Bodies, Composite = M.Composite,
      Body = M.Body, Constraint = M.Constraint, Sleeping = M.Sleeping, Query = M.Query, Events = M.Events;

  var tags = Array.prototype.slice.call(stage.querySelectorAll('.s3__tag'));
  if (!tags.length) return;

  stage.classList.add('is-physics');

  /* ---------- 엔진 ---------- */
  var engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1.176;
  engine.positionIterations = 16;
  engine.velocityIterations = 14;
  engine.constraintIterations = 3;
  var runner = Runner.create();

  var bounds = null;
  var items = [];
  var dragState = null;
  var dragConstraint = null;
  var dirty = true;
  var spawnTimers = [];
  var spawnToken = 0;

  function getBounds() {
    var rect = stage.getBoundingClientRect();
    var safe = 14;
    return {
      width: rect.width,
      height: rect.height,
      left: safe,
      top: safe,
      right: rect.width - safe,
      bottom: rect.height - safe
    };
  }

  function toLocal(e) {
    var rect = stage.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function pickItem(point) {
    var bodies = items.filter(function (it) { return it.body; }).map(function (it) { return it.body; });
    if (!bodies.length) return null;
    var hits = Query.point(bodies, point);
    if (!hits.length) return null;
    for (var i = items.length - 1; i >= 0; i--) {
      if (items[i].body && hits.indexOf(items[i].body) !== -1) return items[i];
    }
    return null;
  }

  /* ---------- 떨어질 위치 : 무대 위쪽 바깥에 여러 줄로 고르게 ---------- */
  function buildSpawnLayout(list, b) {
    var gapMin = 18, rowGap = 16, inset = 10;
    var left = b.left + inset, right = b.right - inset;
    var usable = Math.max(1, right - left);
    var shuffled = shuffle(list);

    var sumW = shuffled.reduce(function (s, it) { return s + it.pw; }, 0);
    var totalW = sumW + gapMin * Math.max(0, shuffled.length - 1);
    var rowCount = Math.max(1, Math.ceil(totalW / usable));
    var basePerRow = Math.floor(shuffled.length / rowCount);
    var extraRows = shuffled.length % rowCount;

    var cursor = 0;
    // 첫 줄은 제목 높이에서 시작, 나머지 줄은 그 위로 쌓아 둠 (섹션 위쪽 바깥 줄은 떨어지면서 들어옴)
    var titleEl = section.querySelector('.s3__title');
    var stageRect = stage.getBoundingClientRect();
    var titleRect = titleEl ? titleEl.getBoundingClientRect() : null;
    var rowTop = titleRect ? (titleRect.top - stageRect.top) + titleRect.height * 0.3 : -Math.max(120, b.height * 0.2);

    for (var r = 0; r < rowCount; r++) {
      var count = basePerRow + (r < extraRows ? 1 : 0);
      var rowItems = shuffled.slice(cursor, cursor + count);
      cursor += count;
      if (!rowItems.length) continue;

      var rowSum = rowItems.reduce(function (s, it) { return s + it.pw; }, 0);
      var spare = Math.max(0, usable - (rowSum + gapMin * (rowItems.length - 1)));
      var spread = rowItems.length > 1 ? Math.min(56, spare / (rowItems.length - 1)) : 0;
      var gap = gapMin + spread;
      var rowW = rowSum + gap * (rowItems.length - 1);
      var x = left + Math.max(0, (usable - rowW) * 0.5);
      var rowH = 0;

      rowItems.forEach(function (it) {
        it.spawnX = Math.min(right - it.pw, Math.max(left, x + (Math.random() - 0.5) * 6));
        it.spawnY = rowTop + (Math.random() - 0.5) * 6;
        x += it.pw + gap;
        rowH = Math.max(rowH, it.ph);
      });

      rowTop -= rowH + rowGap;
    }
  }

  /* ---------- 월드 ---------- */
  function cancelSpawns() {
    spawnTimers.forEach(function (t) { clearTimeout(t); });
    spawnTimers = [];
    spawnToken++;
  }

  function placeEl(it) {
    var b = it.body;
    it.el.style.transform = 'translate3d(' + (b.position.x - it.w * 0.5) + 'px,' + (b.position.y - it.h * 0.5) +
      'px,0) rotate(' + b.angle + 'rad) scale(' + it.scale + ')';
  }

  function spawnItem(it) {
    if (!it || it.body) return;
    var body = Bodies.rectangle(it.spawnX + it.pw * 0.5, it.spawnY + it.ph * 0.5, it.pw, it.ph, {
      chamfer: { radius: Math.min(26 * it.scale, it.ph * 0.45) },
      friction: 0.85,
      frictionStatic: 1,
      frictionAir: 0.03,
      restitution: 0.01 + Math.random() * 0.01,
      density: 0.003,
      slop: 0.02,
      sleepThreshold: 45
    });
    Body.setInertia(body, body.inertia * 1.8);           // 통째로 뒤집히지 않게
    Body.setAngle(body, (Math.random() - 0.5) * 0.9);
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.05);
    Body.setVelocity(body, { x: (Math.random() - 0.5) * 0.28, y: Math.random() * 0.75 });
    Composite.add(engine.world, body);
    it.body = body;
    it.el.style.pointerEvents = 'auto';
    it.el.style.opacity = '1';
    placeEl(it);
    dirty = true;
  }

  /* 2~4개씩 묶어 70~130ms 간격으로 떨어뜨림 */
  function scheduleSpawns() {
    var token = spawnToken;
    var order = shuffle(items);
    var index = 0;
    var groupStart = 40;

    while (index < order.length) {
      var remaining = order.length - index;
      var candidates = [2, 3, 4].filter(function (n) { return n <= remaining && remaining - n !== 1; });
      if (!candidates.length) candidates = [2, 3, 4].filter(function (n) { return n <= remaining; });
      var size = remaining <= 4 ? remaining : candidates[Math.floor(Math.random() * candidates.length)];

      order.slice(index, index + size).forEach(function (it, slot) {
        var at = groupStart + slot * (12 + Math.random() * 22);
        spawnTimers.push(setTimeout(function () {
          if (token !== spawnToken) return;
          spawnItem(it);
        }, Math.round(at)));
      });

      index += size;
      groupStart += 70 + Math.random() * 60;
    }
  }

  function buildWorld() {
    cancelSpawns();
    clearDrag(false);
    Composite.clear(engine.world, false);
    items = [];
    bounds = getBounds();

    var b = bounds;
    var thick = 200;
    var wallTop = b.top - 2200;
    var wallOpt = { isStatic: true, friction: 1, frictionStatic: 1, restitution: 0, slop: 0.02 };
    Composite.add(engine.world, [
      Bodies.rectangle((b.left + b.right) * 0.5, b.bottom + thick * 0.5, b.right - b.left + thick * 2, thick, wallOpt),
      Bodies.rectangle(b.left - thick * 0.5, (wallTop + b.bottom) * 0.5, thick, b.bottom - wallTop + thick * 2, wallOpt),
      Bodies.rectangle(b.right + thick * 0.5, (wallTop + b.bottom) * 0.5, thick, b.bottom - wallTop + thick * 2, wallOpt)
    ]);

    tags.forEach(function (el) {
      el.style.pointerEvents = 'none';
      el.style.opacity = '0';
      el.style.transform = '';
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      var scale = 0.92 + Math.random() * 0.16;
      items.push({ el: el, body: null, w: w, h: h, scale: scale, pw: w * scale + 4, ph: h * scale + 4, spawnX: 0, spawnY: 0 });
    });

    buildSpawnLayout(items, b);
    scheduleSpawns();
    dirty = true;
  }

  /* ---------- 드래그 ---------- */
  function clearDrag(release) {
    if (!dragState) return;
    var st = dragState;
    dragState = null;
    if (dragConstraint) {
      Composite.remove(engine.world, dragConstraint);
      dragConstraint = null;
    }
    var body = st.item.body;
    if (release && body) {
      // 끌던 방향·속도를 이어받되 너무 세게 날아가지 않게 제한
      var idle = performance.now() - st.lastMoveAt;
      var decay = idle > 90 ? 0 : Math.max(0, 1 - idle / 90);
      var vx = body.velocity.x * 0.65 + st.pointerVX * decay * 0.35;
      var vy = body.velocity.y * 0.65 + st.pointerVY * decay * 0.35;
      var sp = Math.hypot(vx, vy);
      if (sp > 14) { vx = vx / sp * 14; vy = vy / sp * 14; }
      if (vy < -9) vy = -9;
      Body.setVelocity(body, { x: vx, y: vy });
      if (Math.abs(body.angularVelocity) > 0.09) {
        Body.setAngularVelocity(body, Math.sign(body.angularVelocity) * 0.09);
      }
    }
    try { stage.releasePointerCapture(st.pointerId); } catch (err) { /* 무시 */ }
  }

  function startDrag(e) {
    if (dragState) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var point = toLocal(e);
    var it = pickItem(point);
    if (!it) return;
    e.preventDefault();

    var body = it.body;
    Sleeping.set(body, false);
    var con = Constraint.create({
      pointA: { x: point.x, y: point.y },
      bodyB: body,
      pointB: { x: point.x - body.position.x, y: point.y - body.position.y },
      length: 0.01,
      stiffness: 0.3,
      damping: 0.1,
      angularStiffness: 0.82
    });
    con.angleB = body.angle;
    Composite.add(engine.world, con);
    dragConstraint = con;
    dragState = { pointerId: e.pointerId, item: it, constraint: con, lastX: point.x, lastY: point.y,
      lastMoveAt: performance.now(), pointerVX: 0, pointerVY: 0 };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
  }

  function moveDrag(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    var point = toLocal(e);
    var now = performance.now();
    var dt = Math.max(4, now - dragState.lastMoveAt);
    var ivx = ((point.x - dragState.lastX) / dt) * (1000 / 60);
    var ivy = ((point.y - dragState.lastY) / dt) * (1000 / 60);
    var blend = Math.min(0.6, Math.max(0.25, dt / 50));
    dragState.pointerVX = dragState.pointerVX * (1 - blend) + ivx * blend;
    dragState.pointerVY = dragState.pointerVY * (1 - blend) + ivy * blend;
    dragState.lastX = point.x;
    dragState.lastY = point.y;
    dragState.lastMoveAt = now;

    // 무대 밖으로 끌고 나가지 못하게
    var it = dragState.item, con = dragState.constraint, b = bounds, body = it.body;
    var cos = Math.abs(Math.cos(body.angle)), sin = Math.abs(Math.sin(body.angle));
    var ex = (cos * it.pw + sin * it.ph) * 0.5, ey = (sin * it.pw + cos * it.ph) * 0.5;
    var cx = point.x - con.pointB.x, cy = point.y - con.pointB.y;
    var minX = b.left + ex, maxX = b.right - ex, minY = b.top + ey, maxY = b.bottom - ey;
    cx = maxX > minX ? Math.min(maxX, Math.max(minX, cx)) : (minX + maxX) * 0.5;
    cy = maxY > minY ? Math.min(maxY, Math.max(minY, cy)) : (minY + maxY) * 0.5;
    con.pointA.x = cx + con.pointB.x;
    con.pointA.y = cy + con.pointB.y;
    e.preventDefault();
  }

  function endDrag(e) {
    if (!dragState) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dragState.pointerId) return;
    clearDrag(true);
  }

  /* ---------- 매 틱 보정 : 과한 회전·미끄러짐 줄이기 ---------- */
  var UPRIGHT = 0.6;
  function upright(body, av) {
    if (Math.abs(body.angle) <= UPRIGHT) return av;
    var dir = Math.sign(body.angle);
    return av - dir * Math.min(0.008, (Math.abs(body.angle) - UPRIGHT) * 0.03);
  }

  Events.on(engine, 'beforeUpdate', function () {
    if (dragState && dragState.item.body) {
      var db = dragState.item.body;
      Sleeping.set(db, false);
      var sp = Math.hypot(db.velocity.x, db.velocity.y);
      if (sp > 30) Body.setVelocity(db, { x: db.velocity.x * 30 / sp, y: db.velocity.y * 30 / sp });
      var dav = db.angularVelocity * 0.95;
      if (Math.abs(dav) > 0.04) dav = Math.sign(dav) * 0.04;
      Body.setAngularVelocity(db, upright(db, dav));
    }

    var floorY = bounds ? bounds.bottom : 0;
    for (var i = 0; i < items.length; i++) {
      var body = items[i].body;
      if (!body || body.isSleeping) continue;
      if (dragState && dragState.item.body === body) continue;
      var onFloor = body.bounds.max.y >= floorY - 5;
      var av = body.angularVelocity;
      if (onFloor) {
        av *= body.speed < 2 ? 0.86 : 0.94;
        if (body.speed < 1.8) Body.setVelocity(body, { x: body.velocity.x * 0.92, y: body.velocity.y * 0.98 });
      } else if (body.speed < 1.2) {
        av *= 0.92;
        Body.setVelocity(body, { x: body.velocity.x * 0.96, y: body.velocity.y * 0.98 });
      }
      Body.setAngularVelocity(body, upright(body, av));
    }
  });

  /* ---------- 이벤트 ---------- */
  stage.addEventListener('pointerdown', startDrag, { passive: false });
  window.addEventListener('pointermove', moveDrag, { passive: false });
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', function () { endDrag(null); });

  /* 마우스를 대면 쌓여 있는(멈춘) 태그도 깨어나 밀려남
     - 커서에서 멀어지는 방향 + 커서가 움직인 방향 + 살짝 위로 튀어 오르게
     - 힘은 한 프레임에 한 번만 적용 (pointermove가 여러 번 와도 과하게 쌓이지 않게) */
  var hover = null;   // { x, y, vx, vy, fresh }

  stage.addEventListener('pointermove', function (e) {
    if (dragState) return;
    var p = toLocal(e);
    if (hover) {
      hover.vx = p.x - hover.x;
      hover.vy = p.y - hover.y;
      hover.x = p.x;
      hover.y = p.y;
    } else {
      hover = { x: p.x, y: p.y, vx: 0, vy: 0 };
    }
    hover.fresh = true;
  }, { passive: true });

  stage.addEventListener('pointerleave', function () { hover = null; });

  Events.on(engine, 'beforeUpdate', function () {
    if (!hover || !hover.fresh || dragState) return;
    hover.fresh = false;

    var radius = 130;
    // 커서 이동 속도 (너무 빠르게 휘둘러도 과하게 날아가지 않게 제한)
    var mv = Math.min(1, Math.hypot(hover.vx, hover.vy) / 30);
    if (mv < 0.05) return;  // 커서가 거의 멈춰 있으면 밀지 않음

    items.forEach(function (it) {
      var body = it.body;
      if (!body) return;
      var dx = body.position.x - hover.x, dy = body.position.y - hover.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 0.001 || dist > radius) return;

      Sleeping.set(body, false);
      var falloff = (radius - dist) / radius;
      var k = body.mass * 0.035 * falloff * mv;
      var mlen = Math.hypot(hover.vx, hover.vy) || 1;
      Body.applyForce(body, body.position, {
        x: (dx / dist * 0.6 + hover.vx / mlen * 0.4) * k,
        y: (dy / dist * 0.6 + hover.vy / mlen * 0.4 - 0.35) * k
      });
    });
  });

  /* ---------- 렌더링 ---------- */
  var running = false;
  function render() {
    if (!running) return;
    var moving = !!dragState;
    if (!moving) {
      for (var i = 0; i < items.length; i++) {
        if (items[i].body && !items[i].body.isSleeping) { moving = true; break; }
      }
    }
    if (moving || dirty) {
      items.forEach(function (it) { if (it.body) placeEl(it); });
      dirty = false;
    }
    requestAnimationFrame(render);
  }

  function start() {
    if (running) return;
    running = true;
    Runner.run(runner, engine);
    requestAnimationFrame(render);
  }

  function stop() {
    running = false;
    Runner.stop(runner);
  }

  /* 화면 밖이면 물리 계산 정지 */
  new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) start(); else stop();
    });
  }, { threshold: 0.35 }).observe(section);

  /* 태그는 네이비가 다 차오른 뒤(섹션 맨 위가 화면 꼭대기에 닿을 때) 떨어짐
     → 파스텔 배경 위로 태그가 비치지 않게. 위로 되돌아가면 다시 숨김 */
  var dropped = false;
  function hideAll() {
    cancelSpawns();
    clearDrag(false);
    Composite.clear(engine.world, false);
    items = [];
    tags.forEach(function (el) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; });
  }
  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    onEnter: function () { dropped = true; start(); buildWorld(); },
    onLeaveBack: function () { dropped = false; hideAll(); }
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (running && dropped) buildWorld(); }, 120);
  });
})();

/* =========================================================
   섹션 3 — 배경색 전환 + 제목 글자 채우기 (한 타임라인)
   1) 섹션 3이 들어오면 아래쪽부터 네이비가 차올라 파스텔을 밀어냄
   2) 네이비가 제목 높이를 지나면 제목이 진한 색 → 흐린 흰색으로
   3) 섹션 3이 화면 맨 위에 닿으면 잠시 고정되고, 그동안 한 글자씩 흰색으로 채워짐
      (melllow.kr 서비스 헤드라인 참고, 스크롤 약 한 화면 길이 동안 천천히)
   ========================================================= */
(function initS3Color() {
  var section = document.querySelector('#s3');
  if (!section || reduced) return;   // 모션 줄이기 : 처음부터 네이비 + 흰 제목

  var title = section.querySelector('.s3__title');

  // 제목을 글자 단위로 쪼갬 (단어는 줄바꿈되지 않게 묶음)
  var chars = [];
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 1) { split(child); return; }
      if (child.nodeType !== 3 || !child.textContent.trim()) return;
      var frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var word = document.createElement('span');
        word.className = 's3__word';
        Array.from(part).forEach(function (ch) {
          var c = document.createElement('span');
          c.className = 's3__char';
          c.textContent = ch;
          word.appendChild(c);
          chars.push(c);
        });
        frag.appendChild(word);
      });
      child.parentNode.replaceChild(frag, child);
    });
  })(title);

  var HOLD = 0.8;   // 고정되는 길이 (화면 높이의 80%)

  // 섹션 3을 맨 위에서 잠시 고정 → 글자가 천천히 채워질 스크롤 여유
  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: '+=' + (HOLD * 100) + '%',
    pin: true
  });

  // 타임라인 길이 1 = 화면 높이만큼 스크롤
  gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top bottom',                      // 섹션 3이 화면 아래로 들어올 때부터
      end: 'top -' + (HOLD * 100) + '%',        // 고정이 풀릴 때까지
      scrub: 0.5
    }
  })
    // 1) 아래에서부터 네이비가 차오름 (섹션 3 맨 위가 화면 꼭대기에 닿을 때 완료)
    .fromTo(section, { '--edge': 100 }, { '--edge': -35, ease: 'none', duration: 1 }, 0)
    // 2) 제목 : 진한 색 → 흐린 흰색
    .fromTo(chars, { color: '#0f1a22' }, { color: 'rgba(255, 255, 255, 0.28)', ease: 'none', duration: 0.25 }, 0.55)
    // 3) 고정된 동안 한 글자씩 흰색으로
    .to(chars, { color: '#ffffff', ease: 'none', duration: 0.12, stagger: (HOLD - 0.12) / Math.max(1, chars.length - 1) }, 1);
})();

/* =========================================================
   섹션 5 — 제목 글자 채우기 (섹션 3 제목과 같은 방식)
   - 섹션이 화면 맨 위에 닿으면 잠시 고정, 그동안 흐린 흰색 → 한 글자씩 흰색으로
   ========================================================= */
(function initS5() {
  var section = document.querySelector('#s5');
  if (!section || reduced) return;   // 모션 줄이기 : 처음부터 흰 제목

  var title = section.querySelector('.s5__title');

  // 제목을 글자 단위로 쪼갬 (단어는 줄바꿈되지 않게 묶음)
  var chars = [];
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 1) { split(child); return; }
      if (child.nodeType !== 3 || !child.textContent.trim()) return;
      var frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var word = document.createElement('span');
        word.className = 's5__word';
        Array.from(part).forEach(function (ch) {
          var c = document.createElement('span');
          c.textContent = ch;
          c.style.color = 'rgba(255, 255, 255, 0.28)';
          word.appendChild(c);
          chars.push(c);
        });
        frag.appendChild(word);
      });
      child.parentNode.replaceChild(frag, child);
    });
  })(title);

  var HOLD = 0.8;   // 고정되는 길이 (화면 높이의 80%)

  gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: '+=' + (HOLD * 100) + '%',
      pin: true,
      scrub: 0.5
    }
  })
    .to(chars, { color: '#ffffff', ease: 'none', duration: 0.12, stagger: (1 - 0.12) / Math.max(1, chars.length - 1) }, 0);
})();

/* =========================================================
   섹션 4 — 무대 크기 맞추기 (인터랙션 아님, 레이아웃용)
   시안 좌표(2000px 폭)로 만든 무대를 화면 폭에 맞게 축소
   ========================================================= */
(function fitS4() {
  var wrap = document.querySelector('.s4__wrap');
  var stage = document.querySelector('.s4__stage');
  if (!wrap || !stage) return;
  // PC(1280~) : 화면 폭 = 무대 폭 / 태블릿·모바일 : 원통이 화면을 거의 채우도록 더 크게 (최대 0.6배) + 가운데 정렬
  function fit() {
    var W = wrap.clientWidth;
    var s = W >= 1280 ? W / 2000 : Math.min(W / 1100, 0.6);
    stage.style.setProperty('--s', s);
    stage.style.left = ((W - 2000 * s) / 2) + 'px';
    wrap.style.height = (893 * s) + 'px';
  }
  fit();
  window.addEventListener('resize', fit);
})();

/* =========================================================
   섹션 4 — 줄자 고리 안에서 카드 6장이 회전목마처럼 도는 인터랙션 (yesoni.kr 참고)
   - 섹션이 화면 맨 위에 닿으면 고정, 스크롤하는 만큼 진행 (위로 올리면 거꾸로)
   1) 모이기 : 크고 느슨한 줄자 고리가 조여지며, 고리 위에 흩어져 있던 카드들이 같이 조여져 원통으로 모임
   2) 돌아가기 : 다 모이면 스크롤이 잠기고, 원통이 2초 동안 한 바퀴 자동으로 돎 → 끝나면 스크롤 풀림 (한 번만)
      → 6종류가 차례로 가운데에 오고, 나머지는 원 옆·뒤를 따라 돌아감 (뒤쪽에선 카드 뒷면이 보임)
   - 줄자는 카드 원통 바깥을 감싼 하나의 띠로, 카드와 함께 돎
   - 가운데 카드는 12% 크게, 뒤쪽 카드는 어둡게
   - 태블릿·모바일(터치 기기) : 스크롤 인터랙션 없이 모인 원통을 손으로 잡고 끌어서 돌림 (사용자 요청)
   ========================================================= */
(function initS4() {
  var section = document.querySelector('#s4');
  if (!section) return;

  var ring = section.querySelector('.s4__ring');
  var cards = Array.prototype.slice.call(section.querySelectorAll('.s4__card'));
  if (!ring || !cards.length) return;

  // 카드 내용을 앞면으로 감싸고 뒷면 추가
  cards.forEach(function (card) {
    var front = document.createElement('div');
    front.className = 's4__card-front';
    while (card.firstChild) front.appendChild(card.firstChild);
    var back = document.createElement('div');
    back.className = 's4__card-back';
    back.setAttribute('aria-hidden', 'true');
    card.appendChild(front);
    card.appendChild(back);
  });

  var N = cards.length;          // 6
  var STEP_DEG = 360 / N;        // 60°
  function wrap180(d) { return ((d + 180) % 360 + 360) % 360 - 180; }
  function mix(a, b, t) { return a + (b - a) * t; }

  /* ---------- 크기 ---------- */
  var CARD_R = 400;              // 모였을 때 카드 원통 반지름 (카드 사이 틈이 조금 있음)
  var R_TIGHT = 520;             // 모였을 때 줄자 반지름 : 카드에서 조금 떨어져 감김
  var R_LOOSE = 1150;            // 느슨할 때 줄자 반지름
  var TAPE_Y = 95;               // 카드 중심에서 아래로 (카드 아래쪽을 감음)
  var TILT = 34;                 // 비스듬히 감기는 정도
  var SEGS = 64;
  var TICK_PERIOD = 2 * Math.PI * R_TIGHT / SEGS;   // 모였을 때 조각 하나 = 큰 눈금 한 칸

  /* ---------- 줄자 띠 : 원통 둘레 조각들 ---------- */
  var tape = document.createElement('div');
  tape.className = 's4__band';
  tape.setAttribute('aria-hidden', 'true');
  var segs = [];
  for (var k = 0; k < SEGS; k++) {
    var seg = document.createElement('div');
    seg.className = 's4__seg' + (k === 0 ? ' s4__seg--end' : '');
    seg.innerHTML = '<div class="s4__seg-front">' + (k % 2 === 0 ? '<span class="s4__seg-num">' + (k / 2) + '</span>' : '') + '</div><div class="s4__seg-back"></div>';
    tape.appendChild(seg);
    segs.push(seg);
  }
  ring.appendChild(tape);

  /* ---------- 흩어진 상태 (느슨한 고리 위에서 조금씩 어긋나 있음) ---------- */
  var SCATTER = [
    { dx: -110, dy: -90,  dz: -120, rz: -18, rx: 12 },
    { dx: -50,  dy: 90,   dz: 50,   rz: 14,  rx: -10 },
    { dx: -20,  dy: -110, dz: -180, rz: -9,  rx: 8 },
    { dx: 30,   dy: 95,   dz: 40,   rz: 17,  rx: -12 },
    { dx: 65,   dy: -90,  dz: -80,  rz: -15, rx: 10 },
    { dx: 115,  dy: 75,   dz: -40,  rz: 21,  rx: -8 }
  ];

  var st = { gather: reduced ? 1 : 0, spin: 0 };

  // 줄자 높이 : 비스듬히 감김 + 느슨할 때 출렁임
  function tapeY(theta, k) {
    return TAPE_Y - Math.sin(theta * Math.PI / 180) * TILT + Math.sin(theta * Math.PI / 90) * 80 * k;
  }

  function render() {
    var g = Math.min(1, Math.max(0, st.gather)), k = 1 - g;
    var R = mix(R_LOOSE, R_TIGHT, g);
    var cardR = R * CARD_R / R_TIGHT;          // 줄자가 조이는 만큼 카드도 같이 조여짐

    // 카드
    cards.forEach(function (card, i) {
      var sc = SCATTER[i % SCATTER.length];
      var theta = wrap180(i * STEP_DEG + st.spin);
      var depth = Math.cos(theta * Math.PI / 180);                 // 1 = 맨 앞, -1 = 맨 뒤
      var center = Math.max(0, 1 - Math.abs(theta) / STEP_DEG);     // 가운데에 가까울수록 1
      card.style.setProperty('--a', theta.toFixed(2) + 'deg');
      card.style.setProperty('--r', cardR.toFixed(1) + 'px');
      card.style.setProperty('--face', (-theta * 0.8 * k).toFixed(2) + 'deg');   // 느슨할 땐 화면 쪽을 봄
      card.style.setProperty('--sc', (1 + 0.12 * center * g).toFixed(3));
      card.style.setProperty('--dim', (0.45 + 0.55 * (depth + 1) / 2).toFixed(3));
      card.style.setProperty('--dx', (sc.dx * k).toFixed(1) + 'px');
      card.style.setProperty('--dy', (sc.dy * k + (tapeY(theta, k) - TAPE_Y) * k).toFixed(1) + 'px');
      card.style.setProperty('--dz', (sc.dz * k).toFixed(1) + 'px');
      card.style.setProperty('--rz', (sc.rz * k).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (sc.rx * k).toFixed(2) + 'deg');
    });

    // 줄자 : 같은 간격의 조각들이 카드와 함께 돎
    var step = 360 / SEGS;
    for (var j = 0; j < SEGS; j++) {
      var a0 = j * step + st.spin, a1 = a0 + step, am = a0 + step / 2;
      var w = 2 * R * Math.sin(step * Math.PI / 360);
      var y0 = tapeY(a0, k), y1 = tapeY(a1, k), dy = y1 - y0;
      var len = Math.hypot(w, dy) + 1.5;
      var tiltZ = Math.atan2(dy, w) * 180 / Math.PI;
      var s = segs[j].style;
      s.width = len.toFixed(1) + 'px';
      s.setProperty('--k', (len / TICK_PERIOD).toFixed(3));
      s.transform = 'translate(' + (-len / 2).toFixed(1) + 'px,' + ((y0 + y1) / 2 - 22).toFixed(1) + 'px) rotateY(' + am.toFixed(2) + 'deg) translateZ(' + R.toFixed(1) + 'px) rotateZ(' + tiltZ.toFixed(2) + 'deg)';
    }
  }
  render();
  if (reduced) return;   // 모션 줄이기 : 모인 상태 그대로

  var mm = gsap.matchMedia();

  /* 나누는 기준은 창 폭이 아니라 기기 : 마우스 기기(PC)는 창이 좁아도 스크롤 인터랙션, 터치 기기(폰·태블릿)는 끌어서 돌리기
     (창 폭으로 나눴더니 PC에서 창이 1279px 이하일 때 스크롤 인터랙션이 꺼졌음) */
  var MQ_MOUSE = '(hover: hover) and (pointer: fine)';
  var MQ_TOUCH = '(hover: none), (pointer: coarse)';

  /* ---------- PC (마우스 기기) : 스크롤 진행 ----------
     고정 구간 = 모이기(화면 1개 길이) + 여유(화면 0.4개 길이)
     모이기가 끝나는 지점에서 스크롤을 잠그고 → 원통이 한 바퀴 자동으로 돈 뒤 → 잠금 해제
     한 번 돈 뒤에는 다시 돌지 않음 (위로 올라갔다 내려와도) */
  mm.add(MQ_MOUSE, function () {
    st.gather = 0; st.spin = 0; render();

    var GATHER_LEN = 1;     // 모이기 스크롤 길이 (화면 높이 배수)
    var TAIL_LEN = 0.4;     // 다 돈 뒤 고정이 풀리기까지 여유
    ScrollTrigger.create({ trigger: section, start: 'top top', end: '+=' + (GATHER_LEN + TAIL_LEN) * 100 + '%', pin: true });

    // 1) 모이기 : 스크롤에 붙어서, 반동 없이
    gsap.timeline({
      scrollTrigger: { trigger: section, start: 'top top', end: '+=' + GATHER_LEN * 100 + '%', scrub: 0.6 },
      onUpdate: render
    }).to(st, { gather: 1, duration: 1, ease: 'power2.inOut' }, 0);

    // 2) 한 바퀴 돌기 : 2초 동안 360° → 처음 카드(OTT)가 다시 가운데
    var played = false, locked = false, lockY = 0;

    function blockScroll(e) { if (locked) e.preventDefault(); }
    function blockKeys(e) {
      if (!locked) return;
      if ([' ', 'Spacebar', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) !== -1) e.preventDefault();
    }
    function holdPosition() { if (locked && Math.abs(window.scrollY - lockY) > 1) window.scrollTo(0, lockY); }   // 스크롤바를 끌어도 제자리
    window.addEventListener('wheel', blockScroll, { passive: false });
    window.addEventListener('touchmove', blockScroll, { passive: false });
    window.addEventListener('keydown', blockKeys);
    window.addEventListener('scroll', holdPosition);

    function playOnce(y) {
      played = true;
      track('view_category_spin', {});
      locked = true;
      lockY = y;
      window.scrollTo(0, lockY);                 // 빠르게 내려와 지나쳤으면 모인 지점으로 되돌림
      var tl = gsap.timeline({
        delay: 0.3,                              // 모이기(scrub) 마무리를 잠깐 기다림
        onComplete: function () { locked = false; }
      });
      // 멈춤 없이 한 바퀴를 2초 동안 부드럽게 (사용자 요청 : 빨리 지나가게)
      tl.to(st, { spin: -360, duration: 2, ease: 'power2.inOut', onUpdate: render });
      tl.add(function () { st.spin = 0; render(); });   // 360° = 0° (같은 모습) → 값만 정리
    }

    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=' + GATHER_LEN * 100 + '%',
      onLeave: function (self) {
        if (played) return;
        if (performance.now() - navJumpAt < 1000) { played = true; return; }   // 헤더 메뉴로 건너뛴 경우
        // 새로고침 등으로 이미 한참 아래에 있으면 되돌리지 않고 돈 것으로 침
        if (window.scrollY - self.end > window.innerHeight * 1.5) { played = true; return; }
        playOnce(self.end);
      }
    });

    return function () {   // 기기 조건이 바뀌면 잠금·이벤트 정리
      locked = false;
      window.removeEventListener('wheel', blockScroll);
      window.removeEventListener('touchmove', blockScroll);
      window.removeEventListener('keydown', blockKeys);
      window.removeEventListener('scroll', holdPosition);
    };
  });

  /* ---------- 태블릿·모바일 (터치 기기) : 스크롤 인터랙션 없이, 손(마우스)으로 잡고 옆으로 끌어서 돌리기 (사용자 요청)
     - 처음부터 모인 원통 상태, 고정·스크롤 잠금 없음
     - 끄는 만큼 돌고, 놓으면 던진 속도만큼 조금 더 돈 뒤 가장 가까운 카드가 가운데에 멈춤
     - 위아래로 쓸면 페이지 스크롤 (touch-action: pan-y) */
  mm.add(MQ_TOUCH, function () {
    st.gather = 1; st.spin = 0; render();
    var stage = section.querySelector('.s4__stage');
    var DEG_PER_PX = 0.35;           // 화면에서 1px 끌 때 도는 각도
    var dragging = false, startX = 0, startSpin = 0, lastX = 0, lastT = 0, vel = 0, tween = null;

    function down(e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      if (tween) tween.kill();
      startX = lastX = e.clientX; startSpin = st.spin; lastT = performance.now(); vel = 0;
      section.classList.add('is-dragging');
      if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!dragging) return;
      var now = performance.now(), dt = Math.max(1, now - lastT);
      vel = vel * 0.6 + ((e.clientX - lastX) / dt) * 0.4;   // px/ms (부드럽게)
      lastX = e.clientX; lastT = now;
      st.spin = startSpin + (e.clientX - startX) * DEG_PER_PX;
      render();
    }
    function up() {
      if (!dragging) return;
      dragging = false;
      section.classList.remove('is-dragging');
      var target = st.spin + vel * 300 * DEG_PER_PX;                // 던진 만큼 더
      target = Math.round(target / STEP_DEG) * STEP_DEG;            // 가장 가까운 카드가 가운데
      var idx = ((Math.round(-target / STEP_DEG) % N) + N) % N;     // 가운데에 오는 카드
      var t = cards[idx].querySelector('.s4__card-title');
      track('rotate_category_cards', { center_card: t ? t.textContent.trim() : String(idx) });
      tween = gsap.to(st, { spin: target, duration: 0.8, ease: 'power3.out', onUpdate: render });
    }
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('lostpointercapture', up);

    return function () {
      if (tween) tween.kill();
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', up);
      stage.removeEventListener('lostpointercapture', up);
    };
  });
})();

/* =========================================================
   섹션 7 — [ ] → [ 큐레이션 핏 ] → [ 큐핏 ] → 반원 눈금  (스토리보드 섹션7 ~ 인터렉션4)
   - 섹션이 화면 맨 위에 닿으면 고정, 스크롤하는 만큼 진행 (위로 올리면 거꾸로)
   1) 빈 괄호 [ ] 가 벌어지며 사이에서 '큐레이션 핏' 이 한 글자씩 나타남
   2) '레이션 ' 이 접혀 사라지며 괄호가 다시 좁혀져 [ 큐핏 ]
   3~4) [ 큐핏 ] 이 살짝 내려가고, 위쪽 반원 눈금이 오른쪽 끝 → 꼭대기 → 왼쪽 끝으로 하나씩 생김
   5) 섹션 8 (같은 화면) : 눈금은 그대로, [ 큐핏 ] 이 사라지고 '당신의 구독료도…' 제목·부제·버튼이 차례로 나타남
   6) '다이어트' 에 메인 컬러 띠가 왼쪽부터 깔림 (섹션 2 제목 하이라이트처럼)
   ========================================================= */
(function initS7() {
  var section = document.querySelector('#s7');
  if (!section) return;

  var inner = section.querySelector('.s7__inner');
  var mid = section.querySelector('.s7__mid');
  if (!inner || !mid) return;

  /* ---------- 반원 눈금 (스토리보드 인터렉션3~4) ----------
     스토리보드 2000×1125 좌표 : 중심 (1000, 945), 오른쪽 끝(0°) → 꼭대기(90°) → 왼쪽 끝(180°)
     60칸(3°) 간격 61개, 5칸(15°)마다 길고 굵은 눈금 (양 끝·꼭대기 포함, 좌우 대칭) */
  var dial = section.querySelector('.s7__dial');
  var ticks = [];
  if (dial) {
    var CX = 1000, CY = 945, STEPS = 60, NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i <= STEPS; i++) {
      var major = i % 5 === 0;
      var a = Math.PI * i / STEPS;                      // 0 = 오른쪽 → π = 왼쪽
      var r0 = major ? 694 : 708, r1 = major ? 788 : 773;
      var cos = Math.cos(a), sin = Math.sin(a);
      var ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', (CX + cos * r0).toFixed(1));
      ln.setAttribute('y1', (CY - sin * r0).toFixed(1));
      ln.setAttribute('x2', (CX + cos * r1).toFixed(1));
      ln.setAttribute('y2', (CY - sin * r1).toFixed(1));
      ln.setAttribute('pathLength', '1');               // 안쪽 끝에서 바깥쪽으로 그어지게 (dashoffset 1 → 0)
      ln.setAttribute('class', 's7__tick' + (major ? ' s7__tick--major' : ''));
      dial.appendChild(ln);
      ticks.push(ln);
    }
  }

  // 모바일 : 반원 둘레만 남기도록 viewBox를 잘라 화면 폭에 크게 (CSS가 위쪽 무지개처럼 배치)
  var mqMobile = window.matchMedia('(max-width: 767px)');
  function setDialView() {
    if (dial) dial.setAttribute('viewBox', mqMobile.matches ? '190 140 1620 830' : '0 0 2000 1125');
  }
  setDialView();
  if (mqMobile.addEventListener) mqMobile.addEventListener('change', function () { setDialView(); ScrollTrigger.refresh(); });

  // 섹션 8 내용 (같은 화면에서 [ 큐핏 ] 다음에 나타남)
  var s8 = section.querySelector('.s8');
  var s8Items = s8 ? Array.prototype.slice.call(s8.querySelectorAll('.s8__title-line, .s8__sub, .s8__btn')) : [];
  var s8Hl = section.querySelector('.s8__hl-bg');

  if (reduced) {   // 모션 줄이기 : 반원 눈금 + 섹션 8 내용만 (마지막 장면)
    section.querySelector('.s7__word').style.visibility = 'hidden';
    return;
  }

  // 0) 배경 전환 (섹션 2→3의 반대) : 섹션이 아래에서 들어올 때부터 맨 위에 닿을 때까지
  //    아래쪽부터 파스텔이 차올라 네이비를 밀어내고, 괄호는 흰색 → 진한 색
  var word = section.querySelector('.s7__word');
  gsap.timeline({
    scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: 0.5 }
  })
    // 위쪽 끝(섹션 6과 맞닿은 곳)은 경계가 화면 꼭대기에 거의 닿을 때까지 네이비로 남겨 끊김 없이 이어지게
    .fromTo(section, { '--fill': -35 }, { '--fill': 65, ease: 'none', duration: 0.9 }, 0)
    .to(section, { '--fill': 100, ease: 'none', duration: 0.1 }, 0.9)
    .fromTo(word, { color: '#ffffff' }, { color: '#0f1a22', ease: 'none', duration: 0.3 }, 0.45);

  // 글자 하나씩 나타나도록 쪼갬 (공백은 그대로)
  var letters = [];
  Array.prototype.slice.call(inner.children).forEach(function (part) {
    var text = part.textContent;
    part.textContent = '';
    Array.from(text).forEach(function (ch) {
      var c = document.createElement('span');
      c.textContent = ch;
      c.style.display = 'inline-block';
      part.appendChild(c);
      if (ch.trim()) letters.push(c);
    });
  });

  // 펼쳤을 때 폭 / 접힐 부분 폭 (글꼴·화면 크기가 바뀌면 다시 잼)
  var fullW = 0, midW = 0;
  function measure() {
    var pi = inner.style.width, pm = mid.style.width;
    inner.style.width = 'auto';
    mid.style.width = 'auto';
    fullW = inner.offsetWidth;
    midW = mid.offsetWidth;
    inner.style.width = pi;
    mid.style.width = pm;
  }
  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  var HOLD = 6.5;   // 고정되는 길이 (화면 높이의 650%)

  gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: '+=' + (HOLD * 100) + '%',
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true
    }
  })
    // 0) 빈 괄호 상태로 잠시
    .set(inner, { width: 0 }, 0)
    // 1) 괄호가 벌어지며 '큐레이션 핏'
    .fromTo(inner, { width: 0 }, { width: function () { return fullW; }, duration: 1, ease: 'power2.inOut' }, 0.3)
    .fromTo(letters, { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: 0.45, ease: 'power2.out', stagger: 0.08 }, 0.45)
    // 2) '레이션 ' 이 접히며 [ 큐핏 ]
    .fromTo(mid, { width: function () { return midW; }, opacity: 1 }, { width: 0, opacity: 0, duration: 1, ease: 'power2.inOut' }, 2.1)
    .to(inner, { width: function () { return fullW - midW; }, duration: 1, ease: 'power2.inOut' }, 2.1)
    // 3) [ 큐핏 ] 이 살짝 아래로 (스토리보드 글자 중심 558 → 628 / 1125)
    // (모바일 : 반원이 글자 위쪽 무지개라 반대로 살짝 위로 올려 반원 안에 들어가게)
    .to(word, { y: function () {
      if (mqMobile.matches && dial) return -(dial.getBoundingClientRect().width / 1620 * 773) * 0.42;
      return section.clientHeight * 70 / 1125;
    }, duration: 0.8, ease: 'power2.inOut' }, 3.5)
    // 3~4) 반원 눈금이 오른쪽 끝부터 왼쪽 끝까지 무지개 그려지듯 하나씩 생김 (각 눈금은 안쪽에서 바깥쪽으로 그어짐)
    .fromTo(ticks, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power1.out', stagger: 2.4 / Math.max(1, ticks.length - 1) }, 3.7)
    // 5) 섹션 8 : 눈금은 그대로, [ 큐핏 ] 이 사라지고 제목·부제·시작하기 버튼이 차례로 나타남
    .to(word, { autoAlpha: 0, yPercent: -30, duration: 0.5, ease: 'power2.in' }, 6.6)
    .fromTo(s8Items, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.15 }, 6.95)
    // 6) '다이어트' 에 메인 컬러 띠가 왼쪽부터 깔림 (섹션 2 제목 하이라이트와 같은 방식)
    .fromTo(s8Hl, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, 7.9)
    // 잠시 머무름
    .to({}, { duration: 0.8 });
})();

/* =========================================================
   섹션 9 — FAQ 열고 닫기
   - 질문을 누르면 답변이 부드럽게 펼쳐지고, 다시 누르면 접힘 (처음엔 모두 닫힘)
   - 여러 개를 동시에 펼쳐 둘 수 있음
   ========================================================= */
(function initS9() {
  var section = document.querySelector('#s9');
  if (!section) return;

  Array.prototype.slice.call(section.querySelectorAll('.s9__item')).forEach(function (item) {
    var btn = item.querySelector('.s9__q');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var num = item.querySelector('.s9__num'), q = item.querySelector('.s9__q-text');
      track('faq_toggle', { action: open ? 'open' : 'close', faq_number: num ? num.textContent.trim() : '', faq_question: q ? q.textContent.trim() : '' });
    });
  });
})();

/* =========================================================
   섹션 6 — 터치 화면(마우스 없음)에서는 카드를 탭하면 뒤집힘 (다시 탭하면 돌아옴)
   PC는 기존처럼 마우스를 올리면 뒤집힘 (CSS :hover)
   ========================================================= */
(function initS6Touch() {
  if (!window.matchMedia('(hover: none)').matches) return;
  Array.prototype.slice.call(document.querySelectorAll('.s6__item')).forEach(function (item) {
    item.addEventListener('click', function () { item.classList.toggle('is-flipped'); });
  });
})();

/* =========================================================
   이벤트 기록 — 섹션 보기 · 스크롤 깊이 · 시작하기 버튼 · 기능 카드 보기
   (인터랙션에는 영향 없음, GA4로 보내기만 함)
   ========================================================= */
(function initTracking() {

  // 섹션 보기 : 섹션이 화면 가운데 줄을 처음 지날 때 한 번씩
  var SECTION_NAMES = { s1: '인트로', s2: '문제 수치', s3: '구독 서비스 더미', s5: '한곳에 모아 관리', s4: '구독 종류 카드', s6: '기능 8가지', s7: '큐핏 브랜드', s9: 'FAQ' };
  if ('IntersectionObserver' in window) {
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.id;
        if (!en.isIntersecting || seen[id]) return;
        seen[id] = true;
        track('section_view', { section_id: id, section_name: SECTION_NAMES[id] || id });
        io.unobserve(en.target);
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    Object.keys(SECTION_NAMES).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  // 마지막 장면(섹션 8 : 다이어트 문구·시작하기 버튼)이 보였을 때 한 번
  var s8 = document.querySelector('.s8__btn');
  if (s8) {
    var s8Seen = false;
    ScrollTrigger.create({
      trigger: '#s7', start: 'top top', end: 'bottom bottom',
      onUpdate: function () {
        if (s8Seen || parseFloat(getComputedStyle(s8).opacity) < 0.9) return;
        s8Seen = true;
        track('section_view', { section_id: 's8', section_name: '구독료 다이어트 · 시작하기' });
      }
    });
  }

  // 스크롤 깊이 : 25 / 50 / 75 / 100 % 처음 도달할 때 한 번씩
  var depths = [25, 50, 75, 100], reached = {};
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    var pct = (window.scrollY / max) * 100;
    depths.forEach(function (d) {
      if (!reached[d] && pct >= d - 0.5) { reached[d] = true; track('scroll_depth', { percent: d }); }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // 시작하기 버튼 → 앱으로 이동 (섹션 8 버튼 / 헤더 버튼)
  [['.s8__btn', 's8'], ['.hd__btn', 'header']].forEach(function (pair) {
    var btn = document.querySelector(pair[0]);
    if (btn) btn.addEventListener('click', function (e) {
      var data = { location: pair[1], link_url: btn.getAttribute('href'), button_text: btn.textContent.trim() };
      // 새 탭으로 여는 클릭(Ctrl·Cmd·Shift·가운데 버튼)은 그대로 둠
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) { track('click_start', data); return; }
      // 페이지가 바로 넘어가면 GA4가 이벤트를 못 보내서 사라짐 → 보낸 뒤(최대 0.5초) 이동
      e.preventDefault();
      var href = btn.href, gone = false;
      function go() { if (!gone) { gone = true; location.href = href; } }
      data.transport_type = 'beacon';
      data.event_callback = go;
      data.event_timeout = 500;
      track('click_start', data);
      setTimeout(go, 600);   // GA4가 막혀 있어도(광고 차단 등) 이동은 꼭 되게
    });
  });

  // 기능 카드(섹션 6) 뒷면 보기 : 마우스 올림(0.4초 이상) / 탭 / 키보드 포커스 — 카드마다 처음 한 번
  var cardSeen = {};
  Array.prototype.slice.call(document.querySelectorAll('.s6__item')).forEach(function (item) {
    var nameEl = item.querySelector('.s6__name');
    var name = nameEl ? nameEl.textContent.trim() : '';
    var timer = null;
    function send(method) {
      if (cardSeen[name]) return;
      cardSeen[name] = true;
      track('view_feature_card', { feature_name: name, method: method });
    }
    item.addEventListener('mouseenter', function () {
      if (!window.matchMedia('(hover: hover)').matches) return;
      timer = setTimeout(function () { send('hover'); }, 400);
    });
    item.addEventListener('mouseleave', function () { clearTimeout(timer); });
    item.addEventListener('click', function () { if (window.matchMedia('(hover: none)').matches) send('tap'); });
    item.addEventListener('focus', function () {   // 키보드(Tab)로 들어왔을 때만 (탭·클릭으로 생긴 포커스는 제외)
      var kb = true;
      try { kb = item.matches(':focus-visible'); } catch (e) {}
      if (kb) send('focus');
    });
  });
})();

/* =========================================================
   헤더
   - 메뉴를 누르면 그 섹션으로 바로 이동 (구독 서비스 = 섹션 3 서비스 태그 더미 / 큐핏 소개 = 기능 카드 / FAQ)
   - 맨 위에서는 투명, 조금 내리면 반투명 판
   - 섹션 1에선 항상 보이고, 그 아래에선 스크롤을 내리면 위로 숨고 올리면 다시 내려옴 (사용자 요청)
   - 헤더 밑이 네이비일 때(섹션 3 네이비 이후 · 5 · 4 · 6 · 7 네이비 부분)는 어두운 판 + 흰 글씨
   ========================================================= */
(function initHeader() {
  var hd = document.getElementById('hd');
  if (!hd) return;

  // 메뉴 클릭 → 섹션으로 이동
  Array.prototype.slice.call(hd.querySelectorAll('a[href^="#"]')).forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      navJumpAt = performance.now();
      // 섹션 맨 위보다 2px 더 : 정확히 맨 위에 서면 'top top' 시작 트리거(섹션 3 태그 떨어지기 등)가 안 켜짐
      var y = id === 's1' ? 0 : target.getBoundingClientRect().top + window.scrollY + 2;
      window.scrollTo(0, Math.round(y));
      lastY = window.scrollY;   // 메뉴로 이동한 건 '내림'으로 치지 않음 (헤더 그대로 보임)
      setHidden(false);
      track('click_nav', { menu: a.getAttribute('data-menu') || a.textContent.trim(), target_section: id });
    });
  });

  // 헤더 밑 색 판단
  var secs = ['s1', 's2', 's3', 's5', 's4', 's6', 's7', 's9']
    .map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var lastDark = null, lastScrolled = null;

  function isDarkAt(y) {
    for (var i = 0; i < secs.length; i++) {
      var el = secs[i], r = el.getBoundingClientRect();
      if (r.top > y || r.bottom <= y) continue;
      var id = el.id, o = (y - r.top) / r.height * 100;   // 섹션 맨 위에서 몇 % 지점인지
      if (id === 's5' || id === 's4' || id === 's6') return true;
      if (id === 's3') {   // --edge : 위쪽에 남은 파스텔 높이(%)
        var edge = parseFloat(getComputedStyle(el).getPropertyValue('--edge'));
        return isNaN(edge) ? false : o > edge;
      }
      if (id === 's7') {   // --fill : 아래에서 차오른 파스텔 높이(%)
        var fill = parseFloat(getComputedStyle(el).getPropertyValue('--fill'));
        return isNaN(fill) ? false : o < 100 - fill;
      }
      return false;
    }
    return false;
  }

  // 보이기·숨기기 : 섹션 1에선 항상 보임 / 그 아래에선 내리면 숨고, 올리면 다시 보임
  var s2 = document.getElementById('s2');
  var lastY = window.scrollY, hidden = false;
  function setHidden(h) {
    if (h === hidden) return;
    hidden = h;
    hd.classList.toggle('is-hidden', h);
  }

  function update() {
    var dark = isDarkAt(hd.offsetHeight / 2);
    var y = window.scrollY;
    var scrolled = y > 10;
    if (dark !== lastDark) { hd.classList.toggle('is-dark', dark); lastDark = dark; }
    if (scrolled !== lastScrolled) { hd.classList.toggle('is-scrolled', scrolled); lastScrolled = scrolled; }

    var inS1 = !s2 || s2.getBoundingClientRect().top > hd.offsetHeight;   // 아직 섹션 1 (고정 구간 포함)
    var dy = y - lastY;
    if (inS1 || hd.contains(document.activeElement)) setHidden(false);   // 키보드로 메뉴에 있을 때도 보임
    else if (dy > 4) setHidden(true);          // 내림 → 숨김
    else if (dy < -4) setHidden(false);        // 올림 → 보임
    if (Math.abs(dy) > 4 || inS1) lastY = y;   // 아주 조금 흔들리는 건 무시
  }
  gsap.ticker.add(update);   // 스크롤을 늦게 따라오는 색 변화(scrub)까지 맞추려고 매 프레임 확인
  update();
})();
