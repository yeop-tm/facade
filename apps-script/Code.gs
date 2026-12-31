/**
 * =====================================================================
 * 🎭 FACADE 예매 관리 — Google Apps Script 백엔드 (Code.gs)
 * ---------------------------------------------------------------------
 * 붙이는 곳: 구글 시트(🎭 FACADE 예매 관리 시트) → 확장 프로그램 → Apps Script
 * 배포:      배포 → 새 배포 → 유형: 웹 앱
 *            · 실행 계정: 나
 *            · 액세스 권한: 모든 사용자
 *          → 웹 앱 URL(…/exec)을 content.js 의 booking.scriptUrl 에 붙여넣기
 *
 * 시트 탭 (없으면 첫 요청 때 자동으로 만들어 집니다)
 *   - 예매내역        : 예매 신청 1건 = 1행
 *   - 회차별집계      : 1~12회차 · 주차 소계 · 총합계 (수식)
 *   - 문구_이미지설정 : 키/현재값을 고치면 페이지 문구·이미지·예매 상태가 반영(선택)
 *
 * API (모두 JSON 응답, CORS 허용)
 *   POST  {action:"reserve", name, phone, actor, sessionNo, people, memo, confirm}
 *   GET   ?action=lookup&name=홍길동&phone=01012345678
 *   GET   ?action=counts
 *   GET   ?action=config
 *   GET   ?action=ping
 *
 * 공유용 시트 자동 동기화 (IMPORTRANGE 대체)
 *   - 원본 시트: 이 스크립트가 붙어 있는 🎭 FACADE 예매 관리 시트 (비공개)
 *   - 공유용 시트: 🎭 FACADE 예매 현황 (공유용) — SHARED_SS_ID
 *   - syncSharedSheet() 가 원본 예매내역을 읽어 연락처(D열) 가운데 자리만
 *     ****로 가린 값으로 공유용 예매내역에 직접 기록합니다.
 *   - 예매 접수(reserve) 직후 자동 실행 + 원본 시트 수정·행 삭제는 설치형 트리거
 *     (onSheetEdit / onSheetChange)로 즉시 반영됩니다.
 *   - 최초 1회: 편집기에서 syncSharedSheet() → setupSharedSync() 실행
 *     (공유용 시트 접근 권한 승인 + 트리거 설치).
 * =====================================================================
 */

const SHEET_BOOKINGS = '예매내역';
const SHEET_STATS = '회차별집계';
const SHEET_CONFIG = '문구_이미지설정';
const TZ = 'Asia/Seoul';
const MAX_PER_PERSON = 10; // 1인 최대 예매 매수 (content.js 의 booking.maxPerPerson 과 맞춰 주세요)
const SHARED_SS_ID = '1Gxf4CHcCUP9m4Nix-NuIbi2ilRT0rcTbJYMiBrdhrPo'; // 🎭 FACADE 예매 현황 (공유용)

// 회차 정보 — content.js 의 sessions 와 같아야 해요 (시각을 바꾸면 여기도 고쳐 주세요)
const SESSIONS = [
  { no: 1, week: 'w1', weekLabel: '1주차', date: '2027-01-23', dow: '토', part: '오전', time: '11:00' },
  { no: 2, week: 'w1', weekLabel: '1주차', date: '2027-01-23', dow: '토', part: '오후', time: '14:30' },
  { no: 3, week: 'w1', weekLabel: '1주차', date: '2027-01-23', dow: '토', part: '저녁', time: '18:00' },
  { no: 4, week: 'w1', weekLabel: '1주차', date: '2027-01-24', dow: '일', part: '오전', time: '11:00' },
  { no: 5, week: 'w1', weekLabel: '1주차', date: '2027-01-24', dow: '일', part: '오후', time: '14:30' },
  { no: 6, week: 'w1', weekLabel: '1주차', date: '2027-01-24', dow: '일', part: '저녁', time: '18:00' },
  { no: 7, week: 'w2', weekLabel: '2주차', date: '2027-01-30', dow: '토', part: '오전', time: '11:00' },
  { no: 8, week: 'w2', weekLabel: '2주차', date: '2027-01-30', dow: '토', part: '오후', time: '14:30' },
  { no: 9, week: 'w2', weekLabel: '2주차', date: '2027-01-30', dow: '토', part: '저녁', time: '18:00' },
  { no: 10, week: 'w2', weekLabel: '2주차', date: '2027-01-31', dow: '일', part: '오전', time: '11:00' },
  { no: 11, week: 'w2', weekLabel: '2주차', date: '2027-01-31', dow: '일', part: '오후', time: '14:30' },
  { no: 12, week: 'w2', weekLabel: '2주차', date: '2027-01-31', dow: '일', part: '저녁', time: '18:00' }
];

