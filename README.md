# 🔮 달빛 타로 (Moonlight Tarot)

78장 타로 카드로 오늘의 운세·일·재물운·연애운을 읽어 주는 정적 웹 서비스입니다.
빌드 도구 없이 HTML/CSS/JS만으로 동작하므로 **GitHub Pages에 그대로 올리면 바로 서비스**됩니다.

- 🌐 **라이브 주소**: https://topnuskin-create.github.io/-/
- 📦 **저장소**: https://github.com/topnuskin-create/-

---

## 1. 무엇이 들어 있나요

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 구조(주제 선택 → 카드 뽑기 → 결과) |
| `style.css` | 다크 네이비 × 골드 디자인, 3D 카드 플립 애니메이션 |
| `cards.js` | **78장 카드 데이터 전체** + 카드 그림 경로/SVG 생성기 |
| `app.js` | 셔플·선택·리딩 계산·공유 로직 |
| `config.js` | **광고·제휴·상담 링크 설정 (여기만 고치면 됩니다)** |
| `assets/cards/*.webp` | **78장 + 뒷면 카드 일러스트 — 🌙 달빛 덱** (3:5, 420×700 WebP) |
| `assets/cards-muse/*.webp` | **78장 + 뒷면 카드 일러스트 — ✨ 뮤즈 덱** (3:5, 420×700 WebP, ≤80KB) |

### 카드 일러스트
- 79개 파일: `assets/cards/{id}.webp` (예: `m00.webp`=바보, `w01.webp`=완드 에이스, …) + `back.webp`
- 그림 안에는 글자를 넣지 않고, 카드 이름은 UI(리딩 카드 아래 캡션·카드 하단 금박 이름표)에서 표시합니다.
- 이미지를 불러오지 못하면 `cards.js`의 `cardFaceSVG()` / `cardBackSVG()`가 자동으로 대신 그립니다(`onerror` 폴백).
- 역방향 카드는 기존과 같이 앞면 전체를 180° 회전해 보여 줍니다.

### 덱 전환 (🌙 달빛 덱 ↔ ✨ 뮤즈 덱)
첫 화면의 덱 스위치로 두 덱을 오갈 수 있고, 선택은 `localStorage`(`tarotDeck`)에 저장됩니다.

| 항목 | 🌙 달빛 덱 | ✨ 뮤즈 덱 |
| --- | --- | --- |
| 이미지 | `assets/cards/` | `assets/cards-muse/` |
| 수트 이름 | 완드 · 컵 · 소드 · 펜타클 | **영감(Inspiration) · 감정(Emotions) · 목소리(Voices) · 물질(Materials)** |
| 궁정 카드 | 시종 · 기사 · 여왕 · 왕 | 시종 · 기사 · 여왕 · **뮤즈(Muse)** |
| 메이저 일부 | 매달린 사람 · 심판 · 세계 | **매달린 뮤즈 · 각성 · 코스모스** |
| 리딩 어조 | 담담한 현실 조언 | 카드마다 **'뮤즈의 한마디'(아포리즘 + 질문 프롬프트)** 와 시적인 종합 리딩 |
| 테마 | 다크 네이비 × 골드 | 보헤미안 골드 · 라벤더 · 테라코타 |

- 뮤즈 덱의 이름 변환은 `cards.js`의 `museCardName()` / `museCardEn()`, 문구는 `MUSE_LINES`에 있습니다. (모두 오리지널 한국어 문구)
- 역방향 카드는 앞면 그림만 180° 회전하고, 이미지 카드의 HTML 이름표는 숨겨 아래 캡션으로만 보여 줍니다.

### 기능
- 78장 풀덱 (메이저 22 + 완드/컵/소드/펜타클 각 14장) — **덱 2종**
- 리딩 주제 4가지
  - 오늘의 운세 1장
  - 오늘의 운세 3장 (오전 · 오후 · 저녁)
  - 일 · 재물운 3장 (현재 · 조언 · 결과)
  - 연애 · 인간관계 3장 (현재 · 조언 · 결과)
  - 직접 질문 입력 → 3장 리딩
