/* ==========================================================================
   달빛 타로 — app.js
   화면 흐름: 주제 선택 → 카드 뽑기 → 리딩 결과
   모든 계산은 브라우저 안에서만 이루어지고 어디에도 저장·전송되지 않습니다.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var RCFG = CFG.reading || {};

  /* ── 주제 정의 ──────────────────────────────────────────────────────── */
  var TOPICS = {
    daily1: { key: 'c', title: '오늘의 운세', sub: '한 장으로 보는 오늘의 기운', count: 1,
              positions: ['오늘의 메시지'], icon: '☀', countLabel: '1장' },
    daily3: { key: 'c', title: '오늘의 운세', sub: '오전 · 오후 · 저녁의 흐름', count: 3,
              positions: ['오전', '오후', '저녁'], icon: '☾', countLabel: '3장' },
    work3:  { key: 'w', title: '일 · 재물운', sub: '현재 · 조언 · 결과', count: 3,
              positions: ['현재', '조언', '결과'], icon: '✦', countLabel: '3장' },
    love3:  { key: 'l', title: '연애 · 인간관계', sub: '현재 · 조언 · 결과', count: 3,
              positions: ['현재', '조언', '결과'], icon: '♡', countLabel: '3장' },
    custom: { key: 'c', title: '질문 리딩', sub: '직접 적은 질문에 답합니다', count: 3,
              positions: ['현재', '조언', '결과'], icon: '?', countLabel: '3장' }
  };
  var TOPIC_ORDER = ['daily1', 'daily3', 'work3', 'love3'];

  var ELEMENT_MSG_MUSE = {
    wands:     '영감의 불이 리딩의 중심을 밝혔습니다. 계산보다 한 번의 도전이, 망설임보다 붓끝의 첫 획이 답을 그립니다.',
    cups:      '감정의 물이 리딩의 중심을 적셨습니다. 이번 이야기의 열쇠는 사람과 마음입니다. 흐르게 두면 답도 흐릅니다.',
    swords:    '목소리의 공기가 리딩의 중심을 가로질렀습니다. 생각과 말이 이야기를 바꿉니다. 진실한 한마디가 가장 맑은 힘입니다.',
    pentacles: '물질의 흙이 리딩의 중심을 받쳐 줍니다. 마음보다 손끝과 숫자가 답을 줍니다. 지금 가진 것을 정확히 세어 보세요.'
  };
  var ELEMENT_MSG = {
    wands:     '완드(불)가 중심을 잡았습니다. 계산보다 행동이, 망설임보다 한 걸음이 답을 만드는 흐름입니다.',
    cups:      '컵(물)이 중심을 잡았습니다. 이번 리딩의 열쇠는 사람과 마음입니다. 감정을 숨기면 답도 숨습니다.',
    swords:    '소드(공기)가 중심을 잡았습니다. 생각과 말이 흐름을 바꿉니다. 사실을 확인하고 말하는 것이 힘입니다.',
    pentacles: '펜타클(흙)이 중심을 잡았습니다. 마음보다 숫자와 기반이 답을 줍니다. 지금 가진 것을 정확히 세어 보세요.'
  };
  var COLOR_BY_SUIT = {
    wands: '붉은색 · 주황', cups: '푸른색 · 은빛',
    swords: '흰색 · 하늘색', pentacles: '황금색 · 초록'
  };
  var HOURS = ['아침 7~9시', '오전 10~12시', '점심 무렵', '오후 2~4시', '해 질 무렵', '밤 9~11시'];

  /* ── 상태 ───────────────────────────────────────────────────────────── */
  var state = { topicId: null, topic: null, question: '', picks: [], deckId: 'moon' };

  /* ── 덱(🌙 달빛 ↔ ✨ 뮤즈) 상태 ───────────────────────────────────── */
  var DECK_KEY = 'tarotDeck';
  var DECK_COPY = {
    moon: {
      eyebrow: '78장의 카드가 오늘의 이야기를 기다립니다',
      title: '오늘, 카드가<br>건네는 한마디',
      lede: '마음속 질문을 하나 떠올리고 카드를 골라 보세요.<br>정방향과 역방향, 그리고 카드의 자리가 흐름을 읽어 드립니다.',
      note: '🌙 클래식한 달빛 카드로 담담하게 오늘의 흐름을 읽어 드립니다.',
      docTitle: '달빛 타로 · 오늘의 카드 한 장 | MOONLIGHT TAROT'
    },
    muse: {
      eyebrow: '뮤즈가 속삭이는 78장의 영감 카드',
      title: '오늘, 당신의<br>뮤즈가 건네는 말',
      lede: '마음속 질문을 하나 떠올리고 카드를 골라 보세요.<br>보헤미안 별빛이 깃든 뮤즈 카드가 영감의 언어로 답해 드립니다.',
      note: '✨ 영감 · 감정 · 목소리 · 물질 — 뮤즈의 시적인 한마디와 함께 읽어 드립니다.',
      docTitle: '뮤즈 타로 · 오늘의 영감 한 장 | MUSE TAROT'
    }
  };
  function loadDeckPref() {
    try {
      var v = window.localStorage ? window.localStorage.getItem(DECK_KEY) : null;
      return v === 'muse' ? 'muse' : 'moon';
    } catch (e) { return 'moon'; }
  }
  function saveDeckPref(d) {
    try { if (window.localStorage) window.localStorage.setItem(DECK_KEY, d); } catch (e) {}
  }
  function isMuse() {
    return state.deckId === 'muse' && typeof window.museCardName === 'function';
  }
  function vName(card) { return isMuse() ? window.museCardName(card) : card.name; }
  function vEn(card) { return isMuse() ? window.museCardEn(card) : card.en; }
  function vSuit(s) {
    return isMuse() && window.MUSE_SUIT_LABEL ? window.MUSE_SUIT_LABEL[s] : window.SUIT_LABEL[s];
  }
  function vLine(card, rev) {
    return isMuse() && typeof window.museLine === 'function' ? window.museLine(card, rev) : null;
  }
  function applyDeck(deck, persist) {
    state.deckId = (deck === 'muse') ? 'muse' : 'moon';
    if (typeof window.setCardDeck === 'function') window.setCardDeck(state.deckId);
    var muse = state.deckId === 'muse';
    if (document.body) {
      document.body.classList.toggle('deck-muse', muse);
      document.body.setAttribute('data-deck', state.deckId);
    }
    var sw = $('#deckSwitch');
    if (sw) {
      var opts = sw.querySelectorAll('.deck-opt');
      Array.prototype.forEach.call(opts, function (btn) {
        var on = btn.getAttribute('data-deck') === state.deckId;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    var cp = DECK_COPY[state.deckId];
    var e1 = $('#introEyebrow'); if (e1) e1.textContent = cp.eyebrow;
    var t1 = $('#introTitle'); if (t1) t1.innerHTML = cp.title;
    var l1 = $('#introLede'); if (l1) l1.innerHTML = cp.lede;
    var n1 = $('#deckNote'); if (n1) n1.textContent = cp.note;
    renderHeroFan();
    document.title = cp.docTitle;
    if (persist) saveDeckPref(state.deckId);
  }

  /* ── 히어로 쇼케이스: 현재 덱의 대표 카드 3장 ──────────────────────── */
  var HERO_PICKS = { moon: ['m02', 'm17', 'm21'], muse: ['m00', 'm17', 'm19'] };
  var HERO_DECK_LABEL = { moon: '달빛 덱', muse: '뮤즈 덱' };
  function cardById(id) {
    var d = window.DECK || [];
    for (var i = 0; i < d.length; i++) { if (d[i].id === id) return d[i]; }
    return null;
  }
  function renderHeroFan() {
    var fan = $('#heroFan');
    if (!fan || !window.DECK) return;
    var ids = HERO_PICKS[state.deckId] || HERO_PICKS.moon;
    var names = [];
    var html = '';
    ids.forEach(function (id) {
      var card = cardById(id);
      if (!card) return;
      var nm = vName(card);
      names.push(nm);
      /* 첫 화면에 바로 보이는 카드라 지연 로딩 대신 즉시 로딩 */
      var art = (typeof window.cardImageSrc === 'function')
        ? '<img class="card-img" src="' + esc(window.cardImageSrc(card)) +
          '" alt="" loading="eager" decoding="async" draggable="false">'
        : cardArt(card);
      html += '<span class="hero-card">' + art +
        '<span class="card-plate" aria-hidden="true">' + esc(nm) + '</span>' +
      '</span>';
    });
    fan.innerHTML = html;
    fan.setAttribute('aria-label',
      HERO_DECK_LABEL[state.deckId] + ' 대표 카드 ' + names.length + '장 — ' + names.join(' · '));

    /* 배너 카드 이미지를 못 불러오면 SVG 카드로 대체 */
    var cards = fan.querySelectorAll('.hero-card');
    Array.prototype.forEach.call(cards, function (el, i) {
      var card = cardById(ids[i]);
      if (!card) return;
      var img = el.querySelector('img.card-img');
      if (!img) return;
      img.addEventListener('error', function () {
        img.outerHTML = cardArt(card);
        var plate = el.querySelector('.card-plate');
        if (plate) plate.hidden = true;
      });
    });
  }

  /* ── 도우미 ─────────────────────────────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function showScreen(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
      var on = screens[i].id === id;
      screens[i].classList.toggle('is-active', on);
      screens[i].hidden = !on;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function todayLabel() {
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    var d = new Date();
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' +
           days[d.getDay()] + '요일';
  }
  function cardArt(card) { return window.cardFaceSVG(card); }
  function backArt() { return window.cardBackSVG(); }

  /* 카드 그림: 일러스트 이미지(assets/cards/*.webp)를 쓰고, 로드 실패 시 SVG로 폴백 */
  function cardImgHTML(card) {
    if (typeof window.cardImageSrc !== 'function') return '';
    return '<img class="card-img" src="' + esc(window.cardImageSrc(card)) + '" alt="' + esc(card.name) +
           '" loading="lazy" decoding="async" draggable="false">';
  }
  function backImgHTML() {
    if (typeof window.cardBackImageSrc !== 'function') return '';
    return '<img class="card-img" src="' + esc(window.cardBackImageSrc()) +
           '" alt="타로 카드 뒷면" decoding="async" draggable="false">';
  }
  function attachImgFallback(root, faceSel, makeFallback) {
    var face = root.querySelector(faceSel);
    if (!face) return;
    var img = face.querySelector('img.card-img');
    if (!img) return;
    img.addEventListener('error', function () {
      img.outerHTML = makeFallback();
      var plate = face.querySelector('.card-plate');
      if (plate) plate.hidden = true; /* SVG에는 이름이 이미 그려져 있음 */
    });
  }

  function cardEl(card, opts) {
    opts = opts || {};
    var rev = !!opts.rev;
    var wrap = document.createElement('div');
    wrap.className = 'card' + (rev ? ' is-reversed' : '');
    wrap.innerHTML =
      '<div class="card-inner">' +
        '<div class="face face-back">' + (backImgHTML() || backArt()) + '</div>' +
        '<div class="face face-front">' + (cardImgHTML(card) || cardArt(card)) +
          '<span class="card-plate" aria-hidden="true">' + esc(opts.name || card.name) + '</span>' +
        '</div>' +
      '</div>';
    attachImgFallback(wrap, '.face-back', function () { return backArt(); });
    attachImgFallback(wrap, '.face-front', function () { return cardArt(card); });
    return wrap;
  }

  /* ── 1. 주제 목록 ───────────────────────────────────────────────────── */
  function buildTopics() {
    var box = $('#topicList');
    if (!box) return;
    var html = '';
    TOPIC_ORDER.forEach(function (id) {
      var t = TOPICS[id];
      html += '<button class="topic" type="button" data-topic="' + id + '">' +
        '<span class="topic-icon" aria-hidden="true">' + t.icon + '</span>' +
        '<span class="topic-body">' +
          '<span class="topic-title">' + t.title + '</span>' +
          '<span class="topic-sub">' + t.sub + '</span>' +
        '</span>' +
        '<span class="topic-count">' + t.countLabel + '</span>' +
      '</button>';
    });
    box.innerHTML = html;
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('.topic');
      if (btn) beginReading(btn.getAttribute('data-topic'), '');
    });
  }

  /* ── 2. 셔플 → 카드 뽑기 ───────────────────────────────────────────── */
  function beginReading(topicId, question) {
    state.topicId = topicId;
    state.topic = TOPICS[topicId];
    state.question = question || '';
    state.picks = [];

    var ritual = $('#ritual');
    if (ritual) {
      ritual.hidden = false;
      setTimeout(function () {
        ritual.hidden = true;
        openDraw();
      }, 950);
    } else {
      openDraw();
    }
  }

  function openDraw() {
    var t = state.topic;
    $('#drawTopic').textContent = t.title + ' · ' + t.countLabel;
    $('#drawCount').textContent = t.count + '장';
    var q = $('#drawQuestion');
    if (state.question) { q.textContent = '“' + state.question + '”'; q.hidden = false; }
    else { q.hidden = true; }

    showScreen('screenDraw');
    buildFan();
    updatePickUI();
  }

  function fanCount() {
    if (RCFG.fanCount && RCFG.fanCount > 3) return RCFG.fanCount;
    var w = window.innerWidth;
    if (w < 360) return 7;
    if (w < 460) return 9;
    if (w < 700) return 11;
    return 13;
  }

  function buildFan() {
    var fan = $('#fan');
    var wrap = $('.fan-wrap');
    if (!fan || !wrap) return;
    fan.innerHTML = '';
    state.picks = [];
    state.deck = shuffle(window.DECK).slice(0, 78);

    var n = fanCount();
    var cardW = Math.round(RCFG.cardCW || 76);
    var W = wrap.clientWidth || 340;
    var cardH = Math.round(cardW * 1.67);

    /* 회전 중심을 카드 아래 멀리 두면 부채꼴이 자연스럽게 펼쳐집니다.
       (translateX 와 회전을 같이 쓰면 간격이 두 배로 벌어져 화면을 넘칩니다) */
    var thetaMax = n > 11 ? 13 : 15;               // 가장 바깥 카드의 기울기(도)
    var sinMax = Math.sin(thetaMax * Math.PI / 180);
    var radius = Math.max(240, (W - cardW) / (2 * sinMax));
    var dTheta = (2 * thetaMax) / (n - 1);

    fan.style.setProperty('--cw', cardW + 'px');
    fan.style.height = Math.round(cardH + 84) + 'px';

    for (var i = 0; i < n; i++) {
      var card = state.deck[i];
      var el = cardEl(card, { rev: false, name: vName(card) });
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', '카드 ' + (i + 1) + '번 뽑기');
      var ang = (i - (n - 1) / 2) * dTheta;
      el.dataset.ang = ang.toFixed(2);
      el.style.transformOrigin = '50% ' + Math.round(cardH / 2 + radius) + 'px';
      el.style.zIndex = String(i + 1);
      el.style.transform = 'rotate(' + ang.toFixed(2) + 'deg)';
      (function (el, card) {
        function pick() { onPick(el, card); }
        el.addEventListener('click', pick);
        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
        });
      })(el, card);
      fan.appendChild(el);
    }
  }

  function onPick(el, card) {
    if (el.classList.contains('is-picked')) return;
    if (state.picks.length >= state.topic.count) return;

    var rev = Math.random() < 0.5;
    el.classList.add('is-picked', 'is-flipped');
    if (rev) el.classList.add('is-reversed');
    el.style.transform = 'translateY(-26px) rotate(' + parseFloat(el.dataset.ang) + 'deg)';
    el.style.zIndex = String(100 + state.picks.length);
    el.setAttribute('aria-label', vName(card) + ' 선택됨');

    state.picks.push({ card: card, rev: rev, el: el });
    updatePickUI();
  }

  function updatePickUI() {
    var need = state.topic.count, got = state.picks.length;
    var btn = $('#revealBtn'), label = $('#revealLabel'), status = $('#pickStatus');
    if (!btn) return;
    if (got >= need) {
      btn.disabled = false;
      btn.classList.remove('is-disabled');
      label.textContent = '리딩 보기';
      status.textContent = '카드를 모두 골랐습니다. 마음을 가라앉히고 결과를 확인하세요.';
    } else {
      btn.disabled = true;
      btn.classList.add('is-disabled');
      label.textContent = got === 0 ? '카드를 골라 주세요' : (need - got) + '장 더 골라 주세요';
      status.textContent = got === 0 ? '' : got + ' / ' + need + '장 선택';
    }
  }

  /* ── 3. 리딩 렌더링 ────────────────────────────────────────────────── */
  function buildReading() {
    var t = state.topic;
    $('#readingTopic').textContent = t.title + (t.count === 3 ? ' · 3장 스프레드' : ' · 1장 스프레드');
    $('#readingDate').textContent = todayLabel();

    var rq = $('#readingQuestion');
    if (state.question) { rq.textContent = '“' + state.question + '”'; rq.hidden = false; }
    else { rq.hidden = true; }

    /* 카드 3(또는 1)장 */
    var box = $('#readingCards');
    box.innerHTML = '';
    state.picks.forEach(function (p, i) {
      var cell = document.createElement('div');
      cell.className = 'reading-card-cell';
      var el = cardEl(p.card, { rev: p.rev, name: vName(p.card) });
      el.style.setProperty('--cw', window.innerWidth < 560 ? '104px' : '122px');
      el.style.animationDelay = (i * 0.12) + 's';
      cell.appendChild(el);

      var cap = document.createElement('div');
      cap.className = 'cell-name';
      cap.innerHTML = '<b>' + esc(vName(p.card)) + '</b><br>' + (p.rev ? '역방향' : '정방향');
      cell.appendChild(cap);

      var pos = document.createElement('div');
      pos.className = 'card-pos';
      pos.textContent = t.positions[i];
      el.appendChild(pos);

      box.appendChild(cell);

      setTimeout(function () { el.classList.add('is-flipped'); },
                 260 + i * (RCFG.revealDelay || 520));
    });

    /* 종합 리딩 */
    $('#summaryBody').innerHTML = summaryHTML();

    /* 카드별 해설 */
    var det = $('#cardDetails');
    det.innerHTML = '';
    state.picks.forEach(function (p, i) {
      det.insertAdjacentHTML('beforeend', detailHTML(p, t.positions[i], i));
    });

    /* 행운 포인트 */
    renderLucky();

    showScreen('screenReading');
    mountMonetization();
  }

  function oriWord(rev) { return rev ? '역방향' : '정방향'; }
  function kwText(card, rev, n) {
    var list = rev ? card.rv : card.up;
    return list.slice(0, n || 2).join(' · ');
  }
  function topicSentence(card, key, rev) {
    var map = { c: card.c, w: card.w, l: card.l };
    var arr = map[key] || card.c;
    return arr[rev ? 1 : 0];
  }

  /* 직위별 도입 · 마무리 문장 */
  var POS_LEAD = {
    '오늘의 메시지': '오늘 하루의 중심에는',
    '오전': '오전의 기운은',
    '오후': '오후의 흐름은',
    '저녁': '저녁 무렵에는',
    '현재': '지금의 흐름은',
    '조언': '지금 필요한 태도는',
    '결과': '앞으로 다가올 결과는'
  };
  var POS_CODA = {
    '오늘의 메시지': '이 한 장이 오늘 하루의 기준점이 됩니다.',
    '오전': '오전에 이 기운을 의식하면 하루가 훨씬 부드러워집니다.',
    '오후': '오후의 이 흐름을 미리 알고 있으면 대응이 빨라집니다.',
    '저녁': '저녁에 이 기운이 마무리를 만들어 줍니다.',
    '현재': '여기서 출발점을 정확히 아는 것이 절반입니다.',
    '조언': '이 태도를 오늘 한 가지 행동으로 옮겨 보세요.',
    '결과': '결과는 이미 정해진 것이 아니라 지금의 선택으로 만들어집니다.'
  };
  var POS_CODA_REV = {
    '오늘의 메시지': '다만 역방향이니, 이 기운이 안쪽으로 향하고 있다는 점을 기억하세요.',
    '오전': '역방향이라 오전에는 서두르지 않는 편이 좋습니다.',
    '오후': '역방향이니 오후에는 한 번 더 확인하고 움직이세요.',
    '저녁': '역방향이므로 저녁에는 스스로를 몰아세우지 마세요.',
    '현재': '역방향이라 지금은 흐름이 안쪽으로 접혀 있습니다. 점검이 먼저입니다.',
    '조언': '역방향이므로 이 카드의 조언은 안으로 향합니다. 스스로에게 먼저 물어보세요.',
    '결과': '역방향이니 결과를 서두르지 말고 한 번 더 점검하세요.'
  };

  function detailHTML(p, position, idx) {
    var card = p.card, rev = p.rev;
    var lead = (isMuse() ? MUSE_POS_LEAD[position] : POS_LEAD[position]) || '이 자리에는';
    var coda = (isMuse() ? (rev ? MUSE_POS_CODA_R : MUSE_POS_CODA) : (rev ? POS_CODA_REV : POS_CODA))[position] || '';
    var body = '<span class="q">' + esc(lead) + '</span> 「' + esc(vName(card)) + '」 ' +
               oriWord(rev) + '입니다. ' + esc(topicSentence(card, state.topic.key, rev)) + ' ' + esc(coda);
    var line = vLine(card, rev);
    var whisper = '';
    if (line) {
      whisper = '<div class="muse-whisper">' +
        '<p class="muse-line"><span aria-hidden="true">✦</span> 뮤즈의 한마디 — “' + esc(line.text) + '”</p>' +
        '<p class="muse-q">' + esc(line.question) + '</p>' +
      '</div>';
    }
    return '<div class="detail' + (line ? ' is-muse' : '') + '">' +
      '<div class="detail-head">' +
        '<span class="detail-pos">' + esc(position) + '</span>' +
        '<h4 class="detail-name">' + esc(vName(card)) +
          '<small>' + esc(vEn(card)) + '</small></h4>' +
        '<span class="ori' + (rev ? ' is-rev' : '') + '">' + oriWord(rev) + '</span>' +
      '</div>' +
      '<div class="chips">' +
        (rev ? card.rv : card.up).map(function (k) {
          return '<span class="chip">' + esc(k) + '</span>';
        }).join('') +
      '</div>' +
      whisper +
      '<p>' + body + '</p>' +
    '</div>';
  }

  /* 뮤즈 덱 전용 도입·마무리 문장 (더 시적이고 영감을 주는 어조) */
  var MUSE_POS_LEAD = {
    '오늘의 메시지': '오늘 당신의 뮤즈는',
    '오전': '오전의 별빛은',
    '오후': '오후의 바람결은',
    '저녁': '저녁의 달빛은',
    '현재': '지금 당신 곁에 머무는 뮤즈는',
    '조언': '뮤즈가 건네는 조언은',
    '결과': '앞으로 피어날 이야기는'
  };
  var MUSE_POS_CODA = {
    '오늘의 메시지': '이 한 장의 울림을 오늘 하루의 표지로 삼아 보세요.',
    '오전': '오전의 이 결을 의식하면 하루의 색이 한결 부드러워집니다.',
    '오후': '오후에는 이 울림을 한 번쯤 떠올려 보세요.',
    '저녁': '저녁 무렵, 이 카드가 하루의 마지막 문장이 되어 줍니다.',
    '현재': '지금의 자리를 알아차리는 것만으로도 절반은 시작된 셈입니다.',
    '조언': '이 조언을 오늘 딱 한 가지 행동으로 옮겨 보세요.',
    '결과': '결과는 정해진 것이 아니라 지금의 선택으로 그려집니다.'
  };
  var MUSE_POS_CODA_R = {
    '오늘의 메시지': '다만 역방향이니, 이 울림이 마음 안쪽으로 향하고 있음을 기억하세요.',
    '오전': '역방향이라 오전에는 서두르지 말고 호흡을 고르며 시작하세요.',
    '오후': '역방향이니 오후에는 한 번 더 마음을 들여다본 뒤 움직이세요.',
    '저녁': '역방향이므로 저녁에는 스스로를 몰아세우지 마세요.',
    '현재': '역방향이라 지금은 흐름이 안쪽으로 접혀 있습니다. 조용히 점검하는 시간이 먼저입니다.',
    '조언': '역방향이므로 이 조언은 바깥이 아니라 당신 자신에게 향합니다.',
    '결과': '역방향이니 결과를 재촉하지 말고 한 번 더 매만지세요.'
  };

  function summaryHTML() {
    var picks = state.picks;
    var len = picks.length;
    var revCount = picks.filter(function (p) { return p.rev; }).length;
    var majorCount = picks.filter(function (p) { return p.card.arcana === 'major'; }).length;
    var suitCount = { wands: 0, cups: 0, swords: 0, pentacles: 0 };
    picks.forEach(function (p) { if (p.card.suit) suitCount[p.card.suit]++; });
    var dominant = null, best = 0;
    Object.keys(suitCount).forEach(function (s) {
      if (suitCount[s] > best) { best = suitCount[s]; dominant = s; }
    });
    /* 3장 리딩에서는 같은 원소가 2장 이상일 때만 '중심'으로 봅니다. */
    if (best < (len >= 3 ? 2 : 1)) dominant = null;

    var html = '';
    html += '<div class="stat-row">' +
      '<span class="stat-chip">정방향 <b>' + (len - revCount) + '</b></span>' +
      '<span class="stat-chip">역방향 <b>' + revCount + '</b></span>' +
      '<span class="stat-chip">메이저 <b>' + majorCount + '</b></span>' +
      (dominant ? '<span class="stat-chip">' + vSuit(dominant) + ' <b>' + best + '</b></span>' : '') +
    '</div>';

    /* 1) 구조 진단 */
    var p1 = '';
    var ML = isMuse();
    if (majorCount >= Math.ceil(len / 2)) {
      p1 += ML
        ? '이번 리딩에는 큰 이야기의 문을 여는 메이저 카드가 ' + majorCount + '장 나왔습니다. ' +
          '당신이 밀고 나가기보다, 이미 시작된 계절의 흐름에 몸을 맡길 때 이야기가 깊어집니다. '
        : '이번 리딩에는 큰 흐름을 상징하는 메이저 카드가 ' + majorCount + '장 나왔습니다. ' +
          '내 힘으로 조종하기보다 이미 시작된 흐름을 어떻게 받아들이느냐가 관건입니다. ';
    } else if (dominant) {
      p1 += (ML ? ELEMENT_MSG_MUSE : ELEMENT_MSG)[dominant];
    } else if (len >= 3) {
      p1 += ML
        ? '세 장이 서로 다른 결로 흩어져 있습니다. 한 가지 색으로 묶지 말고, 저마다 다른 목소리를 그대로 들어 주세요.'
        : '세 장이 서로 다른 원소로 흩어져 있습니다. 한쪽으로 치우치지 않고 상황을 나누어 보는 것이 이번 리딩의 핵심입니다.';
    }
    if (len === 1) {
      p1 += ML
        ? ' 한 장 리딩은 오늘 하루의 색을 알려 줍니다. 이 카드의 키워드(' + kwText(picks[0].card, picks[0].rev, 3) +
          ')를 하루의 작은 표지로 삼아 보세요.'
        : ' 한 장 리딩은 오늘 하루의 결을 알려 줍니다. 이 카드의 키워드(' +
          kwText(picks[0].card, picks[0].rev, 3) + ')를 하루의 표지로 삼아 보세요.';
    }
    html += '<p>' + esc(p1) + '</p>';

    /* 2) 정/역 비율 */
    var p2;
    if (revCount === 0) {
      p2 = ML
        ? '카드가 모두 정방향으로 놓였습니다. 영감의 문이 활짝 열려 있으니, 마음속에만 두었던 이야기를 오늘 한 줄이라도 꺼내 적어 보세요. ' +
          '작은 시작 하나가 계절을 바꿉니다.'
        : '카드가 모두 정방향으로 놓였습니다. 흐름이 바깥으로 열려 있으니, 생각만 하던 일을 실제로 꺼내 놓기 좋은 때입니다. ' +
          '미루던 연락, 결정하지 못한 일 하나를 오늘 처리해 보세요.';
    } else if (revCount === len) {
      p2 = ML
        ? '카드가 모두 역방향으로 놓였습니다. 겉으로 드러난 빛보다 안쪽에서 아직 정리되지 않은 마음이 이야기를 붙잡고 있습니다. ' +
          '오늘은 새로 그리기보다 이미 그린 것을 천천히 매만지는 날로 써 보세요.'
        : '카드가 모두 역방향으로 놓였습니다. 겉으로 드러난 상황보다 안쪽에서 정리되지 않은 무언가가 흐름을 붙잡고 있습니다. ' +
          '오늘은 새로 시작하기보다 지난 일을 매듭짓는 날로 쓰는 편이 좋습니다.';
    } else {
      p2 = ML
        ? '정방향 ' + (len - revCount) + '장, 역방향 ' + revCount + '장이 함께 놓였습니다. 열린 문과 닫힌 창이 같이 있는 셈입니다. ' +
          '빛나는 쪽(' +
          picks.filter(function (p) { return !p.rev; }).map(function (p) { return vName(p.card); }).join(', ') +
          ')은 한 걸음 더 나아가고, 안쪽을 들여다볼 곳(' +
          picks.filter(function (p) { return p.rev; }).map(function (p) { return vName(p.card); }).join(', ') +
          ')은 조용히 숨을 고르세요.'
        : '정방향 ' + (len - revCount) + '장, 역방향 ' + revCount + '장이 섞였습니다. ' +
          '기회와 점검이 함께 있는 상태입니다. 나아가야 할 곳(' +
          (picks.filter(function (p) { return !p.rev; }).map(function (p) { return p.card.name; }).join(', ')) +
          ')은 밀고, 다시 봐야 할 곳(' +
          (picks.filter(function (p) { return p.rev; }).map(function (p) { return p.card.name; }).join(', ')) +
          ')은 속도를 늦추세요.';
    }
    html += '<p>' + esc(p2) + '</p>';

    /* 3) 3장일 때 연결 서사 */
    if (len >= 3) {
      var a = picks[0], b = picks[1], c = picks[2];
      var p3 = '지금은 「' + vName(a.card) + '」(' + kwText(a.card, a.rev) + ')의 자리이고, ' +
               '그 위에 「' + vName(b.card) + '」(' + kwText(b.card, b.rev) + ')가 조언으로 놓였습니다. ' +
               '결과 자리에는 「' + vName(c.card) + '」(' + kwText(c.card, c.rev) + ')가 기다리고 있습니다. ' +
               (c.rev
                 ? '결과 카드가 역방향이므로, 지금의 방식을 그대로 밀기보다 조언 카드의 방향으로 한 번 틀어 보는 것이 좋습니다.'
                 : '결과 카드가 정방향이므로, 조언 카드가 말하는 방식을 실제로 옮기면 흐름이 열립니다.');
      html += '<p>' + esc(p3) + '</p>';
    }

    /* 4) 질문에 대한 답 */
    if (state.question) {
      var last = picks[picks.length - 1];
      var ans = cardAnswer(last.card, last.rev, state.topic.key);
      html += '<p>' + esc('질문 「' + state.question + '」에 대한 카드의 답: ' + ans) + '</p>';
    }

    /* 5) 뮤즈 덱: 카드별 한마디 모아 보기 */
    if (ML) {
      var wh = picks.map(function (p) {
        var ln = vLine(p.card, p.rev);
        return ln ? '<li>「' + esc(vName(p.card)) + '」 <span>' + esc(ln.text) + '</span></li>' : '';
      }).join('');
      if (wh) html += '<div class="muse-whisper is-summary"><b>✦ 뮤즈의 한마디</b><ul>' + wh + '</ul></div>';
    }

    /* 6) 한 줄 정리 */
    var line = keyline(picks, revCount, dominant);
    html += '<span class="keyline">' + esc(line) + '</span>';

    state.keyline = line;
    return html;
  }

  function cardAnswer(card, rev, key) {
    var tone = rev
      ? '아직 때가 아닙니다. 지금은 답을 서두르기보다 조건을 정리할 시기입니다.'
      : '지금 움직이면 답이 따라옵니다.';
    return '「' + vName(card) + '」 — ' + topicSentence(card, key, rev) + ' ' + tone;
  }

  var MUSE_KEYLINE = {
    one_up: '오늘은 마음의 목소리를 그대로 따라가 보세요. 첫 획이 이미 별을 부릅니다.',
    one_rev: '오늘은 조금 느리게, 안쪽의 달빛을 먼저 들여다보는 편이 좋습니다.',
    work_all_up: '지금 잡은 영감은 미루지 마세요. 오늘 첫 연락과 첫 계획을 적어 두면 이야기가 시작됩니다.',
    work_all_rev: '새 계약과 새 지출은 잠시 쉬어요. 정리하는 손길이 지금의 그릇을 지켜 줍니다.',
    love_all_up: '마음을 아끼지 마세요. 오늘 먼저 건넨 한마디가 두 사람의 별자리를 바꿉니다.',
    love_all_rev: '오늘은 결론을 내리지 마세요. 확인되지 않은 마음 위에 그린 미래는 오래가지 않습니다.',
    daily_all_up: '오늘은 마음먹은 대로 그려 보세요. 망설이는 시간만큼 붓이 마릅니다.',
    daily_all_rev: '오늘은 새로 칠하기보다 이미 그린 것을 매만지세요. 비워진 자리에 다음 빛이 들어옵니다.',
    last_rev: '방향은 맞습니다. 다만 결과를 재촉하지 말고 마지막 한 붓을 남겨 두세요.',
    last_up: '지금의 선택은 이미 별의 문장에 들어 있습니다. 조언을 오늘 한 번 실천해 보세요.'
  };
  function keyline(picks, revCount, dominant) {
    var len = picks.length;
    var topic = state.topic.key;
    var lastRev = picks[len - 1].rev;
    if (isMuse()) {
      var K = MUSE_KEYLINE;
      if (len === 1) return picks[0].rev ? K.one_rev : K.one_up;
      if (revCount === 0) return K[topic === 'w' ? 'work_all_up' : topic === 'l' ? 'love_all_up' : 'daily_all_up'];
      if (revCount === len) return K[topic === 'w' ? 'work_all_rev' : topic === 'l' ? 'love_all_rev' : 'daily_all_rev'];
      return lastRev ? K.last_rev : K.last_up;
    }

    if (len === 1) {
      return picks[0].rev
        ? '오늘은 밀어붙이기보다 한 번 더 살피는 쪽이 이깁니다.'
        : '오늘은 마음먹은 것을 그대로 해 보세요. 망설임이 더 큰 비용입니다.';
    }
    if (revCount === 0) {
      if (topic === 'w') return '지금 잡은 기회는 미루지 마세요. 오늘 안에 첫 연락과 첫 지출 계획을 끝내면 흐름이 붙습니다.';
      if (topic === 'l') return '마음을 아끼지 마세요. 오늘 먼저 표현한 한마디가 관계의 방향을 바꿉니다.';
      return '오늘은 결정한 대로 움직이세요. 미루면 같은 고민을 반복하게 됩니다.';
    }
    if (revCount === len) {
      if (topic === 'w') return '새 지출과 새 계약은 잠시 멈추세요. 정리와 점검이 지금의 수익을 지킵니다.';
      if (topic === 'l') return '오늘은 결론을 내리지 마세요. 확인되지 않은 마음 위에서 내린 결정은 오래가지 않습니다.';
      return '오늘은 새로 시작하기보다 정리하는 데 쓰세요. 비우면 다음이 들어옵니다.';
    }
    if (lastRev) {
      return '방향은 맞습니다. 다만 결과를 서두르지 말고 마지막 점검 한 번을 남겨 두세요.';
    }
    return '지금의 선택은 유효합니다. 조언 카드가 말한 방식을 오늘 한 번 실천해 보세요.';
  }

  /* ── 행운 포인트 ───────────────────────────────────────────────────── */
  function renderLucky() {
    var picks = state.picks;
    var sum = 0;
    picks.forEach(function (p) { sum += (p.card.num || 1); });
    var suitPicks = picks.filter(function (p) { return p.card.suit; });
    var color = suitPicks.length ? COLOR_BY_SUIT[suitPicks[0].card.suit] : '보라색 · 금색';
    var num = (sum % 9) + 1;
    var hour = HOURS[(sum + picks.length) % HOURS.length];
    var word = kwText(picks[0].card, picks[0].rev, 1);

    $('#luckyList').innerHTML =
      '<li><b>행운의 색</b><span>' + esc(color) + '</span></li>' +
      '<li><b>행운의 숫자</b><span>' + num + '</span></li>' +
      '<li><b>좋은 시간</b><span>' + esc(hour) + '</span></li>' +
      '<li><b>오늘의 단어</b><span>' + esc(word) + '</span></li>';
  }

  /* ── 공유 ───────────────────────────────────────────────────────────── */
  var SHARE_COPY_TOAST = '복사됐어요! 카톡이나 SNS에 붙여넣어 보세요';
  function shareUrl() {
    var u = (CFG.site && CFG.site.shareUrl) || '';
    return u || location.href.split('#')[0];
  }
  function shareDeckLabel() { return isMuse() ? '뮤즈 덱' : '달빛 덱'; }
  function shareTitle() { return isMuse() ? '뮤즈 타로 리딩' : '달빛 타로 리딩'; }
  function shareText() {
    var t = state.topic || { title: '타로 리딩', positions: [] }, lines = [];
    lines.push((isMuse() ? '✨ 뮤즈 타로' : '🔮 달빛 타로') + ' · ' + shareDeckLabel() + ' · ' + t.title);
    if (state.question) lines.push('Q. ' + state.question);
    state.picks.forEach(function (p, i) {
      lines.push('· ' + (t.positions[i] || '카드') + ': ' + vName(p.card) + ' (' + oriWord(p.rev) + ')');
    });
    if (state.keyline) lines.push('✧ 한 줄 요약: ' + state.keyline);
    lines.push(shareUrl());
    return lines.join('\n');
  }
  function doShare() {
    var text = shareText();
    if (navigator.share) {
      try {
        var p = navigator.share({ title: shareTitle(), text: text });
        if (p && typeof p.catch === 'function') {
          p.catch(function (err) {
            if (err && err.name === 'AbortError') return;  /* 사용자가 공유 시트를 닫은 경우 */
            copyText(text);
          });
        }
      } catch (e) {
        if (!(e && e.name === 'AbortError')) copyText(text);
      }
    } else {
      copyText(text);
    }
  }
  function copyText(text) {
    function done() { toast(SHARE_COPY_TOAST); }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        var p = navigator.clipboard.writeText(text);
        if (p && typeof p.then === 'function') p.then(done).catch(function () { fallbackCopy(text, done); });
        else done();
      } catch (e) { fallbackCopy(text, done); }
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      if (typeof ta.focus === 'function') ta.focus();
      if (typeof ta.select === 'function') ta.select();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (ok === false) {
      openModal('복사할 내용',
        '<p class="copy-hint">브라우저가 자동 복사를 막았어요. 아래 문구를 길게 눌러 복사해 주세요.</p>' +
        '<pre class="copy-fallback">' + esc(text) + '</pre>');
      toast('복사할 문구를 열었어요. 길게 눌러 복사해 주세요.');
      return;
    }
    done();
  }

  /* ── 토스트 ─────────────────────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2600);
  }

  /* ── 모달 ───────────────────────────────────────────────────────────── */
  function openModal(title, bodyHTML) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHTML;
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('#modal').hidden = true;
    document.body.style.overflow = '';
  }

  /* ── 수익화 영역 ────────────────────────────────────────────────────── */
  var adsLoaded = { adsense: false, adfit: false };

  function mountMonetization() {
    mountAds();
    mountCoupang();
    mountAffiliate();
    mountCTA();
  }

  function loadScriptOnce(key, src, cb) {
    if (adsLoaded[key]) { if (cb) cb(); return; }
    adsLoaded[key] = true;
    if (document.querySelector('script[src="' + src + '"]')) { if (cb) cb(); return; }
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    s.onload = function () { if (cb) cb(); };
    document.head.appendChild(s);
  }

  function mountAds() {
    var A = CFG.ads || {};
    var provider = A.provider || 'none';
    var slots = document.querySelectorAll('.ad-slot');

    if (provider === 'adsense' && A.client) {
      loadScriptOnce('adsense',
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(A.client),
        function () {});
    }
    if (provider === 'adfit') {
      loadScriptOnce('adfit', 'https://t1.daumcdn.net/kas/static/ba.min.js', function () {});
    }

    Array.prototype.forEach.call(slots, function (slot) {
      if (slot.dataset.mounted === '1') return;
      slot.dataset.mounted = '1';
      var name = slot.getAttribute('data-slot');
      var unit = (A.units && A.units[name]) || '';
      slot.innerHTML = '';

      if (provider === 'none' || !unit) {
        if (A.showPlaceholders !== false) {
          slot.innerHTML = '<div class="ad-box">' +
            '<span class="ad-label">AD · 광고 영역</span>' +
            '<span class="ad-note">config.js 에서 광고 ID를 넣으면 여기에 표시됩니다</span>' +
          '</div>';
        } else {
          slot.hidden = true;
        }
        return;
      }

      if (provider === 'adsense') {
        var ins = document.createElement('ins');
        ins.className = 'adsbygoogle';
        ins.style.display = 'block';
        ins.setAttribute('data-ad-client', A.client);
        ins.setAttribute('data-ad-slot', unit);
        ins.setAttribute('data-ad-format', 'auto');
        ins.setAttribute('data-full-width-responsive', 'true');
        slot.appendChild(ins);
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      } else if (provider === 'adfit') {
        var k = document.createElement('ins');
        k.className = 'kakao_ad_area';
        k.style.display = 'none';
        k.setAttribute('data-ad-unit', unit);
        k.setAttribute('data-ad-width', '320');
        k.setAttribute('data-ad-height', '100');
        slot.appendChild(k);
      }
    });
  }

  /* ── 쿠팡 파트너스 다이나믹 배너 ─────────────────────────────────────── */
  function mountCoupang() {
    var C = CFG.coupangPartners || {};
    if (!C.enabled || !C.id || !C.trackingCode) return;

    var names = Array.isArray(C.slots) ? C.slots : (C.slots ? [C.slots] : []);
    var slots = [];
    names.forEach(function (name) {
      var slot = document.querySelector('.ad-slot[data-slot="' + name + '"]');
      if (slot && slots.indexOf(slot) < 0) slots.push(slot);
    });
    if (!slots.length) return;

    function mount() {
      if (!window.PartnersCoupang || !window.PartnersCoupang.G) return;
      slots.forEach(function (slot) {
        if (slot.dataset.coupangMounted === '1') return;
        slot.dataset.coupangMounted = '1';

        slot.innerHTML = '';
        slot.hidden = false;
        slot.classList.add('is-coupang');

        var frame = document.createElement('div');
        frame.className = 'cp-banner';
        slot.appendChild(frame);

        if (C.disclosure) {
          var note = document.createElement('p');
          note.className = 'cp-disclosure';
          note.textContent = C.disclosure;
          slot.appendChild(note);
        }

        try {
          new window.PartnersCoupang.G({
            id: C.id,
            template: C.template || 'carousel',
            trackingCode: C.trackingCode,
            width: String(C.width || '680'),
            height: String(C.height || '140'),
            tsource: C.tsource || '',
            container: frame
          });
        } catch (e) {
          slot.hidden = true;
          slot.classList.remove('is-coupang');
          slot.innerHTML = '';
          delete slot.dataset.coupangMounted;
          if (window.console && console.warn) console.warn('쿠팡 파트너스 배너를 표시하지 못했습니다.', e);
        }
      });
    }

    if (window.PartnersCoupang && window.PartnersCoupang.G) { mount(); return; }
    loadScriptOnce('coupang', C.scriptUrl || 'https://ads-partners.coupang.com/g.js', mount);
  }

  function mountAffiliate() {
    var F = CFG.affiliate || {};
    var slots = document.querySelectorAll('[data-affiliate]');
    Array.prototype.forEach.call(slots, function (slot) {
      if (!F.enabled || !F.url || !F.title) { slot.innerHTML = ''; slot.hidden = true; return; }
      slot.hidden = false;
      slot.innerHTML =
        '<a class="affiliate" href="' + esc(F.url) + '" target="_blank" rel="noopener nofollow sponsored">' +
          '<span class="affiliate-thumb" aria-hidden="true">' + esc(F.emoji || '✧') + '</span>' +
          '<span class="affiliate-body">' +
            '<span class="affiliate-badge">' + esc(F.badgeText || '추천') + '</span>' +
            '<span class="affiliate-title">' + esc(F.title) + '</span>' +
            '<span class="affiliate-desc">' + esc(F.description || '') + '</span>' +
          '</span>' +
          '<span class="affiliate-arrow" aria-hidden="true">›</span>' +
        '</a>';
    });
  }

  function mountCTA() {
    var D = CFG.deepReading || {};
    var card = $('#ctaCard');
    if (!card) return;
    if (!D.enabled) { card.hidden = true; return; }
    card.hidden = false;
    $('#ctaTitle').textContent = D.title || '더 깊은 리딩이 필요하신가요?';
    $('#ctaDesc').textContent = D.description || '';
    $('#ctaBtn').textContent = D.buttonText || '자세히 보기';
  }

  function openCTA() {
    var D = CFG.deepReading || {};
    var body = '<p>' + esc(D.modalIntro || '').replace(/\n/g, '<br>') + '</p>';
    if (D.links && D.links.length) {
      body += D.links.map(function (l) {
        if (!l.url) return '';
        return '<a class="buy-link" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
          esc(l.label) + (l.note ? '<small>' + esc(l.note) + '</small>' : '') + '</a>';
      }).join('');
      body += '<p class="small">결제·상담 진행은 위 채널에서 이루어집니다.</p>';
    } else {
      body += '<p>' + esc(D.emptyMessage || '지금은 상담 채널을 준비 중입니다.') + '</p>';
    }
    openModal(D.title || '심층 리딩 안내', body);
  }

  /* ── 사용 안내 ──────────────────────────────────────────────────────── */
  function openGuide() {
    var G = CFG.guide || {};
    openModal(G.title || '사용 안내', G.body || '<p>준비 중입니다.</p>');
  }

  /* ── 4. 시작 ────────────────────────────────────────────────────────── */
  function bind() {
    var cf = $('#customForm');
    if (cf) {
      cf.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = ($('#customQuestion').value || '').trim();
        if (q.length < 2) {
          toast('질문을 조금 더 구체적으로 적어 주세요.');
          $('#customQuestion').focus();
          return;
        }
        beginReading('custom', q);
      });
    }
    var rb = $('#revealBtn');
    if (rb) rb.addEventListener('click', buildReading);
    var rs = $('#reshuffleBtn');
    if (rs) rs.addEventListener('click', function () {
      buildFan();
      updatePickUI();
      toast('카드를 다시 섞었습니다.');
    });
    var sb = $('#shareBtn');
    if (sb) sb.addEventListener('click', doShare);
    var cb = $('#copyBtn');
    if (cb) cb.addEventListener('click', function () { copyText(shareText()); });
    var rt = $('#restartBtn');
    if (rt) rt.addEventListener('click', function () {
      state.picks = [];
      showScreen('screenIntro');
    });
    ['#guideBtn', '#guideBtn2'].forEach(function (sel) {
      var b = $(sel);
      if (b) b.addEventListener('click', openGuide);
    });
    var modal = $('#modal');
    if (modal) {
      $('#modalClose').addEventListener('click', closeModal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }
    var ctaBtn = $('#ctaBtn');
    if (ctaBtn) ctaBtn.addEventListener('click', openCTA);

    var y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function bindDeckSwitch() {
    var sw = $('#deckSwitch');
    if (!sw) return;
    sw.addEventListener('click', function (e) {
      var btn = e.target.closest('.deck-opt');
      if (!btn) return;
      var d = btn.getAttribute('data-deck');
      if (d === state.deckId) return;
      applyDeck(d, true);
      toast(d === 'muse' ? '✨ 뮤즈 덱으로 바꿨습니다. 별빛이 깃든 카드를 골라 보세요.'
                          : '🌙 달빛 덱으로 바꿨습니다.');
    });
  }

  function init() {
    if (!window.DECK) { console.error('cards.js 를 불러오지 못했습니다.'); return; }
    applyDeck(loadDeckPref(), false);
    bindDeckSwitch();
    buildTopics();
    bind();
    mountAds();
    mountCoupang();
    mountAffiliate();
    document.title = DECK_COPY[state.deckId].docTitle;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