const BOOKING_HEADERS = ['예매번호', '접수일시', '이름', '연락처', '회차번호', '선택회차', '매수', '초대배우', '메모', '상태'];

/* ------------------------------------------------------------------ */
/* 진입점                                                              */
/* ------------------------------------------------------------------ */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || 'ping');
    if (action === 'lookup') return json(lookup(p.name, p.phone));
    if (action === 'counts') return json(getCounts());
    if (action === 'config') return json(getConfig());
    return json({ ok: true, message: 'ticket api', sessions: SESSIONS.length, time: nowStr() });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  try {
    let data = {};
    try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
    catch (_) { data = (e && e.parameter) || {}; }
    const action = String(data.action || 'reserve');
    if (action === 'reserve') return json(reserve(data));
    return json({ ok: false, error: '알 수 없는 요청입니다.' });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

/* ------------------------------------------------------------------ */
/* 예매 접수                                                           */
/* ------------------------------------------------------------------ */
function reserve(data) {
  const out = { ok: false };
  if (String(data.company || '').trim() !== '') return { ok: false, error: '잘못된 요청입니다.' };

  const name = String(data.name || '').trim().slice(0, 40);
  const phoneRaw = String(data.phone || '').replace(/\D/g, '');
  const phone = formatPhone(phoneRaw);
  const actor = String(data.actor || '').trim().slice(0, 40);
  const memo = String(data.memo || '').trim().slice(0, 200);
  const sessionNo = Number(data.sessionNo);
  const people = Number(data.people);
  const sess = SESSIONS.filter(function (s) { return s.no === sessionNo; })[0];

  if (!name) return { ok: false, error: '이름을 입력해주세요.' };
  if (!/^010\d{8}$/.test(phoneRaw)) return { ok: false, error: '휴대폰 번호를 정확히 입력해주세요 (010-1234-5678).' };
  if (!actor) return { ok: false, error: '초대해준 배우를 선택해주세요.' };
  if (!sess) return { ok: false, error: '회차를 선택해주세요.' };
  if (!(people >= 1 && people <= MAX_PER_PERSON)) return { ok: false, error: '인원은 1명 이상 ' + MAX_PER_PERSON + '명 이하로 선택해주세요.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let result = null;
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureStructure(ss);
    const sh = ss.getSheetByName(SHEET_BOOKINGS);
    const last = sh.getLastRow();
    const rows = last >= 2 ? sh.getRange(2, 1, last - 1, BOOKING_HEADERS.length).getValues() : [];

    // 같은 이름·연락처로 이미 받은 예매 찾기 (취소 제외)
    const mine = rows.filter(function (r) {
      return String(r[2]).trim() === name && String(r[3]).replace(/\D/g, '') === phoneRaw && String(r[9] || '').indexOf('취소') < 0;
    });
    const sameSess = mine.filter(function (r) { return Number(r[4]) === sessionNo; });
    if (sameSess.length) {
      return { ok: false, dup: true, error: '이미 같은 회차로 예매 내역이 있어요.\n예매 내역을 확인해주세요.' };
    }
    if (mine.length && data.confirm !== true) {
      return { ok: false, needConfirm: true, error: '이미 같은 이름·연락처로 예매하셨어요.\n추가 예매가 필요하신가요?' };
    }

    // 예매번호: FCD-<행사 MMDD>-<순번 3자리>
    const mmdd = sess.date.slice(5, 7) + sess.date.slice(8, 10);
    const prefix = 'FCD-' + mmdd + '-';
    let seq = 0;
    rows.forEach(function (r) {
      const id = String(r[0] || '');
      if (id.indexOf(prefix) === 0) seq = Math.max(seq, Number(id.slice(prefix.length)) || 0);
    });
    seq = seq + 1;
    let bookingId = prefix + ('00' + seq).slice(-3);
    // 혹시 겹치면 한 칸씩 올림
    const ids = rows.map(function (r) { return String(r[0] || ''); });
    while (ids.indexOf(bookingId) >= 0) { seq += 1; bookingId = prefix + ('00' + seq).slice(-3); }

    const sessionLabel = sess.weekLabel + ' · ' + md(sess.date) + '(' + sess.dow + ') ' + sess.part + ' (' + sess.no + '회) · ' + sess.time;
    const now = nowStr();
    sh.appendRow([bookingId, now, name, phone, sessionNo, sessionLabel, people, actor, memo, '확정']);
    result = { ok: true, bookingId: bookingId, createdAt: now, sessionLabel: sessionLabel };
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
  // 예매가 저장됐으면 공유용 시트에도 즉시 같은 내용(연락처는 마스킹)으로 맞춥니다.
  // 동기화가 실패해도 예매 응답 자체는 그대로 돌려줍니다.
  if (result && result.ok) safeSyncSharedSheet();
  return result;
}

/* ------------------------------------------------------------------ */
/* 예매 내역 조회                                                      */
/* ------------------------------------------------------------------ */
function lookup(name, phone) {
  const nm = String(name || '').trim();
  const ph = String(phone || '').replace(/\D/g, '');
  if (!nm || !/^010\d{8}$/.test(ph)) return { ok: false, error: '이름과 휴대폰 번호를 정확히 입력해주세요.' };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_BOOKINGS);
  if (!sh) return { ok: true, list: [] };
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, list: [] };
  const rows = sh.getRange(2, 1, last - 1, BOOKING_HEADERS.length).getValues();
  const list = rows.filter(function (r) {
    return String(r[2]).trim() === nm && String(r[3]).replace(/\D/g, '') === ph;
  }).map(function (r) {
    return {
      bookingId: String(r[0] || ''), createdAt: dtStr(r[1]), name: r[2], sessionNo: Number(r[4]) || 0,
      sessionLabel: String(r[5] || ''), people: Number(r[6]) || 0, actor: String(r[7] || ''),
      memo: String(r[8] || ''), status: String(r[9] || '')
    };
  }).reverse();
  return { ok: true, list: list };
}

