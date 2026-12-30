# 🎟️ FACADE 12회차 초청 예매 페이지

`twofold-ticket.kr`(극단 싸비 ⟨Twofold⟩ 초청 예매 페이지)의 디자인·레이아웃·인터랙션을 바탕으로,
**2027. 1. 23(토)~24(일) · 1. 30(토)~31(일) 총 12회차(2주차 × 4일 × 3회차)** 공연에 맞게 다시 만든 예매 페이지 패키지입니다.

- 글씨·이미지·회차·캐스팅·예매 설정을 **코드 없이** 바꿀 수 있게 모두 `content.js` 한 파일로 분리했습니다.
- 브라우저에서 여는 **간편 편집기 `editor.html`**(실시간 미리보기 + `content.js` 내려받기)을 함께 넣었습니다.
- 예매 신청/내역 확인은 **Google Apps Script 웹앱 + 구글 시트**로 저장됩니다. (시트는 이미 만들어 두었습니다 — 아래 링크)

---

## 1. 폴더 구성

```
ticket-site/
├─ index.html             예매 페이지 (열면 바로 동작)
├─ style.css              디자인 (크림/레드/골드 팔레트, 520px 모바일 컬럼, 12회차 UI)
├─ app.js                 동작 (슬라이드·탭·주차 전환·캐스팅·예매 시트·내역·공유)
├─ content.js  ★          모든 글씨·이미지 경로·회차 12개·캐스팅·예매 설정 (여기만 고치면 됨)
├─ editor.html            간편 편집기 (미리보기 + content.js 다운로드 + 시트용 TSV 복사)
├─ images/                이미지 — 포스터·배우 사진은 실제 이미지, 나머지는 자리 표시 SVG
│   ├─ poster.jpg  group.svg  share.svg  info.svg  favicon.svg
│   ├─ actors/             배우 프로필 사진 (lead/ 주연·조연, ensemble/ 앙상블)
│   └─ cast/               캐스팅 보드 4장(board-0123/0124/0130/0131.svg)
├─ apps-script/
│   ├─ Code.gs            Google Apps Script 백엔드 (예매 접수·조회·회차별 매수 집계·설정)
│   └─ appsscript.json
├─ preview_mobile.png     미리보기 캡처 (모바일 430px 전체 페이지)
├─ preview_desktop.png    미리보기 캡처 (데스크톱 1280px)
├─ preview_mobile_top.png · preview_cast.png · preview_fullcast.png · preview_booking.png
└─ README.md              이 문서
```

---

## 2. 바로 열어 보기

`index.html`을 크롬/사파리에서 **더블클릭**하면 바로 열립니다. (인터넷에 연결돼 있으면 Pretendard·Cinzel 폰트를 불러오고, 오프라인이어도 시스템 폰트로 동작합니다.)

처음 상태는 **데모 모드**입니다.
- 하단 `예매하기` → 주차 → 회차 → 인원 → 이름·연락처·초대 배우 입력 → 완료까지 실제로 눌러 볼 수 있고,
- 접수한 예매는 **그 브라우저(localStorage)에만** 저장되어 `예매 내역 확인`으로 다시 조회됩니다.
- 구글 시트에 실제로 쌓이게 하려면 4번(Apps Script 배포)에서 받은 URL을 `content.js`의 `booking.scriptUrl`에 붙여넣으면 됩니다.

---

## 3. 글씨·이미지 바꾸기 (둘 중 편한 방법)

### 방법 A — `editor.html` (권장 · 코드 없음)
1. `editor.html`을 브라우저에서 엽니다.
2. 왼쪽에서 글씨·회차·캐스팅을 고치면 **오른쪽 휴대폰 미리보기**에 바로 반영됩니다.
3. `content.js 다운로드` → 내려받은 `content.js`로 기존 파일을 바꿔치기합니다.
4. `시트용 문구 TSV 복사`를 누르고 구글 시트 `문구_이미지설정` 탭 **A2 칸**에 붙여넣으면 시트 쪽 문구도 같이 맞춰집니다.

