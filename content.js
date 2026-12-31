/* =====================================================================
   🎟️ 공연 예매 페이지 — 콘텐츠 설정 파일 (content.js)
   ---------------------------------------------------------------------
   이 파일 하나만 고치면 페이지의 글씨·이미지·회차·캐스팅·예매 설정이 바뀝니다.
   · 이미지: images/ 폴더에 사진을 넣고 아래 경로만 바꾸세요.
     (예: "images/info.svg" → "images/info.jpg")
   · 글씨: 큰따옴표(") 안의 내용만 바꾸면 됩니다. 따옴표 안에 따옴표를 쓸 때는 \" 처럼.
   · 코드 없이 편하게 고치려면 editor.html 을 브라우저에서 여세요.
     → 고친 뒤 "content.js 다운로드" → 이 파일과 바꿔치기
   · 문법이 하나라도 틀리면 페이지가 열리지 않습니다. 고친 뒤에는
     반드시 메모장 대신 editor.html 로 저장하거나, 브라우저에서 새로고침해 확인하세요.
   ===================================================================== */
window.SITE_CONFIG = {
  /* ── ① 사이트 제목·공유 문구 ── */
  "site":   {
    "title": "뮤지컬 ⟨FACADE⟩ 예매",
    "shareTitle": "뮤지컬 ⟨FACADE⟩ 초청 예매",
    "shareDescription": "2027. 1. 23(토)~24(일) · 1. 30(토)~31(일) 총 12회차",
    "kakaoJsKey": ""
  },
  /* ── ② 상단 포스터 슬라이드 (이미지 경로·순서·비율) ── */
  "hero":   {
    "slides": [
      {
        "src": "images/poster.jpg",
        "alt": "뮤지컬 FACADE 포스터"
      },
      {
        "src": "images/poster-2.jpg",
        "alt": "뮤지컬 FACADE 공연 일정·캐스팅 포스터"
      },
      {
        "src": "images/poster-3.jpg",
        "alt": "뮤지컬 FACADE 포스터 — EVERY MAN HAS A SECRET FACE"
      }
    ],
    "size": [
      1190,
      1684
    ],
    "shareImage": "images/poster.jpg",
    "shareSize": [
      1190,
      1684
    ]
  },
  /* ── ③ 공연 개요 (제목·기간·시간·러닝타임·티켓 비용·안내 배너) ── */
  "performance":   {
    "eyebrow": "2027 초청 공연 presents",
    "title": "뮤지컬 ⟨FACADE⟩",
    "byline": "FACADE · 2027. 1. 23 – 31",
    "rows": [
      {
        "key": "period",
        "label": "공연 기간",
        "value": "2027. 1. 23(토)~24(일) · 1. 30(토)~31(일) (총 12회차)"
      },
      {
        "key": "hours",
        "label": "공연 시간",
        "value": "<b>토·일 각 3회</b>\n오전 11:00 / 오후 14:30 / 저녁 18:00"
      },
      {
        "key": "runtime",
        "label": "러닝타임",
        "value": "약 150분 (인터미션 10분 포함)"
      },
      {
        "key": "price",
        "label": "티켓 비용",
        "value": "무료"
      }
    ],
    "notice": ""
  },
  /* ── ④ 공지사항 탭 내용 (HTML — <li> 한 줄이 목록 한 칸) ── */
  "noticeHtml":   "<ul class=\"blt\">\n  <li>1인당 최대 <b>10매</b>까지 예매하실 수 있습니다.</li>\n  <li>예매 <b>변경·취소</b>는 초대해주신 배우에게 문의해 주세요.</li>\n  <li>전 좌석 <b>비지정석</b>이며, 공연 당일 현장 안내에 따라 착석해 주세요.</li>\n  <li>공연 <b>장소와 상세 안내</b>는 예매자에게 <b>개별 문자</b>로 보내드립니다.</li>\n</ul>",
  /* ── ⑤ 유의사항 탭 내용 (HTML) ── */
  "notesHtml":   "<ul class=\"blt\">\n  <li>공연 시작 <b>20~30분 전</b>부터 입장하실 수 있습니다.</li>\n  <li>공연 중 <b>사진·영상 촬영과 녹음</b>은 금지됩니다.</li>\n  <li>공연 시작 후에는 입장이 제한될 수 있습니다.</li>\n</ul>",
  /* ── ⑥ 공연 안내 — 시놉시스(여러 줄 텍스트) · 추가 이미지 목록 ── */
  "detail":   {
    "synopsis": "19세기 런던, 빅토리아 시대의 안개 속에서\n한 남자의 또다른 영혼이 깨어난다.\n\n선의 가면 뒤에 숨은 욕망과\n악의 얼굴에 남은 마지막 인간의 온기.\n\n뮤지컬 〈FACADE〉가\n2027년 1월, 12회차의 무대로 찾아옵니다.",
    "images": [],
    "size": [
      1200,
      3500
    ]
  },
  /* ── ⑦ 주차 구분 (1주차 1~6회 / 2주차 7~12회) ── */
  "weeks":   [
    {
      "id": "w1",
      "label": "1주차",
      "range": "1/23(토)~24(일)",
      "sessionRange": "1~6회",
      "dates": [
        "2027-01-23",
        "2027-01-24"
      ]
    },
    {
      "id": "w2",
      "label": "2주차",
      "range": "1/30(토)~31(일)",
      "sessionRange": "7~12회",
      "dates": [
        "2027-01-30",
        "2027-01-31"
      ]
    }
  ],
  /* ── ⑧ 회차 12개 — no(회차번호) · week(주차 id) · date · dow · part(오전/오후/저녁) · time · closed(마감 여부) ── */
  "sessions":   [
    {
      "no": 1,
      "week": "w1",
      "date": "2027-01-23",
      "dow": "토",
      "part": "오전",
      "time": "11:00",
      "closed": false
    },
    {
      "no": 2,
      "week": "w1",
      "date": "2027-01-23",
      "dow": "토",
      "part": "오후",
      "time": "14:30",
      "closed": false
    },
    {
      "no": 3,
      "week": "w1",
      "date": "2027-01-23",
      "dow": "토",
      "part": "저녁",
      "time": "18:00",
      "closed": false
    },
    {
      "no": 4,
      "week": "w1",
      "date": "2027-01-24",
      "dow": "일",
      "part": "오전",
      "time": "11:00",
      "closed": false
    },
    {
      "no": 5,
      "week": "w1",
      "date": "2027-01-24",
      "dow": "일",
      "part": "오후",
      "time": "14:30",
      "closed": false
    },
    {
      "no": 6,
      "week": "w1",
      "date": "2027-01-24",
      "dow": "일",
      "part": "저녁",
      "time": "18:00",
      "closed": false
    },
    {
      "no": 7,
      "week": "w2",
      "date": "2027-01-30",
      "dow": "토",
      "part": "오전",
      "time": "11:00",
      "closed": false
    },
    {
      "no": 8,
      "week": "w2",
      "date": "2027-01-30",
      "dow": "토",
      "part": "오후",
      "time": "14:30",
      "closed": false
    },
    {
      "no": 9,
      "week": "w2",
      "date": "2027-01-30",
      "dow": "토",
      "part": "저녁",
      "time": "18:00",
      "closed": false
    },
    {
      "no": 10,
      "week": "w2",
      "date": "2027-01-31",
      "dow": "일",
      "part": "오전",
      "time": "11:00",
      "closed": false
    },
    {
      "no": 11,
      "week": "w2",
      "date": "2027-01-31",
      "dow": "일",
      "part": "오후",
      "time": "14:30",
      "closed": false
    },
    {
      "no": 12,
      "week": "w2",
      "date": "2027-01-31",
      "dow": "일",
      "part": "저녁",
      "time": "18:00",
      "closed": false
    }
  ],
  /* ── ⑨ 회차 카드에 한 줄로 보여줄 주요 캐스팅 배역 (castTable 의 배역 이름) ── */
  "cardCastRoles":   [
    "지킬",
    "루시",
    "엠마"
  ],
  /* ── ⑩ 캐스팅 탭의 날짜별 캐스팅 보드 이미지 (src: 페이지용 / full: 크게보기용) ── */
  "castBoards":   [
    {
      "id": "b0123",
      "week": "w1",
      "date": "2027-01-23",
      "label": "1/23(토) 캐스팅 보드",
      "src": "images/cast/board-0123.svg",
      "full": "images/cast/board-0123.svg"
    },
    {
      "id": "b0124",
      "week": "w1",
      "date": "2027-01-24",
      "label": "1/24(일) 캐스팅 보드",
      "src": "images/cast/board-0124.svg",
      "full": "images/cast/board-0124.svg"
    },
    {
      "id": "b0130",
      "week": "w2",
      "date": "2027-01-30",
      "label": "1/30(토) 캐스팅 보드",
      "src": "images/cast/board-0130.svg",
      "full": "images/cast/board-0130.svg"
    },
    {
      "id": "b0131",
      "week": "w2",
      "date": "2027-01-31",
      "label": "1/31(일) 캐스팅 보드",
      "src": "images/cast/board-0131.svg",
      "full": "images/cast/board-0131.svg"
    }
  ],
  /* ── ⑪ 상세 캐스팅 배역 순서 — tier: lead(주연) / rot(회차별 교대) / single(고정) ── */
  "castRoles":   [
    {
      "id": "jekyll",
      "kr": "지킬 / 하이드",
      "key": "지킬",
      "en": "JEKYLL / HYDE",
      "tier": "lead"
    },
    {
      "id": "lucy",
      "kr": "루시",
      "en": "LUCY",
      "tier": "lead"
    },
    {
      "id": "emma",
      "kr": "엠마",
      "en": "EMMA",
      "tier": "lead"
    },
    {
      "id": "utterson",
      "kr": "어터슨",
      "en": "UTTERSON",
      "tier": "lead"
    },
    {
      "id": "danvers",
      "kr": "댄버스",
      "en": "SIR DANVERS",
      "tier": "lead"
    },
    {
      "id": "stride",
      "kr": "스트라이드",
      "en": "STRIDE",
      "tier": "rot"
    },
    {
      "id": "bishop",
      "kr": "주교",
      "en": "BISHOP",
      "tier": "rot"
    },
    {
      "id": "beaconsfield",
      "kr": "비콘스필드",
      "en": "BEACONSFIELD",
      "tier": "rot"
    },
    {
      "id": "savage",
      "kr": "새비지",
      "en": "SAVAGE",
      "tier": "single"
    },
    {
      "id": "archibald",
      "kr": "아치발드",
      "en": "ARCHIBALD",
      "tier": "single"
    },
    {
      "id": "glossop",
      "kr": "글로솝",
      "en": "GLOSSOP",
      "tier": "single"
    }
  ],
  /* ── ⑫ 배역별 회차 캐스팅표 — 배열의 12칸이 1~12회차 순서 (castRoles 의 kr 이름과 맞춰 주세요) ── */
  "castTable":   {
    "지킬": [
      "이윤호",
      "하동영",
      "김현정",
      "이상엽",
      "양희민",
      "이현우",
      "양희민",
      "이현우",
      "이상엽",
      "김현정",
      "하동영",
      "이윤호"
    ],
    "루시": [
      "정지영",
      "김린",
      "황인희",
      "홍지희",
      "홍지희",
      "황인희",
      "홍지희",
      "황인희",
      "홍지희",
      "황인희",
      "김린",
      "정지영"
    ],
    "엠마": [
      "김지원",
      "전한이",
      "이소윤",
      "김도이",
      "유리아",
      "백운주",
      "유리아",
      "백운주",
      "김도이",
      "이소윤",
      "전한이",
      "김지원"
    ],
    "어터슨": [
      "박준형",
      "한지형",
      "한지형",
      "김수윤",
      "김수윤",
      "한지형",
      "김수윤",
      "한지형",
      "김수윤",
      "박준형",
      "박준형",
      "박준형"
    ],
    "댄버스": [
      "김윤호",
      "박한용",
      "박한용",
      "김윤호",
      "김윤호",
      "박한용",
      "김윤호",
      "박한용",
      "김윤호",
      "박한용",
      "박한용",
      "김윤호"
    ],
    "스트라이드": [
      "강휘성",
      "강휘성",
      "강휘성",
      "강휘성",
      "박영진",
      "박영진",
      "박영진",
      "박영진",
      "강휘성",
      "박영진",
      "박영진",
      "강휘성"
    ],
    "비콘스필드": [
      "이소윤",
      "이소윤",
      "김도이",
      "백운주",
      "백운주",
      "김도이",
      "김도이",
      "김도이",
      "백운주",
      "김도이",
      "이소윤",
      "이소윤"
    ],
    "새비지": [
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현",
      "신재현"
    ],
    "주교": [
      "김수윤",
      "최경훈",
      "김수윤",
      "최경훈",
      "최경훈",
      "최경훈",
      "최경훈",
      "김수윤",
      "최경훈",
      "최경훈",
      "최경훈",
      "김수윤"
    ],
    "아치발드": [
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일",
      "장현일"
    ],
    "글로솝": [
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우",
      "조현우"
    ]
  },
  /* ── ⑬ 앙상블 배정표 — 배열의 12칸이 1~12회차 순서 (배우 상세 창에만 표시) ── */
  "ensemble":   {
    "남앙1": [
      "이현우",
      "이윤호",
      "이윤호",
      "이현우",
      "이현우",
      "이윤호",
      "이현우",
      "이윤호",
      "이현우",
      "이윤호",
      "이윤호",
      "이현우"
    ],
    "남앙2": [
      "김현정",
      "양희민",
      "양희민",
      "김현정",
      "김현정",
      "양희민",
      "김현정",
      "양희민",
      "김현정",
      "양희민",
      "양희민",
      "김현정"
    ],
    "남앙3": [
      "하동영",
      "이상엽",
      "이상엽",
      "하동영",
      "하동영",
      "이상엽",
      "하동영",
      "이상엽",
      "하동영",
      "이상엽",
      "이상엽",
      "하동영"
    ],
    "남앙4": [
      "박영진",
      "박영진",
      "박영진",
      "박영진",
      "강휘성",
      "강휘성",
      "강휘성",
      "강휘성",
      "박영진",
      "강휘성",
      "강휘성",
      "박영진"
    ],
    "여앙1": [
      "백운주",
      "백운주",
      "백운주",
      "이소윤",
      "이소윤",
      "이소윤",
      "이소윤",
      "이소윤",
      "이소윤",
      "백운주",
      "백운주",
      "백운주"
    ],
    "여앙2": [
      "김도이",
      "김도이",
      "전한이",
      "전한이",
      "전한이",
      "전한이",
      "전한이",
      "전한이",
      "전한이",
      "전한이",
      "김도이",
      "김도이"
    ],
    "여앙3": [
      "김린",
      "정지영",
      "김지원",
      "김린",
      "김지원",
      "정지영",
      "김지원",
      "정지영",
      "정지영",
      "김린",
      "김지원",
      "김린"
    ],
    "여앙4": [
      "홍지희",
      "홍지희",
      "홍지희",
      "황인희",
      "황인희",
      "홍지희",
      "황인희",
      "홍지희",
      "황인희",
      "홍지희",
      "홍지희",
      "황인희"
    ]
  },
  /* ── ⑭ 배우 사진 — lead(주연·조연 카드) / ensemble(앙상블 카드) 각각 배우 이름: 이미지 경로 ── */
  "actorPhotos":   {
    "lead": {
      "이윤호": "images/actors/lead/lee-yoonho.jpg",
      "하동영": "images/actors/lead/ha-dongyoung.jpg",
      "김현정": "images/actors/lead/kim-hyunjeong.jpg",
      "이상엽": "images/actors/lead/lee-sangyeop.jpg",
      "양희민": "images/actors/lead/yang-heemin.jpg",
      "이현우": "images/actors/lead/lee-hyunwoo.jpg",
      "정지영": "images/actors/lead/jung-jiyoung.jpg",
      "김린": "images/actors/lead/kim-rin.jpg",
      "황인희": "images/actors/lead/hwang-inhee.jpg",
      "홍지희": "images/actors/lead/hong-jihee.jpg",
      "김지원": "images/actors/lead/kim-jiwon.jpg",
      "전한이": "images/actors/lead/jeon-hani.jpg",
      "이소윤": "images/actors/lead/lee-soyoon.jpg",
      "김도이": "images/actors/lead/kim-doi.jpg",
      "유리아": "images/actors/lead/yu-ria.jpg",
      "백운주": "images/actors/lead/baek-unjoo.jpg",
      "한지형": "images/actors/lead/han-jihyung.jpg",
      "김수윤": "images/actors/lead/kim-suyoon.jpg",
      "박준형": "images/actors/lead/park-joonhyung.jpg",
      "박한용": "images/actors/lead/park-hanyong.jpg",
      "김윤호": "images/actors/lead/kim-yoonho.jpg",
      "박영진": "images/actors/lead/park-youngjin.jpg",
      "강휘성": "images/actors/lead/kang-hwiseong.jpg",
      "최경훈": "images/actors/lead/choi-kyunghoon.jpg",
      "신재현": "images/actors/lead/shin-jaehyun.jpg",
      "조현우": "images/actors/lead/jo-hyunwoo.jpg",
      "장현일": "images/actors/lead/jang-hyunil.jpg"
    },
    "ensemble": {
      "강휘성": "images/actors/ensemble/kang-hwiseong.jpg",
      "김도이": "images/actors/ensemble/kim-doi.jpg",
      "김린": "images/actors/ensemble/kim-rin.jpg",
      "김지원": "images/actors/ensemble/kim-jiwon.jpg",
      "김현정": "images/actors/ensemble/kim-hyunjeong.jpg",
      "박영진": "images/actors/ensemble/park-youngjin.jpg",
      "백운주": "images/actors/ensemble/baek-unjoo.jpg",
      "양희민": "images/actors/ensemble/yang-heemin.jpg",
      "이상엽": "images/actors/ensemble/lee-sangyeop.jpg",
      "이소윤": "images/actors/ensemble/lee-soyoon.jpg",
      "이윤호": "images/actors/ensemble/lee-yoonho.jpg",
      "이현우": "images/actors/ensemble/lee-hyunwoo.jpg",
      "전한이": "images/actors/ensemble/jeon-hani.jpg",
      "정지영": "images/actors/ensemble/jung-jiyoung.jpg",
      "하동영": "images/actors/ensemble/ha-dongyoung.jpg",
      "홍지희": "images/actors/ensemble/hong-jihee.jpg",
      "황인희": "images/actors/ensemble/hwang-inhee.jpg"
    }
  },
  /* ── ⑮ 예매 설정 — scriptUrl 에 Apps Script 웹앱 URL을 붙여넣으면 실제 접수, 비워 두면 데모 모드 ── */
  "booking":   {
    "enabled": true,
    "openLabel": "예매하기",
    "closedLabel": "예매 마감",
    "manageLabel": "예매 내역 확인",
    "scriptUrl": "https://script.google.com/macros/s/AKfycbwMT5YYtC5oLakY3Wa1AQmbz_TT_kZb-bVb6up2sDvrAdtEdvEIT8F5ic-qeJljnCeTQg/exec",
    "demoMode": false,
    "closed": false,
    "closedMessage": "예매가 아직 시작되지 않았거나 마감되었습니다.",
    "maxPerPerson": 10,
    "privacyNote": "수집한 개인정보(이름·연락처)는 본 공연 예매·안내 목적 외에는 사용하지 않으며, 공연 종료 후 파기합니다.",
    "agreeText": "위 개인정보 수집·이용에 동의합니다",
    "doneNoticeHtml": "공연 장소와 상세 내용은 <b>공연 전날 문자 메시지</b>로 발송됩니다.<br><b>문자 메시지를 꼭 확인해주세요!</b>",
    "doneFooter": "예매 변경·취소는 초대해주신 배우에게 문의해 주세요.",
    "demoNotice": ""
  }
};

/* content.js 끝 */