- 카드마다 **한글/영문 이름, 정방향·역방향 키워드, 주제별 해설**
- 카드를 섞고 펼친 뒤 직접 골라 뒤집는 인터랙션 (3D 플립)
- 정방향/역방향을 카드 그림 회전으로 표시
- **종합 리딩 자동 합성**: 메이저 비율, 원소(불·물·공기·흙) 분포, 정·역 비율, 카드 간 연결 서사
- 오늘의 행운 포인트(색·숫자·시간·단어)
- 결과 공유(Web Share API → 카카오톡/문자/메일) 및 요약 복사
- 광고 3개 자리 + 제휴 배너 + 심층 리딩 CTA — 모두 `config.js`로 제어

---

## 2. 수익화 설정 — `config.js` 한 파일만 고치면 됩니다

### 2-1. 구글 애드센스

```js
ads: {
  provider: 'adsense',
  client: 'ca-pub-0000000000000000',
  units: {
    'intro-top': '1234567890',
    'reading-mid': '1234567891',
    'reading-bottom': '1234567892'
  }
}
```
그리고 `index.html`의 `</head>` 바로 위에 애드센스 스크립트를 붙입니다.

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-0000000000000000" crossorigin="anonymous"></script>
```

> 애드센스는 **사이트 검토·승인**이 필요합니다. 승인 전에는 광고가 뜨지 않으므로
> `showPlaceholders: true` 로 두면 자리 표시자가 보입니다. 승인 후에는 `false`로 바꾸세요.

### 2-2. 카카오 애드핏

```js
ads: {
  provider: 'adfit',
  units: { 'intro-top': 'DAN-xxxxxxxxxxxx', 'reading-mid': 'DAN-...', 'reading-bottom': 'DAN-...' }
}
```
애드핏 스크립트는 자동으로 불러옵니다. (매체 등록 후 단위 ID 발급)

### 2-3. 쿠팡 파트너스 다이나믹 배너

```js
coupangPartners: {
  enabled: true,
  id: 1067864,                 // 쿠팡 파트너스 발급 배너 ID
  template: 'carousel',
  trackingCode: 'AF6895163',
  width: '680', height: '140', tsource: '',
  slots: ['intro-top'],        // 배너를 넣을 자리 (data-slot 이름)
  disclosure: '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
}
```
- 쿠팡 파트너스에서 받은 다이나믹 배너 값은 `id · template · trackingCode · width · height · tsource`에 그대로 옮겨 적으면 됩니다.
- `slots`에는 배너를 넣을 자리 이름을 넣습니다: `intro-top`(메인 화면) · `reading-mid`(종합 리딩 아래) · `reading-bottom`(결과 맨 아래). 여러 곳은 `['intro-top', 'reading-bottom']`처럼 적습니다.
- `disclosure` 문구는 배너 바로 아래에 작은 글씨로 표시됩니다. 표시 의무가 있으므로 지우지 마세요.
- `enabled: false` 로 두면 배너와 고지 문구가 모두 사라집니다.

### 2-4. 제휴 · 추천 배너

```js
affiliate: {
  enabled: true,
  badgeText: '함께 보기',
  title: '타로 입문자를 위한 추천서',
  description: '처음 시작하는 분들이 가장 많이 보는 책',
  url: 'https://link.coupang.com/a/xxxxxx',   // 제휴 링크
  buttonText: '바로가기',
  emoji: '📚'
}
```
- 쿠팡 파트너스처럼 **대가성 문구 표시가 의무**인 경우 `badgeText`에 `제휴 활동` 등을 넣으세요.
- `enabled: false` 로 두면 배너가 사라집니다.

### 2-5. 심층 리딩 / 1:1 상담 (유료)

```js
deepReading: {
  enabled: true,
  title: '더 깊은 리딩이 필요하신가요?',
  description: '질문에 맞춘 심층 리딩으로 풀어 드립니다.',
  buttonText: '심층 리딩 안내 보기',
  modalIntro: '아래 채널로 문의해 주세요.',
  links: [
    { label: '카카오톡 오픈채팅 상담', url: 'https://open.kakao.com/o/xxxxxxx', note: '평일 10:00~20:00' },
    { label: '토스로 후원 · 결제',     url: 'https://toss.me/xxxxxxx',        note: '10,000원 ~' }
  ]
}
```
`links`에 넣은 만큼 버튼이 생깁니다. 비어 있으면 "준비 중" 안내가 표시됩니다.

### 2-6. 광고를 모두 끄고 싶을 때
```js
ads: { provider: 'none', showPlaceholders: false }
coupangPartners: { enabled: false }
affiliate: { enabled: false }
deepReading: { enabled: false }
```

---

## 3. 카드 내용 수정하기 (`cards.js`)

카드는 아래 형식의 객체입니다. 문구만 바꾸면 바로 반영됩니다.

```js
{ id:'m00', a:'major', n:0, name:'바보', en:'The Fool',
  up:['새로운 시작','순수','모험','자유'],      // 정방향 키워드
  rv:['무모함','망설임','준비 부족','회피'],    // 역방향 키워드
  c:['정방향 핵심 해설', '역방향 핵심 해설'],   // 오늘의 운세에 사용
  w:['정방향', '역방향'],                       // 일·재물운에 사용
  l:['정방향', '역방향'] }                      // 연애·인간관계에 사용