### 방법 B — `content.js` 직접 수정 (메모장/VS Code)
`content.js`는 `window.SITE_CONFIG = { ... };` 한 덩어리이며, 영역마다 주석이 달려 있습니다.

| 영역 | 바꿀 수 있는 것 |
|---|---|
| `site` | 탭 제목, 공유 제목·설명, 카카오 JS 키(선택) |
| `hero` | 상단 포스터·단체사진 슬라이드 목록/순서, 비율(`size`), 공유 썸네일 |
| `performance` | 작은 문구(eyebrow), 공연명, 부제, 공연 기간·시간·연령·장소 줄, 노란 안내 배너 |
| `noticeHtml` / `notesHtml` | 공지사항 / 유의사항 ( `<ul class="blt"><li>…</li></ul>` ) |
| `detail` | 공연 안내 탭 이미지 목록(`images`)과 비율(`size`) |
| `weeks` | 주차 구분 (1주차 1/23~24 · 1~6회 / 2주차 1/30~31 · 7~12회) |
| `sessions` | **회차 12개** — `no`(회차번호) · `week`(주차 id) · `date` · `dow` · `part`(오전/오후/저녁) · `time`(시각) · `closed`(마감) |
| `cardCastRoles` | 회차 카드에 한 줄로 보여줄 주요 캐스팅 배역 (`["지킬","루시","엠마"]`) |
| `castBoards` | 캐스팅 탭의 날짜별 캐스팅 보드 이미지 (`date`, `src`, `full`, `label`) |
| `castRoles` | 상세 캐스팅 배역 순서/영문명/구분(`lead`/`rot`/`single`), `key`는 배정표 행 이름 |
| `castTable` | 배역별 회차 캐스팅표 — **12칸 = 1~12회차 순서** |
| `ensemble` | 앙상블 배정표 — 상세 캐스팅의 앙상블 카드·배우 상세 창에 표시 |
| `actorPhotos` | `lead`(주연·조연 카드) / `ensemble`(앙상블 카드·상세) 두 묶음으로 나뉜 배우 이름 → 사진 경로 (같은 배우라도 두 사진이 다름) |
| `booking` | 예매 켜기(`enabled`), 버튼 문구, `scriptUrl`, `demoMode`, 1인 최대 매수, 개인정보 문구 등 |

> ⚠️ 큰따옴표(`"`) 안의 내용만 바꾸세요. 쉼표·따옴표를 하나라도 빠뜨리면 페이지가 열리지 않습니다. 고친 뒤에는 꼭 브라우저에서 새로고침해 확인하고, 가능하면 `editor.html`로 다시 저장하세요.

### 이미지 교체
1. 실제 포스터·단체사진·공연 안내 이미지·캐스팅 보드·배우 사진을 `images/`(배우 사진은 `images/actors/lead`·`images/actors/ensemble`, 보드는 `images/cast/`)에 넣습니다.
   - 권장 형식: 포스터는 세로 비율(예: 1200×1697), 공연 안내는 세로로 긴 이미지(예: 1200×3500), 배우 사진은 세로 3:4.
2. `content.js`의 경로를 바꿉니다. 예: `"images/group.svg"` → `"images/group.jpg"`
   - 포스터 비율이 다르면 `hero.size`도 바꿔 주세요(첫 이미지의 가로×세로 px).
   - 공연 안내 이미지가 여러 장이면 `detail.images`에 `{ "src": "…", "alt": "…" }`를 여러 개 넣으면 순서대로 표시됩니다.
   - 배우 사진은 `actorPhotos.lead[이름]`(주연·조연 카드)과 `actorPhotos.ensemble[이름]`(앙상블 카드·배우 상세)의 경로를 각각 바꿉니다. (없는 이름은 이니셜 자리 이미지가 자동으로 나옵니다.)

---

## 4. Google 시트 · Apps Script 연결 (5분)