/* ------------------------------------------------------------------ */
/* 회차별 집계 (참고용 누적 매수 — 예매 페이지는 사용 예정 없음)       */
/* ------------------------------------------------------------------ */
function getCounts() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_BOOKINGS);
  const counts = {};
  SESSIONS.forEach(function (s) { counts[String(s.no)] = 0; });
  if (sh && sh.getLastRow() >= 2) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, BOOKING_HEADERS.length).getValues();
    rows.forEach(function (r) {
      const no = Number(r[4]);
      if (!no || String(r[9] || '').indexOf('취소') >= 0) return;
      counts[String(no)] = (counts[String(no)] || 0) + (Number(r[6]) || 0);
    });
  }
  return { ok: true, counts: counts };
}

/* ------------------------------------------------------------------ */
/* 문구·이미지 설정 (시트의 문구_이미지설정 탭 → key/value)             */
/* ------------------------------------------------------------------ */
function getConfig() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_CONFIG);
  const map = {};
  if (sh && sh.getLastRow() >= 2) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues();
    rows.forEach(function (r) {
      const key = String(r[1] || '').trim();
      let val = r[2];
      if (key && val !== '' && val !== null && val !== undefined) {
        if (val instanceof Date) val = Utilities.formatDate(val, TZ, 'yyyy-MM-dd HH:mm');
        map[key] = String(val);
      }
    });
  }
  return { ok: true, config: map };
}