```

- 카드 그림은 `assets/cards/{id}.webp` 일러스트를 쓰고, 로드 실패 시 `cards.js`의 SVG 생성기가 대신 그립니다.
- 일러스트 파일을 교체하려면 같은 파일명(`{id}.webp`, 3:5 비율)으로 덮어쓰면 됩니다.
- 카드를 추가/삭제하려면 `DECK` 배열에 들어가는 목록만 조정하면 됩니다.
- 펼쳐 보이는 카드 수는 `config.js`의 `reading.fanCount`로 조절합니다. (0 = 화면 폭에 맞춰 자동)

---

## 4. 배포 (GitHub Pages)

이 저장소는 `main` 브랜치 루트(`/`)를 그대로 서빙합니다. 빌드 단계가 없습니다.

수정 후 반영:
```bash
git add -A
git commit -m "문구 수정"
git push
```
푸시하면 1~2분 안에 https://topnuskin-create.github.io/-/ 에 반영됩니다.

로컬에서 미리 보기:
```bash
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 접속
```

---

## 5. 운영 팁

- **애드센스 승인**을 노린다면 카드 해설·이용 안내 같은 **본문 콘텐츠가 충분**해야 합니다.
  지금도 카드별 해설이 78장 × 6문장 들어 있어 최소 요건은 갖춘 상태입니다.
- 유입은 `오늘의 운세`, `무료 타로` 같은 검색어 + SNS 공유 카드가 효과적입니다.
  공유 버튼은 Web Share API를 쓰므로 모바일에서 카카오톡으로 바로 보낼 수 있습니다.
- 문의·상담을 받을 때는 **개인정보를 최소한만** 받으세요. 이 서비스는 질문을 서버로 보내지 않습니다.
- 타로 결과는 오락·자기 성찰용입니다. 하단 고지 문구를 지우지 않는 것을 권합니다.

---

## 6. 라이선스 / 고지

- 코드: 자유롭게 수정·배포 가능 (본인 프로젝트)
- 카드 그림: 이 프로젝트를 위해 새로 제작한 78장 + 뒷면 일러스트 (`assets/cards/*.webp`) 및 SVG 폴백
- 타로 상징: 라이더-웨이트 계열의 전통적 상징 체계를 참고