### 이미 만들어 둔 시트
- 제목: **🎭 FACADE 예매 관리 시트**
- 주소: https://docs.google.com/spreadsheets/d/1ig8Z21bV30r_n4__Ut5UPqq90KWrorieygaZjIxQb-g/edit
- 탭 3개
  - **`예매내역`** — `예매번호 · 접수일시 · 이름 · 연락처 · 회차번호 · 선택회차 · 매수 · 초대배우 · 메모 · 상태` (헤더 색·틀고정·필터·열너비 적용)
  - **`회차별집계`** — 1~6회차 표 + **1주차 소계**, 7~12회차 표 + **2주차 소계**, **총합계** (SUMIFS/COUNTIFS 자동 집계, 상태에 `취소`가 들어간 행은 제외)
  - **`문구_이미지설정`** — `항목 · 키 · 현재값 · 설명` (선택: 시트에서 문구/이미지/예매 상태를 바로 바꾸는 용도)

> 시트는 기존 `🎭 FACADE 소품 IN/OUT 체크표`와 별개로 **새로 만든 시트**입니다.

### Apps Script 배포 순서
1. 위 시트를 엽니다 → 메뉴 **확장 프로그램 → Apps Script**.
2. 기본 코드를 지우고 이 패키지의 `apps-script/Code.gs` 내용을 **그대로 붙여넣습니다** → 💾 저장.
   - (왼쪽 톱니바퀴 `프로젝트 설정`에서 `appsscript.json` 표시를 켜고 `appsscript.json` 내용으로 바꿔도 되지만, 필수는 아닙니다.)
3. 오른쪽 위 **배포 → 새 배포** → 톱니바퀴에서 **웹 앱** 선택.
   - 설명: `예매 API`
   - 실행 계정: **나(내 계정)**
   - 액세스 권한: **모든 사용자** ← 반드시 이 값이어야 관객 휴대폰에서 접수됩니다.
4. **배포** 클릭 → 권한 요청이 나오면 `권한 검토 → 계정 선택 → 고급 → (안전하지 않음) 이동 → 허용`.
5. 표시되는 **웹 앱 URL**(`https://script.google.com/macros/s/…/exec`)을 복사합니다.
6. `content.js`의 `booking` 안에 붙여넣습니다.
   ```js
   "scriptUrl": "https://script.google.com/macros/s/…/exec",
   "demoMode": false,
   ```
   (URL을 넣으면 `demoMode` 값과 상관없이 실제 접수 모드로 동작합니다.)
7. 페이지를 새로고침한 뒤 예매를 하나 넣어 시트 `예매내역`에 행이 생기는지 확인합니다.

### 동작 요약
- **예매 접수**: `POST` → Apps Script `doPost` → `예매내역`에 행 추가. 예매번호는 `FCD-<MMDD>-<순번>` (예: `FCD-0124-003`).
  - 같은 이름·연락처로 **다른 회차**를 예매하면 "추가 예매할까요?" 확인 후 진행.
  - 같은 이름·연락처로 **같은 회차**가 이미 있으면 중복 안내 후 `예매 내역 확인`을 바로 열어 줍니다.
  - 정원·잔여석 제한은 없습니다. (1인 최대 매수만 제한)
- **내역 확인**: 이름 + 휴대폰(`010-XXXX-XXXX`)으로 `GET ?action=lookup` → 등록된 예매 목록 표시.
- **회차 상태 표시**: 회차 카드에 `sessions[].closed` 값에 따라 **`예매 가능` / `마감`**만 표시합니다. (`closed = true`면 `마감`) 정원·잔여석은 관리하지 않습니다.
- **시트의 문구_이미지설정 반영(선택)**: `?action=config`가 `키 → 현재값`을 읽어 아래 키를 페이지에 덮어씁니다. (`scriptUrl`이 연결돼 있을 때만)
  `performance.title / eyebrow / byline / notice / period / hours / age / venue`, `hero.poster / group / shareImage`, `detail.image1`, `site.shareTitle / shareDescription`, `booking.enabled / openLabel / closedLabel / manageLabel`
  ※ `booking.enabled`에 `false`를 넣으면 하단 버튼이 `예매 마감`으로 바뀝니다.