/* ------------------------------------------------------------------ */
/* 시트 구조 자동 준비 (빈 시트에 처음 붙였을 때)                       */
/* ------------------------------------------------------------------ */
function ensureStructure(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(SHEET_BOOKINGS)) {
    const sh = ss.insertSheet(SHEET_BOOKINGS);
    sh.appendRow(BOOKING_HEADERS);
    sh.getRange(1, 1, 1, BOOKING_HEADERS.length).setFontWeight('bold').setBackground('#9B2226').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  if (!ss.getSheetByName(SHEET_STATS)) {
    const sh = ss.insertSheet(SHEET_STATS);
    buildStatsSheet(sh);
  }
  if (!ss.getSheetByName(SHEET_CONFIG)) {
    const sh = ss.insertSheet(SHEET_CONFIG);
    sh.appendRow(['항목', '키', '현재값', '설명']);
    sh.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#B08D3C').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    [
      ['공연명', 'performance.title', '뮤지컬 ⟨FACADE⟩', 'H1 제목'],
      ['공연 기간', 'performance.period', '2027. 1. 23(토)~24(일) · 1. 30(토)~31(일) (총 12회차)', '공연 정보 표'],
      ['공연 시간', 'performance.hours', '토·일 각 3회 | 오전 11:00 / 오후 14:30 / 저녁 18:00', '공연 정보 표'],
      ['예매 버튼 문구', 'booking.openLabel', '예매하기', '하단 빨간 버튼']
    ].forEach(function (r) { sh.appendRow(r); });
  }
}

function buildStatsSheet(sh) {
  sh.clear();
  sh.appendRow(['회차번호', '주차', '날짜', '요일', '구분', '시각', '예매 건수', '예매 매수']);
  const head = sh.getRange(1, 1, 1, 8);
  head.setFontWeight('bold').setBackground('#9B2226').setFontColor('#ffffff');
  function writeSessionRow(r, s) {
    sh.getRange(r, 1, 1, 6).setValues([[s.no + '회차', s.weekLabel, s.date, s.dow, s.part, s.time]]);
    sh.getRange(r, 7).setFormula('=COUNTIFS(예매내역!$E$2:$E, ' + s.no + ', 예매내역!$J$2:$J, "<>*취소*")');
    sh.getRange(r, 8).setFormula('=SUMIFS(예매내역!$G$2:$G, 예매내역!$E$2:$E, ' + s.no + ', 예매내역!$J$2:$J, "<>*취소*")');
  }
  let r = 2;
  SESSIONS.slice(0, 6).forEach(function (s) { writeSessionRow(r, s); r++; });
  sh.getRange(r, 1, 1, 8).setValues([['1주차 소계', '', '', '', '', '', '=SUM(G2:G7)', '=SUM(H2:H7)']]).setFontWeight('bold').setBackground('#fdf7ea');
  r += 1;
  const start2 = r;
  SESSIONS.slice(6).forEach(function (s) { writeSessionRow(r, s); r++; });
  sh.getRange(r, 1, 1, 8).setValues([['2주차 소계', '', '', '', '', '', '=SUM(G' + start2 + ':G' + (r - 1) + ')', '=SUM(H' + start2 + ':H' + (r - 1) + ')']]).setFontWeight('bold').setBackground('#fdf7ea');
  r += 1;
  sh.getRange(r, 1, 1, 8).setValues([['총합계', '', '', '', '', '', '=G' + (start2 - 1) + '+G' + (r - 1), '=H' + (start2 - 1) + '+H' + (r - 1)]]).setFontWeight('bold').setBackground('#fdf7ea');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, 8);
}

