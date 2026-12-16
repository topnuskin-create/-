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
  var state = { topicId: null, topic: null, question: '', picks: [] };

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
          '<span class="card-plate" aria-hidden="true">' + esc(card.name) + '</span>' +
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
      var el = cardEl(card, { rev: false });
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
    el.setAttribute('aria-label', card.name + ' 선택됨');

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
      var el = cardEl(p.card, { rev: p.rev });
      el.style.setProperty('--cw', window.innerWidth < 560 ? '104px' : '122px');
      el.style.animationDelay = (i * 0.12) + 's';
      cell.appendChild(el);

      var cap = document.createElement('div');
      cap.className = 'cell-name';
      cap.innerHTML = '<b>' + esc(p.card.name) + '</b><br>' + (p.rev ? '역방향' : '정방향');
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
    var lead = POS_LEAD[position] || '이 자리에는';
    var coda = rev ? (POS_CODA_REV[position] || '') : (POS_CODA[position] || '');
    var body = '<span class="q">' + esc(lead) + '</span> 「' + esc(card.name) + '」 ' +
               oriWord(rev) + '입니다. ' + esc(topicSentence(card, state.topic.key, rev)) + ' ' + esc(coda);
    return '<div class="detail">' +
      '<div class="detail-head">' +
        '<span class="detail-pos">' + esc(position) + '</span>' +
        '<h4 class="detail-name">' + esc(card.name) +
          '<small>' + esc(card.en) + '</small></h4>' +
        '<span class="ori' + (rev ? ' is-rev' : '') + '">' + oriWord(rev) + '</span>' +
      '</div>' +
      '<div class="chips">' +
        (rev ? card.rv : card.up).map(function (k) {
          return '<span class="chip">' + esc(k) + '</span>';
        }).join('') +
      '</div>' +
      '<p>' + body + '</p>' +
    '</div>';
  }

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
      (dominant ? '<span class="stat-chip">' + window.SUIT_LABEL[dominant] + ' <b>' + best + '</b></span>' : '') +
    '</div>';

    /* 1) 구조 진단 */
    var p1 = '';
    if (majorCount >= Math.ceil(len / 2)) {
      p1 += '이번 리딩에는 큰 흐름을 상징하는 메이저 카드가 ' + majorCount + '장 나왔습니다. ' +
            '내 힘으로 조종하기보다 이미 시작된 흐름을 어떻게 받아들이느냐가 관건입니다. ';
    } else if (dominant) {
      p1 += ELEMENT_MSG[dominant];
    } else if (len >= 3) {
      p1 += '세 장이 서로 다른 원소로 흩어져 있습니다. 한쪽으로 치우치지 않고 상황을 나누어 보는 것이 이번 리딩의 핵심입니다.';
    }
    if (len === 1) {
      p1 += ' 한 장 리딩은 오늘 하루의 결을 알려 줍니다. 이 카드의 키워드(' +
            kwText(picks[0].card, picks[0].rev, 3) + ')를 하루의 표지로 삼아 보세요.';
    }
    html += '<p>' + esc(p1) + '</p>';

    /* 2) 정/역 비율 */
    var p2;
    if (revCount === 0) {
      p2 = '카드가 모두 정방향으로 놓였습니다. 흐름이 바깥으로 열려 있으니, 생각만 하던 일을 실제로 꺼내 놓기 좋은 때입니다. ' +
           '미루던 연락, 결정하지 못한 일 하나를 오늘 처리해 보세요.';
    } else if (revCount === len) {
      p2 = '카드가 모두 역방향으로 놓였습니다. 겉으로 드러난 상황보다 안쪽에서 정리되지 않은 무언가가 흐름을 붙잡고 있습니다. ' +
           '오늘은 새로 시작하기보다 지난 일을 매듭짓는 날로 쓰는 편이 좋습니다.';
    } else {
      p2 = '정방향 ' + (len - revCount) + '장, 역방향 ' + revCount + '장이 섞였습니다. ' +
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
      var p3 = '지금은 「' + a.card.name + '」(' + kwText(a.card, a.rev) + ')의 자리이고, ' +
               '그 위에 「' + b.card.name + '」(' + kwText(b.card, b.rev) + ')가 조언으로 놓였습니다. ' +
               '결과 자리에는 「' + c.card.name + '」(' + kwText(c.card, c.rev) + ')가 기다리고 있습니다. ' +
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

    /* 5) 한 줄 정리 */
    var line = keyline(picks, revCount, dominant);
    html += '<span class="keyline">' + esc(line) + '</span>';

    state.keyline = line;
    return html;
  }

  function cardAnswer(card, rev, key) {
    var tone = rev
      ? '아직 때가 아닙니다. 지금은 답을 서두르기보다 조건을 정리할 시기입니다.'
      : '지금 움직이면 답이 따라옵니다.';
    return '「' + card.name + '」 — ' + topicSentence(card, key, rev) + ' ' + tone;
  }

  function keyline(picks, revCount, dominant) {
    var len = picks.length;
    var topic = state.topic.key;
    var lastRev = picks[len - 1].rev;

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
  function shareUrl() {
    var u = (CFG.site && CFG.site.shareUrl) || '';
    return u || location.href.split('#')[0];
  }
  function shareText() {
    var t = state.topic, lines = [];
    lines.push('🔮 달빛 타로 · ' + t.title);
    if (state.question) lines.push('Q. ' + state.question);
    state.picks.forEach(function (p, i) {
      lines.push('· ' + t.positions[i] + ': ' + p.card.name + ' (' + oriWord(p.rev) + ')');
    });
    if (state.keyline) lines.push('한 줄: ' + state.keyline);
    lines.push(shareUrl());
    return lines.join('\n');
  }
  function doShare() {
    var text = shareText();
    if (navigator.share) {
      navigator.share({ title: '달빛 타로 리딩', text: text }).catch(function () { copyText(text); });
    } else {
      copyText(text);
    }
  }
  function copyText(text) {
    function done() { toast('결과를 복사했습니다. 원하는 곳에 붙여 넣으세요.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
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
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { openModal('복사할 내용', '<p>' + esc(text) + '</p>'); }
    document.body.removeChild(ta);
  }

  /* ── 토스트 ─────────────────────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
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
    mountAffiliate();
    mountCTA();
  }

  function loadScriptOnce(key, src, cb) {
    if (adsLoaded[key]) { if (cb) cb(); return; }
    adsLoaded[key] = true;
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

  function mountAffiliate() {
    var F = CFG.affiliate || {};
    var slots = document.querySelectorAll('[data-affiliate]');
    Array.prototype.forEach.call(slots, function (slot) {
      if (!F.enabled || !F.url || !F.title) { slot.innerHTML = ''; return; }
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

  function init() {
    if (!window.DECK) { console.error('cards.js 를 불러오지 못했습니다.'); return; }
    buildTopics();
    bind();
    mountAds();
    mountAffiliate();
    if (CFG.site && CFG.site.name) document.title = CFG.site.name + ' · 오늘의 카드 한 장 | MOONLIGHT TAROT';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