- **예매 전부 마감하려면**: `content.js`의 `booking.enabled`를 `false`로 바꾸거나, 시트 `문구_이미지설정`의 `booking.enabled`를 `false`로. (특정 회차만 마감하려면 `sessions[].closed: true`.)
- **코드를 고친 뒤에는** Apps Script에서 **배포 → 배포 관리 → 수정(연필) → 버전: 새 버전 → 배포**를 하면 같은 URL로 반영됩니다.

### Apps Script `SESSIONS` 주의
`Code.gs` 안의 `SESSIONS`(회차 번호·날짜·시각)는 `content.js`의 `sessions`와 같아야 합니다. 회차 시간을 바꿨다면 `Code.gs`의 `SESSIONS`도 같이 고쳐 주세요. (1인 최대 매수 `MAX_PER_PERSON`도 `booking.maxPerPerson`과 맞춤)

---

## 5. 무료 호스팅 (관객에게 링크 보내기)

`index.html`을 파일 그대로 보내면 카톡에서 열기 불편하니, 아래 중 하나에 올려 `https://…` 주소를 공유하세요.

- **Netlify Drop** — https://app.netlify.com/drop 에 이 폴더를 통째로 끌어다 놓으면 끝(가장 쉬움). `Site settings → Change site name`으로 주소를 정할 수 있습니다.
- **GitHub Pages** — 새 저장소에 파일을 올리고 `Settings → Pages → Branch: main / (root)` 저장 → `https://<아이디>.github.io/<저장소>/`.
- **Vercel** — 폴더를 끌어다 놓거나 GitHub 저장소를 Import. 프레임워크 없음(Other)으로 배포.

어느 경우든 **HTTPS**로 열리고, 위 Apps Script URL은 `모든 사용자` 액세스라 로그인 없이 접수됩니다.
`twofold-ticket.kr`처럼 검색에 노출되지 않게 하려면 `<meta name="robots" content="noindex…">`가 이미 들어 있고, 필요하면 Netlify/GitHub에서 비공개·비밀번호 설정을 따로 하세요.

### 카카오톡 공유(선택)
- `content.js`의 `site.kakaoJsKey`가 비어 있으면 공유 창은 **링크 복사(+기기 공유)** 로 동작합니다.
- 카톡 공유 버튼을 쓰려면 developers.kakao.com에서 JavaScript 키를 받아 `site.kakaoJsKey`에 넣고, 카카오 Developers의 **플랫폼 → Web → 사이트 도메인**에 배포 도메인을 등록하세요.
- 공유 썸네일은 `hero.shareImage`(정사각에 가까운 이미지, 예: 1200×1200)입니다.

---

## 6. 12회차 UI 메모 (twofold-ticket.kr 대비 달라진 점)