/** 편집기에서 한 번 실행해도 됩니다 (필요한 탭이 없으면 만듦) */
function setupSheet() { ensureStructure(); }

/* ------------------------------------------------------------------ */
/* 공유용 시트 실시간 동기화 (IMPORTRANGE 대체)                         */
/* ------------------------------------------------------------------ */
/**
 * 원본 예매내역(헤더 + 전체 행)을 공유용 시트 예매내역에 그대로 기록합니다.
 * - 연락처(D열)는 가운데 자리를 ****로 가린 값만 기록 (원본 번호는 절대 기록하지 않음)
 * - 공유용 예매내역의 이전 행(row 2~)은 모두 지우고 다시 씁니다. (추가·수정·취소·삭제 모두 그대로 반영)
 * - 1행 헤더는 값만 덮어쓰므로 서식·고정·필터는 그대로 유지됩니다.
 * - 공유용 회차별집계 · 배우별모객집계는 이 예매내역을 수식으로 참조하므로 즉시 다시 계산됩니다.
 */
function syncSharedSheet() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const src = SpreadsheetApp.getActiveSpreadsheet();
    const srcSh = src.getSheetByName(SHEET_BOOKINGS);
    if (!srcSh) throw new Error('원본 시트에 예매내역 탭이 없습니다.');
    const dst = SpreadsheetApp.openById(SHARED_SS_ID);
    const dstSh = dst.getSheetByName(SHEET_BOOKINGS);
    if (!dstSh) throw new Error('공유용 시트에 예매내역 탭이 없습니다.');

    const width = BOOKING_HEADERS.length;
    const srcTz = src.getSpreadsheetTimeZone() || TZ;
    const headers = srcSh.getRange(1, 1, 1, width).getValues()[0];
    const last = srcSh.getLastRow();
    const srcRows = last >= 2 ? srcSh.getRange(2, 1, last - 1, width).getValues() : [];

    const out = srcRows.map(function (r) {
      const row = r.slice();
      for (let c = 0; c < width; c++) {
        if (row[c] instanceof Date) {
          // 공유용 시트 시간대와 상관없이 원본과 같은 날짜·시각으로 보이도록
          // Date 대신 원본 시트의 날짜 직렬값(serial)으로 기록합니다.
          row[c] = dateToSerial(row[c], srcTz);
        } else if (c === 1 && typeof row[c] === 'string') {
          const serial = wallToSerial(row[c]);
          if (serial !== null) row[c] = serial;
        }
      }
      row[3] = maskPhone(row[3]); // D열 연락처
      return row;
    });

    const dstLast = dstSh.getLastRow();
    if (dstLast >= 2) dstSh.getRange(2, 1, dstLast - 1, width).clearContent();
    dstSh.getRange(1, 1, 1, width).setValues([headers]);
    if (out.length) dstSh.getRange(2, 1, out.length, width).setValues(out);
    const dbgB = srcRows[0] ? srcRows[0][1] : null;
    console.log('DEBUG srcTz=' + srcTz + ' dstTz=' + dst.getSpreadsheetTimeZone() + ' type=' + Object.prototype.toString.call(dbgB) + ' inst=' + (dbgB instanceof Date) + ' val=' + dbgB + ' fmtEtc=' + (dbgB instanceof Date ? Utilities.formatDate(dbgB, 'Etc/GMT', 'yyyy-MM-dd HH:mm:ss') : 'n/a') + ' fmtSrc=' + (dbgB instanceof Date ? Utilities.formatDate(dbgB, srcTz, 'yyyy-MM-dd HH:mm:ss') : 'n/a') + ' outB=' + (out.length ? out[0][1] : 'none'));
    return { ok: true, count: out.length, syncedAt: nowStr() };
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/** syncSharedSheet 를 실행하되, 실패해도 호출한 쪽(예매 접수 등)은 깨지지 않게 합니다. */
function safeSyncSharedSheet() {
  try {
    return syncSharedSheet();
  } catch (err) {
    console.error('syncSharedSheet 실패: ' + (err && err.stack ? err.stack : err));
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/**
 * 연락처 마스킹: 앞자리(010 등)와 끝 4자리만 남기고 가운데는 ****
 *   010-7177-0489 → 010-****-0489 / 01071770489 → 010-****-0489
 *   예상 밖의 형식은 번호를 전혀 남기지 않고 ***-****-*** 로 가립니다.
 */
function maskPhone(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  const d = s.replace(/\D/g, '');
  if (d.length < 8 || d.charAt(0) !== '0') return '***-****-***';
  const head = d.indexOf('02') === 0 ? '02' : d.slice(0, 3);
  return head + '-****-' + d.slice(-4);
}

/* ------------------------------------------------------------------ */
/* 원본 시트 수동 수정·행 삭제 → 공유용 시트 즉시 반영 (설치형 트리거)   */
/* ------------------------------------------------------------------ */
/** 설치형 onEdit 트리거: 원본 예매내역 탭을 고치면 공유용도 바로 맞춥니다. */
function onSheetEdit(e) {
  if (!e || !e.range) return;
  try {
    if (e.range.getSheet().getName() !== SHEET_BOOKINGS) return;
  } catch (_) {}
  safeSyncSharedSheet();
}

/** 설치형 onChange 트리거: 행 삽입·삭제·복사 등 구조 변경도 공유용에 바로 맞춥니다. */
function onSheetChange(e) {
  safeSyncSharedSheet();
}

/** 편집기에서 한 번 실행: 동기화용 설치형 트리거 2개(onEdit/onChange)를 설치합니다. */
function setupSharedSync() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const has = { onSheetEdit: false, onSheetChange: false };
  ScriptApp.getProjectTriggers().forEach(function (t) {
    const fn = t.getHandlerFunction();
    if (Object.prototype.hasOwnProperty.call(has, fn)) has[fn] = true;
  });
  if (!has.onSheetEdit) ScriptApp.newTrigger('onSheetEdit').forSpreadsheet(ss).onEdit().create();
  if (!has.onSheetChange) ScriptApp.newTrigger('onSheetChange').forSpreadsheet(ss).onChange().create();
  return { installed: true, edit: true, change: true };
}

/** 원본 시트 메뉴: 수동으로 한 번 더 동기화하고 싶을 때 */
function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('🎭 FACADE 공유 동기화')
      .addItem('공유용 시트 지금 동기화', 'menuSyncShared')
      .addToUi();
  } catch (_) {}
}