- 상단 공연 정보: **`2027. 1. 23(토)~24(일) · 1. 30(토)~31(일) (총 12회차)`**, 시간 `토·일 각 3회 | 오전 11:00 / 오후 14:30 / 저녁 18:00` — 시각은 `content.js`에서 자유롭게 바꿀 수 있는 자리 표시 값입니다.
- **캐스팅 탭**: `1주차(1/23~24 · 1~6회) / 2주차(1/30~31 · 7~12회)` 전환 → 날짜 탭(`1/23(토)` `1/24(일)` …) → 그날의 **3회차 카드**(회차번호·구분·시각·주요 캐스팅 한 줄) → 날짜별 **캐스팅 보드**(크게보기: 핀치줌·더블탭·드래그·휠).
- **상세 캐스팅 탭**: 통계 `27 배우 · 2 주차 · 12 회차`, 필터 `전체 / 1주차 1~6회 / 2주차 7~12회`. 배역별 카드에 배우 이름과 담당 회차가 **`1/24(일) 오전 (4회)`** 처럼 표시되고, 필터를 고르면 그 주차 회차만 보입니다. 카드를 누르면 배우 상세 창(주차별 배역 + 앙상블). 주연·조연 카드는 `actorPhotos.lead`, 아래 **앙상블** 카드와 상세 창의 앙상블 행은 `actorPhotos.ensemble` 사진을 씁니다.
- **예매 시트**: ① 주차 선택(1주차/2주차 카드) → ② 그 주차 6회차 카드(회차번호·구분·시각·주요 캐스팅·예매 가능/마감) → ③ 인원 → ④ 예매자 정보(초대 배우·이름·전화·요청사항·동의) → 완료. 잘못된 회차 선택을 줄이는 구조입니다.
- **하단 고정 바**: 처음엔 접혀 있다가 스크롤하면 올라오며 `예매 내역 확인 / 예매하기`(마감 시 `예매 마감`).
- **공지·유의사항·공유·예매 내역 확인**은 원본 사이트와 같은 흐름·문법을 유지했습니다.

---

## 7. 초기값에 대한 안내 (공개 전 꼭 확인)

- **캐스팅**(`castTable`, `ensemble`)은 **`지킬 타임테이블` 시트의 `타임테이블` 탭**을 기준으로 옮겼습니다. 시트에 `뉴페이스`(미정)로 적힌 **아치발드**는 이름을 `뉴페이스`로 올렸고(사진 없음 → 이니셜 자리 이미지), **비콘스필드 부인**은 12회차 모두 비어 있어 배역 목록에서 뺐습니다.
- **회차 시각**(11:00 / 14:30 / 18:00)은 자리 표시 값입니다. 실제 공연 시각에 맞게 `content.js`(그리고 `Code.gs`의 `SESSIONS`)를 고치세요.
- **이미지**: 상단 포스터는 실제 포스터(`images/poster.jpg`), 배우 프로필은 실제 사진(`images/actors/lead`·`images/actors/ensemble`, 긴 변 900px JPEG)입니다. 단체사진·공연 안내·캐스팅 보드는 자리 표시 SVG입니다.
- 예매자 이름·연락처는 예매·안내 목적에만 쓰고 공연 종료 후 파기하세요. (개인정보 안내 문구는 `booking.privacyNote`)

---

## 8. 문제 해결

| 증상 | 확인할 것 |
|---|---|
| 페이지에 아무것도 안 보임 | `content.js` 문법 오류. `editor.html`에서 다시 불러와 `content.js 다운로드`로 복구하거나, 고친 부분의 쉼표·따옴표 확인 |
| 예매 완료를 눌러도 저장 안 됨 | `booking.scriptUrl`이 비어 있으면 데모 모드(브라우저에만 저장). 실제 저장은 4번 배포 후 URL 입력 |
| 접수 시 `접수에 실패했어요` | Apps Script 재배포 시 액세스 권한이 **모든 사용자**인지, 실행 계정이 **나**인지 확인 |
| 시트 문구를 고쳤는데 페이지에 안 보임 | `수정 → 새 버전 배포` 후, 페이지는 `scriptUrl`이 연결돼 있을 때만 `?action=config`를 읽습니다. 이미지는 절대 URL을 써야 안전 |
| 회차별 집계가 이상함 | `회차별집계`의 `취소` 상태 제외 규칙과 `예매내역` E열(회차번호) 숫자 확인 |
| 캐스팅이 상세 탭에서 안 보임 | `castRoles[].kr`(또는 `key`)이 `castTable`의 행 이름과 같은지 확인 (`지킬 / 하이드`는 `key: "지킬"`로 연결) |
| 배포 도메인이 바뀜 | 카톡 공유를 쓰는 경우 카카오 Developers 사이트 도메인에 새 도메인 추가 |

---

문의·수정 요청은 티엠에게 말해 주세요. 🙂