function menuSyncShared() {
  const r = safeSyncSharedSheet();
  try {
    SpreadsheetApp.getUi().alert(r && r.ok
      ? '공유용 시트를 동기화했습니다. (' + r.count + '건 · ' + r.syncedAt + ')'
      : '동기화 실패: ' + ((r && r.error) || '알 수 없는 오류'));
  } catch (_) {}
}

/* ------------------------------------------------------------------ */
/* 도우미                                                              */
/* ------------------------------------------------------------------ */
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function formatPhone(d) {
  d = String(d || '').replace(/\D/g, '').slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
  if (d.length < 11) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
}
function md(date) { return Number(String(date).slice(5, 7)) + '/' + Number(String(date).slice(8, 10)); }
/** Date → 구글 시트 날짜 직렬값 (시트 시간대 기준 표시 그대로) */
function dateToSerial(d, tz) {
  const s = Utilities.formatDate(d, tz || TZ, 'yyyy-MM-dd HH:mm:ss');
  const serial = wallToSerial(s);
  return serial === null ? s : serial;
}
/** 'yyyy-MM-dd HH:mm(:ss)' 글자 → 시트 날짜 직렬값 (날짜가 아니면 null) */
function wallToSerial(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0));
  return (ms - Date.UTC(1899, 11, 30)) / 86400000;
}
function nowStr() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function dtStr(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss');
  return String(v);
}
