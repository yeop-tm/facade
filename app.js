/* =====================================================================
   공연 예매 페이지 — 동작 스크립트 (app.js)
   글씨·이미지·회차·캐스팅 데이터는 모두 content.js (window.SITE_CONFIG) 에서 읽습니다.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------------- 공통 도우미 ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* 공연 정보 문구(시트·content.js)용 안전한 리치 텍스트.
     전부 이스케이프한 뒤 아래 표기만 실제 서식으로 되살린다 — 나머지 HTML(<script>, <img onclick> 등)은 글자 그대로 표시됨.
       · 굵게: <b>…</b> / <strong>…</strong> / **…**
       · 줄바꿈: <br> · <br/> · <br /> · 셀 안 Alt+Enter(실제 줄바꿈) · \\n 두 글자 */
  const RICH_TAG_RE = /&lt;(\/?)\s*(b|strong)\s*&gt;|&lt;(br)\s*\/?\s*&gt;/gi;
  function richText(s) {
    let t = esc(s).replace(/\r\n?/g, "\n").replace(/\\n/g, "\n");
    t = t.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
    t = t.replace(RICH_TAG_RE, (m, slash, tag, br) => (br ? "<br>" : "<" + slash + tag.toLowerCase() + ">"));
    return t.replace(/\n/g, "<br>");
  }

  window.SITE_CONFIG = window.SITE_CONFIG || {};
  const SOURCE_CFG = window.SITE_CONFIG;
  let CFG = normalize(SOURCE_CFG);

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function normalize(src) {
    const c = clone(src || {});
    c.site = Object.assign({ title: "공연 예매", shareTitle: "공연 예매", shareDescription: "", kakaoJsKey: "" }, c.site || {});
    c.hero = Object.assign({ slides: [], size: [1200, 1697], shareImage: "", shareSize: [1200, 1200] }, c.hero || {});
    c.performance = Object.assign({ eyebrow: "", title: "", byline: "", rows: [], notice: "" }, c.performance || {});
    c.noticeHtml = c.noticeHtml || "";
    c.notesHtml = c.notesHtml || "";
    c.detail = Object.assign({ images: [], size: [1200, 3938] }, c.detail || {});
    if (!Array.isArray(c.detail.images)) c.detail.images = [];
    c.detail.images = c.detail.images.map((x) => (typeof x === "string" ? { src: x, alt: "" } : x));
    c.weeks = Array.isArray(c.weeks) ? c.weeks : [];
    c.sessions = (Array.isArray(c.sessions) ? c.sessions : []).map((s) => Object.assign({ closed: false }, s)).sort((a, b) => Number(a.no) - Number(b.no));
    c.cardCastRoles = Array.isArray(c.cardCastRoles) ? c.cardCastRoles : [];
    c.castBoards = Array.isArray(c.castBoards) ? c.castBoards : [];
    c.castRoles = Array.isArray(c.castRoles) ? c.castRoles : [];
    c.castTable = c.castTable || {};
    c.ensemble = c.ensemble || {};
    c.actorPhotos = c.actorPhotos || {};
    c.booking = Object.assign({
      enabled: true, openLabel: "예매하기", closedLabel: "예매 마감", manageLabel: "예매 내역 확인",
      scriptUrl: "", demoMode: true, maxPerPerson: 10, privacyNote: "", agreeText: "위 개인정보 수집·이용에 동의합니다",
      doneNoticeHtml: "", doneFooter: "", demoNotice: "",
      closed: false, closedMessage: "예매가 아직 시작되지 않았거나 마감되었습니다."
    }, c.booking || {});
    return c;
  }

  /* ---------------- 예매 잠금(마감) 여부 ----------------
     content.js 의 booking.closed (true/false) 와 시트의 booking.closed (ON/OFF 등 문자열) 모두 대응.
     ON·TRUE·Y·1·예·마감·닫힘 → 잠김 / OFF·FALSE·N·0·아니오·오픈·열림·빈값 → 예매 열림 */
  const BOOKING_CLOSED_WORDS = ["true", "on", "y", "yes", "1", "예", "마감", "닫힘"];
  function parseBookingClosed(v) {
    if (v === true) return true;
    if (v === false || v === null || v === undefined) return false;
    const s = String(v).trim().toLowerCase();
    if (!s) return false;
    return BOOKING_CLOSED_WORDS.indexOf(s) >= 0;
  }
  function isBookingClosed() { return parseBookingClosed(CFG.booking && CFG.booking.closed); }

  const weekById = (id) => CFG.weeks.find((w) => w.id === id);
  const weekLabel = (id) => { const w = weekById(id); return w ? w.label : ""; };
  const sessByNo = (no) => CFG.sessions.find((s) => Number(s.no) === Number(no));
  function sessionsOfDate(date) { return CFG.sessions.filter((s) => s.date === date); }
  const mdOf = (date) => { const p = String(date || "").split("-"); return p.length === 3 ? `${Number(p[1])}/${Number(p[2])}` : String(date || ""); };
  const dateLabel = (s) => `${mdOf(s.date)}(${s.dow || ""})`;
  const chipLabel = (s) => `${dateLabel(s)} ${s.part} (${s.no}회)`;
  const sessLabel = (no) => { const s = sessByNo(no); if (!s) return ""; return `${weekLabel(s.week)} · ${dateLabel(s)} ${s.part} (${s.no}회) · ${s.time}`; };
  const shortSessLabel = (no) => { const s = sessByNo(no); return s ? `${dateLabel(s)} ${s.part} (${s.no}회)` : ""; };
  const castOf = (roleKr, no) => { const arr = CFG.castTable[roleKr]; return Array.isArray(arr) ? arr[Number(no) - 1] : undefined; };
  function mainCastLine(s) {
    return CFG.cardCastRoles.map((r) => { const n = castOf(r, s.no); return n ? `${r} ${n}` : ""; }).filter(Boolean).join(" · ");
  }
  function allActors() {
    const seen = new Set();
    Object.values(CFG.castTable).forEach((arr) => (arr || []).forEach((n) => n && seen.add(n)));
    Object.values(CFG.ensemble).forEach((arr) => (arr || []).forEach((n) => n && seen.add(n)));
    return Array.from(seen);
  }
  /* 사진이 없는 배우용 자리 이미지 — 주변 배우 사진처럼 차분한 검정·남색 톤(빨간 바탕 금지) */
  function avatarFallback(name) {
    const p = ["#131824", "#1d2436", "#c9ced8"];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient></defs><rect width="600" height="800" fill="url(#p)"/><circle cx="300" cy="300" r="118" fill="#0b0e16" opacity=".6"/><path d="M96 800 C96 600 190 500 300 500 C410 500 504 600 504 800 Z" fill="#0b0e16" opacity=".6"/><text x="300" y="360" text-anchor="middle" fill="${p[2]}" opacity=".85" font-family="Georgia,serif" font-weight="700" font-size="150">${esc(String(name)[0] || "?")}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function actorPhotoRaw(name, kind) {
    const ap = CFG.actorPhotos || {};
    const g = ap[kind === "ensemble" ? "ensemble" : "lead"];
    if (g && typeof g === "object" && g[name]) return g[name];
    if (typeof ap[name] === "string" && ap[name]) return ap[name]; // 예전 { 이름: 경로 } 형식 호환
    return "";
  }
  const photoOf = (name, kind) => actorPhotoRaw(name, kind) || avatarFallback(name);
  /* 비콘스필드 배역은 주연(하얀옷)이 아니라 앙상블(검은옷) 사진을 쓴다 */
  const ENSEMBLE_PHOTO_ROLES = ["비콘스필드", "beaconsfield"];
  function rolePhotoKind(role, kind) {
    if (kind === "ensemble") return "ensemble";
    const r = String(role || "").trim();
    return ENSEMBLE_PHOTO_ROLES.indexOf(r) >= 0 || ENSEMBLE_PHOTO_ROLES.indexOf(r.toLowerCase()) >= 0 ? "ensemble" : "lead";
  }

  /* ---------------- 카톡 공유 SDK 키 ---------------- */
  function ensureKakaoSdk() {
    if (!CFG.site.kakaoJsKey || window.Kakao) return;
    const s = document.createElement("script");
    s.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js";
    s.defer = true; document.head.appendChild(s);
  }

  /* ---------------- 토스트 · 다이얼로그 공통 ---------------- */
  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("on"));
    setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 300); }, 1800);
  }
  function setupDialog(el, label, onEsc) {
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", label);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); onEsc(); return; }
      if (e.key !== "Tab") return;
      const f = $$('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])', el).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    const t = el.querySelector("h2"); if (t) { t.setAttribute("tabindex", "-1"); setTimeout(() => t.focus(), 0); }
  }
  function askAddConfirm(msg) {
    return new Promise((resolve) => {
      const prev = document.activeElement;
      const ov = document.createElement("div"); ov.className = "confirm-ov";
      ov.innerHTML = `<div class="confirm-box"><p>${esc(msg)}</p><div class="confirm-btns"><button class="c-no">아니오</button><button class="c-yes">네</button></div></div>`;
      document.body.appendChild(ov);
      const done = (v) => { ov.remove(); if (prev && prev.focus) prev.focus(); resolve(v); };
      setupDialog(ov, "확인", () => done(false));
      setTimeout(() => { const b = ov.querySelector(".c-no"); if (b) b.focus(); }, 0);
      ov.querySelector(".c-no").onclick = () => done(false);
      ov.querySelector(".c-yes").onclick = () => done(true);
    });
  }
  function infoPopup(msg) {
    return new Promise((resolve) => {
      const prev = document.activeElement;
      const ov = document.createElement("div"); ov.className = "confirm-ov";
      ov.innerHTML = `<div class="confirm-box"><p>${esc(msg)}</p><div class="confirm-btns"><button class="c-ok">확인</button></div></div>`;
      document.body.appendChild(ov);
      const done = () => { ov.remove(); if (prev && prev.focus) prev.focus(); resolve(); };
      setupDialog(ov, "안내", done);
      setTimeout(() => { const b = ov.querySelector(".c-ok"); if (b) b.focus(); }, 0);
      ov.querySelector(".c-ok").onclick = done;
    });
  }

  /* ---------------- 예매 잠금(마감) 안내 모달 ----------------
     시트 booking.closed 가 ON 일 때 예매하기를 누르면 예매 폼 대신 보여 줍니다. */
  function showBookingClosedNotice() {
    const prev = document.activeElement;
    const msg = String((CFG.booking && CFG.booking.closedMessage) || "예매가 아직 시작되지 않았거나 마감되었습니다.");
    const ov = document.createElement("div"); ov.className = "closed-ov";
    ov.innerHTML = `<div class="closed-box">
      <div class="closed-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/></svg></div>
      <p class="closed-kicker">FACADE</p>
      <h2 class="closed-title">예매 안내</h2>
      <p class="closed-msg">${esc(msg)}</p>
      <button type="button" class="closed-ok">확인</button>
    </div>`;
    document.body.appendChild(ov);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    let closed = false;
    const done = () => {
      if (closed) return; closed = true;
      document.body.style.overflow = prevOverflow;
      ov.remove();
      if (prev && prev.focus) { try { prev.focus({ preventScroll: true }); } catch (_) {} }
    };
    setupDialog(ov, "예매 안내", done);
    ov.addEventListener("click", (e) => { if (e.target === ov) done(); });
    const ok = ov.querySelector(".closed-ok");
    ok.onclick = done;
    setTimeout(() => { try { ok.focus(); } catch (_) {} }, 0);
  }

  /* ---------------- 상단 포스터 슬라이드 ---------------- */
  function renderPoster() {
    const p = $("#poster"); if (!p) return;
    const slides = (CFG.hero.slides || []).filter((x) => x && x.src);
    if (!slides.length) {
      p.classList.add("empty");
      p.innerHTML = `<div class="ph"><div class="mask">🎭</div><div class="lat">Poster</div><small>포스터 이미지가 들어갈 자리</small></div>`;
      return;
    }
    p.classList.remove("empty");
    const size = CFG.hero.size || [1200, 1697];
    const ratio = `aspect-ratio:${Number(size[0]) || 1200}/${Number(size[1]) || 1697}`;
    const many = slides.length > 1;
    p.innerHTML = `<div class="track" style="${ratio}"${many ? ' role="region" aria-roledescription="carousel" aria-label="상단 이미지"' : ""}>` +
      slides.map((x, i) => `<div class="slide"><img src="${esc(x.src)}" alt="${esc(x.alt || "")}" draggable="false" decoding="async"${i === 0 ? ' fetchpriority="high"' : ' fetchpriority="low"'}></div>`).join("") +
      `</div>` + (many ? `<div class="dots"><span class="count" aria-hidden="true">1 / ${slides.length}</span>${slides.map((x, i) => `<button type="button" class="dot${i === 0 ? " on" : ""}" data-pdot="${i}" aria-label="${i + 1} / ${slides.length} 이미지 보기"></button>`).join("")}</div>` : "");
    if (!many) return;
    const track = p.querySelector(".track"), dots = $$(".dot", p), countEl = p.querySelector(".count");
    let cur = -1, raf = 0;
    const setCur = (i) => { if (i === cur) return; cur = i; dots.forEach((d, k) => d.classList.toggle("on", k === i)); if (countEl) countEl.textContent = `${i + 1} / ${slides.length}`; };
    track.addEventListener("scroll", () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; setCur(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))); });
    }, { passive: true });
    dots.forEach((d) => { d.onclick = () => track.scrollTo({ left: track.clientWidth * Number(d.dataset.pdot), behavior: "smooth" }); });
    setCur(0);
    let touched = false;
    ["pointerdown", "touchstart", "wheel"].forEach((ev) => track.addEventListener(ev, () => { touched = true; p.classList.remove("peek"); }, { passive: true, once: true }));
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const imgs = $$("img", track).slice(0, 2);
    const ready = () => imgs.every((im) => im.complete && im.naturalWidth > 0);
    const t0 = Date.now();
    const tryPeek = () => {
      if (touched || track.scrollLeft > 2) return;
      if (!ready()) { if (Date.now() - t0 < 4000) setTimeout(tryPeek, 200); return; }
      setTimeout(() => {
        if (touched || track.scrollLeft > 2) return;
        p.classList.add("peek"); setTimeout(() => p.classList.remove("peek"), 1600);
      }, 600);
    };
    tryPeek();
  }

  /* ---------------- 제목 · 개요 · 안내 배너 ---------------- */
  function renderHead() {
    const p = CFG.performance || {};
    document.title = CFG.site.title || "공연 예매";
    const ogT = document.querySelector('meta[property="og:title"]'); if (ogT) ogT.setAttribute("content", CFG.site.shareTitle || CFG.site.title || "");
    const ogD = document.querySelector('meta[property="og:description"]'); if (ogD) ogD.setAttribute("content", CFG.site.shareDescription || "");
    if (CFG.hero.shareImage) {
      const abs = new URL(CFG.hero.shareImage, location.href).href;
      const ogI = document.querySelector('meta[property="og:image"]'); if (ogI) ogI.setAttribute("content", abs);
    }
    $("#head").innerHTML = `<p class="eyebrow">${richText(p.eyebrow || "")}</p><h1>${richText(p.title || "")}</h1><p class="by">${richText(p.byline || "")}</p>`;
    $("#info").innerHTML = (p.rows || []).map((r) => `<div class="irow"><span class="k">${esc(r.label || "")}</span><span class="v">${richText(r.value || "")}</span></div>`).join("");
    $("#notice").innerHTML = p.notice || "";
    $("#notice").style.display = p.notice ? "" : "none";
  }

  /* ---------------- 탭 · 스크롤 스파이 ---------------- */
  const TABS = [
    { id: "notice", label: "공지사항", en: "NOTICE" }, { id: "detail", label: "공연 안내", en: "ABOUT" }, { id: "notes", label: "유의사항", en: "BEFORE THE SHOW" },
    { id: "fullcast", label: "상세 캐스팅", en: "CAST BY SESSION" }, { id: "cast", label: "캐스팅", en: "CASTING BOARD" }
  ];
  /* 섹션 소제목 — 한글 제목 오른쪽에 같은 골드 영문 라벨(eyebrow)을 한 줄로 나란히 붙입니다 */
  const secHeadHtml = (t) => `<h2 class="sec-head"><span class="sec-kr">${esc((t && t.label) || "")}</span><span class="sec-en">${esc((t && t.en) || "")}</span></h2>`;
  let activeTab = "notice";
  let _spyHold = null;
  let spyBound = false;

  function markChips() {
    const t = $("#tabs"); if (!t) return;
    $$("#tabs .tab").forEach((b) => {
      const on = b.dataset.tab === activeTab;
      b.classList.toggle("on", on);
      if (on) {
        b.setAttribute("aria-current", "true");
        if (t.scrollWidth > t.clientWidth) {
          const L = b.offsetLeft, R = L + b.offsetWidth;
          if (L < t.scrollLeft + 16 || R > t.scrollLeft + t.clientWidth - 16) t.scrollTo({ left: Math.max(0, L - (t.clientWidth - b.offsetWidth) / 2), behavior: "smooth" });
        }
      } else b.removeAttribute("aria-current");
    });
  }
  function holdSpy() { clearTimeout(_spyHold); _spyHold = setTimeout(() => { _spyHold = null; }, 250); }
  function onScrollSpy() {
    if (_spyHold) { holdSpy(); return; }
    requestAnimationFrame(() => {
      const bar = $("#tabs"); const barH = bar ? bar.offsetHeight : 56;
      let cur = TABS[0].id;
      for (const x of TABS) { const s = document.getElementById("sec-" + x.id); if (s && (s.getBoundingClientRect().top - barH - 10) <= 0) cur = x.id; }
      const de = document.documentElement;
      if ((window.innerHeight + (window.scrollY || de.scrollTop || 0)) >= de.scrollHeight - 4) cur = TABS[TABS.length - 1].id;
      if (cur !== activeTab) { activeTab = cur; markChips(); }
    });
  }

  /* ---------------- 공연 안내 (시놉시스) ---------------- */
  function detailPaneHtml() {
    const d = CFG.detail || {};
    const synopsis = String(d.synopsis || "").replace(/\r\n?/g, "\n").replace(/\\n/g, "\n").trim();
    const synHtml = synopsis
      ? synopsis.split(/\n{2,}/).map((p) => `<p>${richText(p)}</p>`).join("")
      : `<p class="ab-empty">시놉시스 준비 중입니다.</p>`;
    const imgs = (d.images || []).filter((x) => x && x.src);
    const extra = imgs.length
      ? `<div class="ab-extra">${imgs.map((x) => `<img class="info-img" src="${esc(x.src)}" alt="${esc(x.alt || "공연 안내")}" loading="lazy" decoding="async">`).join("")}</div>`
      : "";
    return `<div class="ab">
      <section class="ab-card ab-dark">
        <p class="ab-eyebrow">SYNOPSIS</p>
        <h3 class="ab-title">공연 소개</h3>
        <div class="ab-synopsis">${synHtml}</div>
      </section>
      ${extra}
    </div>`;
  }

  // 시트 설정(detail.synopsis)이 바뀌면 이미 그려진 공연 안내 섹션만 다시 그림
  function refreshDetailPane() {
    const sec = document.getElementById("sec-detail");
    if (!sec) return;
    const tab = TABS.find((x) => x.id === "detail");
    sec.innerHTML = `${secHeadHtml(tab || { label: "공연 안내", en: "ABOUT" })}${detailPaneHtml()}`;
    sec.querySelectorAll('img[loading="lazy"]').forEach((im) => { im.loading = "eager"; });
  }

  /* ---------------- 유의사항 (테두리 없는 목록) ---------------- */
  // content.js notesHtml(편집기에서 수정) 목록 끝에 '관람 전 안내'의 마지막 항목(조명·음향)을 덧붙입니다.
  // notesHtml 안에 같은 문구가 이미 있으면 두 번 넣지 않습니다.
  const NOTES_EXTRA_TEXT = "조명·음향 효과가 포함되어 있으니 관람에 참고해 주시기 바랍니다.";
  const NOTES_EXTRA_LI = `<li><b>조명·음향 효과</b>가 포함되어 있으니 관람에 참고해 주시기 바랍니다.</li>`;
  function notesPaneHtml() {
    const base = String(CFG.notesHtml || "").trim();
    if (!base) return `<div class="detail" style="padding:0"><div class="ph">유의사항이 들어갈 자리예요.</div></div>`;
    const plain = base.replace(/<[^>]*>/g, "");
    if (plain.includes(NOTES_EXTRA_TEXT)) return base;
    if (/<\/ul>\s*$/i.test(base)) return base.replace(/<\/ul>\s*$/i, `  ${NOTES_EXTRA_LI}\n</ul>`);
    return `${base}\n<ul class="blt">${NOTES_EXTRA_LI}</ul>`;
  }

  function paneHtml(id) {
    if (id === "notice") return CFG.noticeHtml || `<div class="detail" style="padding:0"><div class="ph">공지사항이 들어갈 자리예요.</div></div>`;
    if (id === "notes") return notesPaneHtml();
    if (id === "detail") return detailPaneHtml();
    if (id === "cast") return `<div id="castbody"></div>`;
    if (id === "fullcast") return `<div class="fc" id="fullcast"></div>`;
    return "";
  }

  function renderTabs() {
    const t = $("#tabs");
    t.innerHTML = TABS.map((x) => `<button class="tab" role="tab" data-tab="${x.id}">${x.label}</button>`).join("");
    $("#tabpanes").innerHTML = TABS.map((x) => `<section class="pane" id="sec-${x.id}" role="tabpanel">${secHeadHtml(x)}${paneHtml(x.id)}</section>`).join("");
    t.querySelectorAll("[data-tab]").forEach((b) => {
      b.onclick = () => {
        const sec = document.getElementById("sec-" + b.dataset.tab);
        activeTab = b.dataset.tab; markChips(); holdSpy();
        if (sec) sec.querySelectorAll('img[loading="lazy"]').forEach((im) => { im.loading = "eager"; });
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    activeTab = "notice";
    markChips();
    if (!spyBound) { window.addEventListener("scroll", onScrollSpy, { passive: true }); spyBound = true; }
    // 각 탭 내용 그리기
    renderCastPane();
    buildFullcast();
  }

  /* ---------------- 캐스팅 보드 : 프로 CASTING SCHEDULE 2표 — 세로=일정(날짜·요일·시간), 가로=배역 ---------------- */
  // 표 1(주연 5배역) / 표 2(조연·단역 6배역, 앙상블 제외) — 값은 content.js castTable 에서 회차 번호(1~12) 순서로 읽습니다.
  const CAST_SCHED_MAIN = ["지킬", "엠마", "루시", "댄버스", "어터슨"];
  const CAST_SCHED_SUB = ["스트라이드", "주교", "글로솝", "아치발드", "비콘스필드", "새비지"];
  /* 긴 배역명은 좁은 폭에서만 이름 중간이 아니라 보기 좋은 자리에서 두 줄로 나뉘게 */
  const CAST_HDR_WBR = { "스트라이드": "스트라<wbr>이드", "비콘스필드": "비콘스<wbr>필드", "아치발드": "아치<wbr>발드" };
  /* 화면 표시용 배역 이름 — content.js castTable 키("스트라이드"·"주교"·"비콘스필드")는 그대로 두고 표시 라벨만 바꿉니다 */
  const ROLE_DISPLAY = { "스트라이드": "스트라이드/스파이더", "주교": "주교/사제", "비콘스필드": "비콘스필드/귀니" };   // 배우 상세 모달 (상단 라벨 · 출연 회차 행)
  const ROLE_CARD_LABEL = { "주교": "주교/사제" };                                     // 상세 캐스팅 기본 카드 (스트라이드는 그대로)
  const ROLE_HDR_HTML = { "주교": "<span class=\"cb-hwide\">주교/사제</span><span class=\"cb-hnarrow\">주교<br>/사제</span>" };
  const roleDisplayText = (kr) => ROLE_DISPLAY[kr] || kr;
  const roleCardLabel = (kr) => ROLE_CARD_LABEL[kr] || kr;
  const cbDowClass = (dow) => (dow === "토" ? "sat" : dow === "일" ? "sun" : "day");

  function castSchedTableHtml(roles, kind, label) {
    const list = CFG.sessions;
    if (!list.length) return "";
    // 날짜별 3회차 묶음 — 날짜·요일 셀은 rowspan=3 으로 세로 병합
    const groups = [];
    list.forEach((s) => {
      const last = groups[groups.length - 1];
      if (last && last.date === s.date) last.items.push(s);
      else groups.push({ date: s.date, dow: s.dow || "", week: s.week, items: [s] });
    });
    const head = roles.map((r) => `<th scope="col" class="cb-hrole">${ROLE_HDR_HTML[r] || CAST_HDR_WBR[r] || esc(r)}</th>`).join("");
    const cols = `<colgroup><col class="cb-col-date" /><col class="cb-col-dow" /><col class="cb-col-time" />${roles.map(() => "<col />").join("")}</colgroup>`;
    let rows = "";
    groups.forEach((g, gi) => {
      const n = g.items.length, dowCls = cbDowClass(g.dow), lastGroup = gi === groups.length - 1;
      const weekBreak = gi > 0 && g.week !== groups[gi - 1].week;
      g.items.forEach((s, si) => {
        const rc = [
          "cb-srow", si === 0 ? "cb-dayfirst" : "cb-daynext", si === n - 1 ? "cb-daylast" : "",
          lastGroup ? "cb-lastgrp" : "", weekBreak && si === 0 ? "cb-weekbreak" : "", s.closed ? "cb-closed" : ""
        ].filter(Boolean).join(" ");
        let tds = "";
        if (si === 0) {
          tds += `<td rowspan="${n}" class="cb-date ${dowCls}">${esc(mdOf(g.date))}</td>`;
          tds += `<td rowspan="${n}" class="cb-dow ${dowCls}">${esc(g.dow)}</td>`;
        }
        tds += `<td class="cb-time">${esc(s.time || "")}</td>`;
        tds += roles.map((r) => {
          const name = castOf(r, Number(s.no));
          return `<td class="cb-name">${name ? esc(name) : `<span class="cb-none">—</span>`}</td>`;
        }).join("");
        rows += `<tr class="${rc}">${tds}</tr>`;
      });
    });
    return `<table class="cb-table cb-${kind}">
          <caption class="hp">${esc(label)} — 세로 일정(날짜·요일·시간), 가로 배역</caption>
          ${cols}
          <thead><tr><th scope="col" colspan="3" class="cb-hsch">일정</th>${head}</tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
  }

  function castMatrixHtml() {
    const block = (kind, kicker, title, roles) => `<section class="cb-block cb-block-${kind}" aria-label="${esc(title)} 캐스팅 스케줄">
      <header class="cb-cap">
        <span class="cb-cap-l"><span class="cb-cap-k">${esc(kicker)}</span><span class="cb-cap-t">${esc(title)}</span></span>
      </header>
      <div class="cb-frame">${castSchedTableHtml(roles, kind, title)}</div>
    </section>`;
    return `<div class="cb" id="castMatrix">
      <div class="cb-hero" aria-hidden="true"><span class="cb-hero-t">CASTING SCHEDULE</span></div>
      ${block("main", "MAIN CAST", "주연 · 주요 배역", CAST_SCHED_MAIN)}
      ${block("sub", "SUPPORTING CAST", "조연 · 단역", CAST_SCHED_SUB)}
      <footer class="cb-foot">캐스팅 및 스케줄은 극단의 사정에 따라 변경될 수 있습니다.</footer>
    </div>`;
  }

  function renderCastPane() {
    const host = $("#castbody"); if (!host) return;
    if (!CFG.sessions.length) {
      host.innerHTML = `<div class="detail" style="padding:0"><div class="ph">캐스팅 정보가 없어요.<br>content.js 의 sessions · castTable 을 확인해 주세요.</div></div>`;
      return;
    }
    host.innerHTML = castMatrixHtml();
  }

  /* ---------------- 상세 캐스팅 (검은 무대 블록) — 한 회차씩, 6줄 그리드 ---------------- */
  const fcState = { session: null };
  let fcSheetClose = null;

  function roleKey(r) { return r.key || r.kr; }
  function sessionsOf(kr, actor) {
    const arr = CFG.castTable[kr] || [];
    return CFG.sessions.filter((s, i) => arr[i] === actor);
  }

  /* 6줄 고정 배열 — rows 1~4 는 castTable 배역, rows 5~6 은 ensemble 키 */
  const FC_GRID_ROWS = [
    { type: "role", cols: 3, items: ["지킬", "엠마", "루시"] },
    { type: "role", cols: 2, items: ["어터슨", "댄버스"] },
    { type: "role", cols: 2, items: ["스트라이드", "주교"] },
    { type: "role", cols: 4, items: ["글로솝", "아치발드", "새비지", "비콘스필드"] },
    { type: "ens", cols: 4, items: [["남앙1", "남자 앙상블 1"], ["남앙2", "남자 앙상블 2"], ["남앙3", "남자 앙상블 3"], ["남앙4", "남자 앙상블 4"]] },
    { type: "ens", cols: 4, items: [["여앙1", "여자 앙상블 1"], ["여앙2", "여자 앙상블 2"], ["여앙3", "여자 앙상블 3"], ["여앙4", "여자 앙상블 4"]] }
  ];

  function actorPhotoUrl(name, kind) { return photoOf(name, kind); }

  function fcCurSession() {
    let s = CFG.sessions.find((x) => Number(x.no) === Number(fcState.session));
    if (!s) { s = CFG.sessions[0] || null; if (s) fcState.session = Number(s.no); }
    return s;
  }
  function fcWeekRange(w) {
    const dates = Array.from(new Set(CFG.sessions.filter((s) => s.week === w.id).map((s) => s.date)));
    if (!dates.length) return "";
    const a = mdOf(dates[0]), b = mdOf(dates[dates.length - 1]);
    const am = a.split("/")[0], bm = b.split("/")[0];
    if (dates.length === 1) return a;
    return am === bm ? `${a}~${b.split("/")[1]}` : `${a}~${b}`;
  }

  function fcDowOf(s) {
    if (s.dow === "토" || s.dow === "일") return s.dow;
    const d = new Date(`${s.date}T00:00:00`).getDay();
    return d === 6 ? "토" : d === 0 ? "일" : (s.dow || "");
  }
  function fcDowClass(dow) { return dow === "토" ? "sat" : dow === "일" ? "sun" : "day"; }

  function fcPickerHtml() {
    const cur = fcCurSession(), curNo = cur ? Number(cur.no) : null;
    const weeks = CFG.weeks.map((w) => {
      const list = CFG.sessions.filter((s) => s.week === w.id);
      if (!list.length) return "";
      const days = [];
      list.forEach((s) => {
        const dow = fcDowOf(s);
        let g = days.find((d) => d.date === s.date);
        if (!g) { g = { date: s.date, dow, cls: fcDowClass(dow), items: [] }; days.push(g); }
        g.items.push(s);
      });
      const dayHtml = days.map((d, i) => {
        const chips = d.items.map((s) => `<button type="button" class="fc-ep" data-fcsess="${s.no}" aria-pressed="${Number(s.no) === curNo}" aria-label="${s.no}회차 ${esc(dateLabel(s))} ${esc(s.part || "")} ${esc(s.time || "")}">${s.no}회</button>`).join("");
        const sep = i ? `<span class="fc-daysep" aria-hidden="true"></span>` : "";
        const head = `<div class="fc-dayh"><span class="fc-dayh-d">${esc(mdOf(d.date))}${d.dow ? `(${esc(d.dow)})` : ""}</span></div>`;
        const aria = `${(w.label || "") + " "}${dateLabel(d.items[0])}${d.dow ? " " + d.dow + "요일" : ""} 회차 선택`;
        return `${sep}<div class="fc-day ${d.cls}">${head}<div class="fc-epgrid" style="grid-template-columns:repeat(${d.items.length},minmax(0,1fr))" role="group" aria-label="${esc(aria)}">${chips}</div></div>`;
      }).join("");
      return `<div class="fc-week"><div class="fc-weeklbl"><b>${esc(w.label || "")}</b><span>${esc(fcWeekRange(w))}</span></div><div class="fc-days">${dayHtml}</div></div>`;
    }).join("");
    return `<div class="fc-picker">${weeks}</div>`;
  }

  function fcNowHtml() {
    const cur = fcCurSession(); if (!cur) return "";
    const desc = `${cur.no}회차 ${dateLabel(cur)}${cur.part ? " " + cur.part : ""}${cur.time ? " " + cur.time : ""}`;
    return `<button type="button" class="fc-now ${fcDowClass(fcDowOf(cur))}" title="눌러서 회차 변경" aria-label="선택 회차 ${esc(desc)}. 눌러서 회차 선택란으로 이동">
      <span class="fc-now-l"><span class="fc-now-k">선택 회차</span><span class="fc-now-main"><b>${cur.no}회차</b><span class="fc-now-dot" aria-hidden="true">·</span><span class="fc-now-date">${esc(dateLabel(cur))}</span>${cur.part ? `<span class="fc-now-part">${esc(cur.part)}</span>` : ""}</span></span>
      <span class="fc-now-side">${cur.time ? `<span class="fc-now-time">${esc(cur.time)}</span>` : ""}<span class="fc-now-change"><span class="fc-now-change-t">변경</span><span class="fc-now-caret" aria-hidden="true">▴</span></span></span>
    </button>`;
  }

  function fcRoleCardHtml(name, roleLabel, kind, photoKind, roleKey) {
    const pk = photoKind || kind;
    const rk = roleKey || roleLabel; // 데이터 키는 castTable 의 원래 배역명 그대로
    return `<button type="button" class="fc-gc${kind === "ensemble" ? " ens" : ""}" data-fc="${esc(name)}" data-fc-kind="${kind}" data-fc-photo="${esc(pk)}" data-fc-role="${esc(rk)}" aria-label="${esc(roleLabel)} ${esc(name)}, 배우 정보 보기">
      <span class="fc-grole">${esc(roleLabel)}</span>
      <span class="fc-gph"><img src="${esc(actorPhotoUrl(name, pk))}" alt="" decoding="async"></span>
      <span class="fc-gnm">${esc(name)}</span>
    </button>`;
  }
  function fcEmptyCardHtml(roleLabel) {
    return `<div class="fc-gc fc-gempty" aria-label="${esc(roleLabel)} 배역 미정">
      <span class="fc-grole">${esc(roleLabel)}</span>
      <span class="fc-gph"><span class="fc-gdash" aria-hidden="true">—</span></span>
      <span class="fc-gnm">—</span>
    </div>`;
  }
  function fcGridRowHtml(row, no) {
    const cards = row.items.map((it) => {
      if (row.type === "ens") {
        const key = it[0], label = it[1];
        const arr = CFG.ensemble[key] || [];
        const name = arr[Number(no) - 1];
        return name ? fcRoleCardHtml(name, label, "ensemble") : fcEmptyCardHtml(label);
      }
      const name = castOf(it, no);
      const label = roleCardLabel(it);
      return name ? fcRoleCardHtml(name, label, "lead", rolePhotoKind(it, "lead"), it) : fcEmptyCardHtml(label);
    }).join("");
    return `<div class="fc-grow cols-${row.cols}">${cards}</div>`;
  }
  function fullcastListHtml() {
    const cur = fcCurSession();
    if (!cur) return `<p class="fc-emptyline">회차 정보가 없어요. content.js 의 sessions 를 확인해 주세요.</p>`;
    return FC_GRID_ROWS.map((r) => fcGridRowHtml(r, Number(cur.no))).join("");
  }
  function buildFullcast() {
    const host = $("#fullcast"); if (!host) return;
    host.innerHTML = `<header class="fc-intro"><p class="fc-eyebrow">FACADE</p><p class="fc-title" aria-hidden="true">CAST</p><span class="fc-rule" aria-hidden="true"></span></header>
      <div class="fc-teambar"><div class="fc-pickerhost"></div></div><div class="fc-nowbar" id="fcNowHost" aria-live="polite"></div><div class="fc-list"></div>`;
    const pickerHost = host.querySelector(".fc-pickerhost"), nowHost = host.querySelector("#fcNowHost"), listEl = host.querySelector(".fc-list");
    const draw = () => { pickerHost.innerHTML = fcPickerHtml(); nowHost.innerHTML = fcNowHtml(); listEl.innerHTML = fullcastListHtml(); };
    const setTop = () => { const tb = $("#tabs"); host.style.setProperty("--fc-top", (tb ? tb.offsetHeight : 64) + "px"); };
    setTop();
    if (!host._bound) {
      host._bound = true;
      host.addEventListener("click", (ev) => {
        const nb = ev.target.closest(".fc-now");
        if (nb) { const tm = host.querySelector(".fc-teambar"); if (tm) tm.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
        const ts = ev.target.closest("[data-fcsess]");
        if (ts) {
          const no = Number(ts.dataset.fcsess);
          if (Number(fcState.session) !== no) {
            fcState.session = no; draw();
            const b = host.querySelector(`[data-fcsess="${no}"]`); if (b) { try { b.focus({ preventScroll: true }); } catch (_) {} }
          }
          return;
        }
        const a = ev.target.closest("[data-fc]"); if (a) openActorSheet(a.dataset.fc, a);
      });
    }
    host._draw = draw;
    draw();
  }

  /* 배우 창 : 그 배우가 주차·회차마다 맡는 배역 */
  function facesOf(name) {
    const out = [];
    for (const w of CFG.weeks) {
      const inWeek = (s) => s.week === w.id;
      for (const r of CFG.castRoles) {
        const key = roleKey(r);
        if (!Array.isArray(CFG.castTable[key])) continue;
        const ss = sessionsOf(key, name).filter(inWeek);
        if (ss.length) out.push({ week: w.label, role: r.kr, ens: false, sessions: ss });
      }
      for (const key of Object.keys(CFG.ensemble)) {
        const arr = CFG.ensemble[key] || [];
        const ss = CFG.sessions.filter((s, i) => arr[i] === name && inWeek(s));
        if (ss.length) out.push({ week: w.label, role: "앙상블 · " + key, ens: true, sessions: ss });
      }
    }
    return out;
  }
  /* 배역 카드의 짧은 라벨(지킬·비콘스필드·남자 앙상블 1 …)을 상세 창에 보여 줄 표준 배역 이름으로 */
  function roleDisplayLabel(roleLabel) {
    const r = String(roleLabel || "").trim();
    if (!r) return "";
    const raw = Object.keys(ROLE_DISPLAY).find((k) => ROLE_DISPLAY[k] === r) || r;
    const cr = CFG.castRoles.find((x) => roleKey(x) === raw || x.kr === raw);
    if (cr) return roleDisplayText(cr.kr);
    for (const row of FC_GRID_ROWS) {
      if (row.type !== "ens") continue;
      const hit = row.items.find((it) => it[1] === r);
      if (hit) return "앙상블 · " + hit[0];
    }
    return roleDisplayText(raw);
  }
  /* 배우 상세 창 : 이 배우가 출연하는 회차 목록 (주차별 · 회차 순 — 회차·날짜·요일·시간·배역) */
  function actorSchedHtml(faces) {
    const groups = [];
    faces.forEach((f) => {
      let g = groups.find((x) => x.week === f.week);
      if (!g) { g = { week: f.week, items: [] }; groups.push(g); }
      f.sessions.forEach((s) => g.items.push({ s: s, role: f.role, ens: f.ens }));
    });
    return groups.map((g) => {
      const w = CFG.weeks.find((x) => x.label === g.week);
      const rows = g.items.slice().sort((a, b) => Number(a.s.no) - Number(b.s.no)).map((it) => {
        const s = it.s, dow = s.dow || fcDowOf(s);
        const time = [s.part, s.time].filter(Boolean).join(" ");
        return `<div class="srow${it.ens ? " ens" : ""}" data-sess="${s.no}" data-role="${esc(it.role)}">
          <span class="sno">${s.no}회</span>
          <span class="swhen"><b class="sdate ${fcDowClass(dow)}">${esc(mdOf(s.date))}${dow ? `(${esc(dow)})` : ""}</b><span class="stime">${esc(time)}</span></span>
          <span class="srole">${esc(roleDisplayText(it.role))}</span>
        </div>`;
      }).join("");
      return `<section class="wkg" data-week="${esc(g.week)}"><div class="wk"><b>${esc(g.week)}</b>${w && w.range ? `<span>${esc(w.range)}</span>` : ""}</div><div class="srows">${rows}</div></section>`;
    }).join("");
  }
  function openActorSheet(name, from) {
    if (fcSheetClose) { try { fcSheetClose(); } catch (_) {} }
    const faces = facesOf(name);
    const main = Array.from(new Set(faces.filter((f) => !f.ens).map((f) => f.role)));
    const hasLead = faces.some((f) => !f.ens);
    const fromEns = !!(from && from.dataset && from.dataset.fcKind === "ensemble");
    const fromPhoto = from && from.dataset && from.dataset.fcPhoto;
    const fromRole = (from && from.dataset && from.dataset.fcRole) || "";
    const hasLeadPhotoRole = faces.some((f) => !f.ens && rolePhotoKind(f.role) === "lead");
    const wantEns = fromEns || fromPhoto === "ensemble" || !hasLeadPhotoRole;
    const avKind = (wantEns && actorPhotoRaw(name, "ensemble")) ? "ensemble" : (hasLead && actorPhotoRaw(name, "lead") ? "lead" : (actorPhotoRaw(name, "ensemble") ? "ensemble" : "lead"));
    const roleLine = roleDisplayLabel(fromRole) || main.map(roleDisplayText).join(" · ") || "앙상블";
    const roleEns = roleLine.indexOf("앙상블") === 0;
    const hasPhoto = !!actorPhotoRaw(name, avKind);
    const ov = document.createElement("div"); ov.className = "fc-ov";
    ov.innerHTML = `<div class="fc-sh" role="dialog" aria-modal="true" aria-label="${esc(name)} 배우 정보">
      <div class="shbar"><span class="grab" aria-hidden="true"></span><button type="button" class="x" aria-label="닫기"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <div class="hero">
        <div class="bph${hasPhoto ? "" : " ph"}" data-kind="${esc(avKind)}"><img src="${esc(actorPhotoUrl(name, avKind))}" alt="${esc(name)}"></div>
        <h4>${esc(name)}</h4>
        <p class="role${roleEns ? " ens" : ""}">${esc(roleLine)}</p>
      </div>
      <div class="sched">${actorSchedHtml(faces)}</div>
      <div class="shfoot"><button type="button" class="close">닫기</button></div>
    </div>`;
    document.body.appendChild(ov); document.body.style.overflow = "hidden";
    requestAnimationFrame(() => ov.classList.add("show"));
    let histOk = false;
    const onPop = () => close(true);
    const onKey = (x) => { if (x.key === "Escape") close(false); };
    let closed = false;
    function close(fromPop) {
      if (closed) return; closed = true;
      window.removeEventListener("popstate", onPop); document.removeEventListener("keydown", onKey);
      ov.classList.remove("show"); document.body.style.overflow = "";
      setTimeout(() => ov.remove(), 220);
      if (from && from.focus) { try { from.focus({ preventScroll: true }); } catch (_) {} }
      fcSheetClose = null;
      if (!fromPop && histOk) history.back();
    }
    fcSheetClose = () => close(false);
    try { history.pushState({ fcSheet: 1 }, ""); histOk = true; window.addEventListener("popstate", onPop); } catch (_) {}
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", (x) => { if (x.target === ov) close(false); });
    ov.querySelectorAll(".x,.close").forEach((b) => { b.onclick = () => close(false); });
    const fb = ov.querySelector(".x"); if (fb) fb.focus();
  }

  /* ---------------- 공유하기 ---------------- */
  function shareUrl() { return location.origin + location.pathname; }
  async function copyLink(msg) {
    const url = shareUrl();
    try { await navigator.clipboard.writeText(url); toast(msg || "링크가 복사됐어요!"); }
    catch (_) { window.prompt("아래 링크를 복사하세요", url); }
  }
  function shareKakao() {
    const url = shareUrl();
    try {
      if (window.Kakao && CFG.site.kakaoJsKey) {
        if (!Kakao.isInitialized()) Kakao.init(CFG.site.kakaoJsKey);
        const link = { mobileWebUrl: url, webUrl: url };
        const absImg = CFG.hero.shareImage ? new URL(CFG.hero.shareImage, location.href).href : "";
        if (absImg) {
          Kakao.Share.sendDefault({ objectType: "feed",
            content: { title: CFG.site.shareTitle || CFG.site.title, description: CFG.site.shareDescription || "", imageUrl: absImg, imageWidth: (CFG.hero.shareSize || [1200, 1200])[0], imageHeight: (CFG.hero.shareSize || [1200, 1200])[1], link },
            buttons: [{ title: "예매하러 가기", link }] });
        } else {
          Kakao.Share.sendDefault({ objectType: "text", text: `${CFG.site.shareTitle || CFG.site.title}\n${CFG.site.shareDescription || ""}`, link });
        }
        return;
      }
      throw new Error("kakao-not-ready");
    } catch (e) { copyLink("링크를 복사했어요. 카톡에 붙여넣기 해주세요!"); }
  }
  function shareSite() {
    const ov = document.createElement("div"); ov.className = "share-ov";
    const canNative = !!navigator.share;
    const canKakao = !!(window.Kakao && CFG.site.kakaoJsKey);
    ov.innerHTML = `<div class="share-sheet">
      <div class="share-title">공유하기</div>
      ${canNative ? `<button class="share-opt copy" id="shNative"><span class="ic">↗</span>기기로 공유하기</button>` : ""}
      ${canKakao ? `<button class="share-opt kakao" id="shKakao"><span class="ic"><svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2C6.9 3.2 2.8 6.5 2.8 10.6c0 2.6 1.7 4.9 4.3 6.2l-1 3.8c-.1.3.3.6.6.4l4.5-3c.3 0 .6.1.8.1 5.1 0 9.2-3.3 9.2-7.5S17.1 3.2 12 3.2z"/></svg></span>카카오톡 공유</button>` : ""}
      <button class="share-opt copy" id="shCopy"><span class="ic"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13.5a4 4 0 0 0 6 .5l2.5-2.5a4 4 0 0 0-5.7-5.7L11.5 7"/><path d="M14 10.5a4 4 0 0 0-6-.5L5.5 12.5a4 4 0 0 0 5.7 5.7l1.3-1.2"/></svg></span>링크 복사하기</button>
      <button class="share-cancel" id="shCancel">닫기</button></div>`;
    document.body.appendChild(ov);
    const prev = document.activeElement;
    const close = () => { ov.remove(); if (prev && prev.focus) prev.focus(); };
    setupDialog(ov, "공유하기", close);
    setTimeout(() => { const b = ov.querySelector("#shCopy"); if (b) b.focus(); }, 0);
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    ov.querySelector("#shCancel").onclick = close;
    ov.querySelector("#shCopy").onclick = () => { copyLink(); close(); };
    const n = ov.querySelector("#shNative");
    if (n) n.onclick = async () => { try { await navigator.share({ title: CFG.site.shareTitle || CFG.site.title, text: CFG.site.shareDescription || "", url: shareUrl() }); } catch (_) {} close(); };
    const k = ov.querySelector("#shKakao");
    if (k) k.onclick = () => { shareKakao(); close(); };
  }

  /* ---------------- 데모 저장소 ---------------- */
  function demoStore() {
    try { return JSON.parse(localStorage.getItem("ticketSiteDemoBookings_v1") || "[]"); } catch (_) { return []; }
  }
  function demoSave(list) { try { localStorage.setItem("ticketSiteDemoBookings_v1", JSON.stringify(list)); } catch (_) {} }

  /* ---------------- 예매 시트 ---------------- */
  let sheet = null, step = 1, _bkAfter = null, _bkClosing = false, _bkHist = false;
  const state = { week: "", sessionNo: null, people: 1, actor: "", name: "", phone: "" };

  function formatPhone(v) {
    const d = (v || "").replace(/\D/g, "").slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + "-" + d.slice(3);
    if (d.length < 11) return d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6);
    return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
  }
  function validPhone(v) { return /^010\d{8}$/.test((v || "").replace(/\D/g, "")); }

  function onBookPop() { _bkClosing = false; const cb = _bkAfter; _bkAfter = null; destroyBooking(); if (typeof cb === "function") setTimeout(cb, 0); }

  let _bkOpening = false;
  async function openBooking(preselect) {
    if (!CFG.booking.enabled) return;
    if (sheet || _bkOpening) return;
    _bkOpening = true;
    try {
      /* 시트에서 booking.closed 를 바꾼 직후 페이지를 새로고침하지 않고 눌러도(다른 앱에 다녀와 탭 복귀·bfcache 포함)
         최신 값을 보장하기 위해 클릭 시점에 시트 설정을 다시 확인한다. 진행 중인 확인이 있으면 끝날 때까지 기다린다. */
      if (!manualConfig && CFG.booking.scriptUrl) {
        const btn = $("#openBtn");
        if (btn) { btn.setAttribute("aria-busy", "true"); btn.classList.add("checking"); }
        try { await loadSheetConfig({ live: true, maxAge: 8000 }); }
        finally { if (btn) { btn.removeAttribute("aria-busy"); btn.classList.remove("checking"); } }
      }
      if (!CFG.booking.enabled) return;
      if (isBookingClosed()) { showBookingClosedNotice(); return; }
      openBookingSheet(preselect);
    } finally { _bkOpening = false; }
  }
  function openBookingSheet(preselect) {
    state.week = ""; state.sessionNo = null; state.people = 1;
    if (preselect && preselect.week) state.week = preselect.week;
    if (preselect && preselect.sessionNo) { const s = sessByNo(preselect.sessionNo); if (s) { state.sessionNo = s.no; state.week = s.week; } }
    sheet = document.createElement("div"); sheet.className = "sheet";
    sheet.innerHTML = `<div class="sheet-bar"><button class="s-back" aria-label="뒤로">‹</button><h2 id="sheetTitle"></h2><button class="s-close" aria-label="닫기">✕</button></div>
      <div class="sheet-body" id="sheetBody"></div>
      <div class="sheet-cta"><button class="btn" id="sheetCta"></button></div>`;
    document.body.appendChild(sheet); document.body.style.overflow = "hidden";
    const w = document.querySelector(".wrap"); if (w) w.setAttribute("inert", "");
    sheet.querySelector(".s-back").onclick = () => { if (step === 2) renderStep(1); else closeBooking(); };
    sheet.querySelector(".s-close").onclick = () => closeBooking();
    _bkHist = false;
    try { history.pushState({ b: 1 }, ""); _bkHist = true; window.addEventListener("popstate", onBookPop); } catch (_) {}
    setupDialog(sheet, "예매하기", () => closeBooking());
    renderStep(1);
    /* 상세 캐스팅에서 넘어온 회차가 모달 아래쪽(2주차 등)에 있어도 바로 보이도록 선택한 회차 카드를 화면 안으로 스크롤한다 */
    if (state.sessionNo) {
      requestAnimationFrame(() => {
        if (!sheet) return;
        const on = sheet.querySelector(".sesspick.on");
        if (on) { try { on.scrollIntoView({ block: "nearest" }); } catch (_) {} }
      });
    }
  }
  function destroyBooking() {
    if (!sheet) return;
    window.removeEventListener("popstate", onBookPop);
    sheet.remove(); sheet = null; step = 1; _bkHist = false; document.body.style.overflow = "";
    const w = document.querySelector(".wrap"); if (w) w.removeAttribute("inert");
    const b = $("#openBtn"); if (b && !b.disabled) b.focus();
  }
  function closeBooking(after) {
    if (!sheet) { if (typeof after === "function") after(); return; }
    if (_bkClosing) return;
    _bkClosing = true; _bkAfter = (typeof after === "function") ? after : null;
    if (_bkHist) history.back(); else { _bkClosing = false; const cb = _bkAfter; _bkAfter = null; destroyBooking(); if (cb) setTimeout(cb, 0); }
  }
  function setCta(label, enabled, onclick, onBlocked) {
    const c = sheet.querySelector("#sheetCta");
    c.textContent = label;
    const soft = !enabled && typeof onBlocked === "function";
    c.disabled = !enabled && !soft; c.classList.toggle("soft", soft);
    if (soft) c.setAttribute("aria-disabled", "true"); else c.removeAttribute("aria-disabled");
    c.onclick = enabled ? onclick : (soft ? onBlocked : null);
  }
  function renderStep(n) { step = n; if (n === 1) renderStep1(); else if (n === 2) renderStep2(); else if (n === 3) renderDone(); }

  function remLabel(s) {
    return s.closed ? "마감" : "예매 가능";
  }

  function renderStep1() {
    if (!sheet) return;
    sheet.querySelector("#sheetTitle").innerHTML = '관람 정보<span class="stepno">1/2</span>';
    sheet.querySelector(".s-back").style.visibility = "visible";
    const body = sheet.querySelector("#sheetBody");
    const weekCards = CFG.weeks.map((w) => `<button type="button" class="pick${state.week === w.id ? " on" : ""}" data-week="${esc(w.id)}" aria-pressed="${state.week === w.id}"><span class="t">${esc(w.label)}</span><span class="s">${esc(w.range || "")}<br>${esc(w.sessionRange || "")}</span></button>`).join("");
    let sessHtml = "";
    const wk = weekById(state.week);
    if (wk) {
      const dates = wk.dates || [];
      sessHtml = `<div class="fld"><div class="lbl">회차 선택<span class="sub">주차별 6회차 · 날짜와 시간을 확인하세요</span></div>${dates.map((d) => {
        const list = sessionsOfDate(d); const s0 = list[0];
        const cards = list.map((s) => {
          const blocked = !!s.closed; const rem = remLabel(s);
          return `<button type="button" class="pick sesspick${state.sessionNo === s.no ? " on" : ""}${blocked ? " closed" : ""}" data-sess="${s.no}"${blocked ? ' data-blocked="1"' : ""} aria-pressed="${state.sessionNo === s.no}">
            <span class="left"><span class="t"><span class="no">${s.no}회차</span>${esc(s.part)}<span class="time">${esc(s.time)}</span></span><span class="s">${esc(mainCastLine(s))}</span></span>
            <span class="rem">${esc(rem)}</span></button>`;
        }).join("");
        return `<div class="sessday">${s0 ? `${mdOf(d)} (${esc(s0.dow || "")})` : esc(d)}</div><div class="sess">${cards}</div>`;
      }).join("")}</div>`;
    }
    let peopleHtml = "";
    const cur = state.sessionNo ? sessByNo(state.sessionNo) : null;
    if (cur) {
      const maxP = CFG.booking.maxPerPerson;
      if (state.people > Math.max(1, maxP)) state.people = Math.max(1, maxP);
      peopleHtml = `<div class="fld"><div class="lbl">인원</div>
        <div class="stepper"><button type="button" id="pMinus" ${state.people <= 1 ? "disabled" : ""} aria-label="인원 줄이기">−</button><span class="num">${state.people}</span><button type="button" id="pPlus" ${state.people >= maxP ? "disabled" : ""} aria-label="인원 늘리기">+</button></div>
        <div class="hint" style="margin-top:10px">최대 ${CFG.booking.maxPerPerson}명까지</div></div>`;
    }
    body.innerHTML = `<div class="fld"><div class="lbl">주차 선택</div><div class="grid2">${weekCards}</div></div>${sessHtml}${peopleHtml}`;

    body.querySelectorAll("[data-week]").forEach((b) => {
      b.onclick = () => {
        if (state.week !== b.dataset.week) { state.sessionNo = null; state.people = 1; }
        state.week = b.dataset.week;
        renderStep1();
      };
    });
    body.querySelectorAll("[data-sess]").forEach((b) => {
      b.onclick = async () => {
        if (b.dataset.blocked) { await infoPopup("이 회차는 예매가 마감되었어요.\n다른 회차를 선택해 주세요."); return; }
        state.sessionNo = Number(b.dataset.sess);
        renderStep1();
      };
    });
    const pm = body.querySelector("#pMinus"), pp = body.querySelector("#pPlus");
    if (pm) pm.onclick = () => { if (state.people > 1) { state.people--; renderStep1(); } };
    if (pp) pp.onclick = () => { if (state.people < CFG.booking.maxPerPerson) { state.people++; renderStep1(); } };

    const ok = !!state.sessionNo && !!cur && !cur.closed && state.people >= 1 && state.people <= CFG.booking.maxPerPerson;
    setCta("다음", ok, () => renderStep(2), () => infoPopup("주차와 회차를 먼저 선택해 주세요."));
  }

  /* STEP 2 — 초대배우 / 이름 / 전화 */
  function renderStep2() {
    if (!sheet) return;
    sheet.querySelector("#sheetTitle").innerHTML = '예매자 정보<span class="stepno">2/2</span>';
    sheet.querySelector(".s-back").style.visibility = "visible";
    const body = sheet.querySelector("#sheetBody");
    const actors = allActors().sort((a, b) => a.localeCompare(b, "ko"));
    const opts = actors.map((n) => `<option value="${esc(n)}" ${state.actor === n ? "selected" : ""}>${esc(n)}</option>`).join("");
    const demo = !CFG.booking.scriptUrl && CFG.booking.demoMode;
    body.innerHTML = `
      <div class="sum">
        <div class="row"><span class="k">회차</span><span class="v">${esc(sessLabel(state.sessionNo))}</span></div>
        <div class="row"><span class="k">인원</span><span class="v">${state.people}명</span></div>
      </div>
      ${demo && CFG.booking.demoNotice ? `<div class="demo-banner">${esc(CFG.booking.demoNotice)}</div>` : ""}
      <div class="fld"><label class="lbl" for="fActor">초대해준 배우 <span class="req">*</span></label>
        <select id="fActor">
          <option value="" ${!state.actor ? "selected" : ""} disabled>배우를 선택하세요</option>
          ${opts}
          <option value="__none__" ${state.actor === "__none__" ? "selected" : ""}>잘 모르겠어요 / 직접 안 정함</option>
          <option value="__custom__" ${state.actor === "__custom__" ? "selected" : ""}>직접 입력</option>
        </select>
        <div class="ferr" id="eActor" aria-live="polite"></div>
        <div id="customWrap" style="margin-top:10px;display:none"><input type="text" id="fActorCustom" placeholder="배우 이름을 입력하세요" maxlength="40" aria-label="배우 이름"><div class="ferr" id="eActorCustom" aria-live="polite"></div></div>
      </div>
      <div class="fld"><label class="lbl" for="fName">예매자 이름 <span class="req">*</span></label><input type="text" id="fName" value="${esc(state.name)}" placeholder="이름" maxlength="40" autocomplete="name" aria-describedby="eName"><div class="ferr" id="eName" aria-live="polite"></div></div>
      <div class="fld"><label class="lbl" for="fPhone">전화번호 <span class="req">*</span></label><input type="tel" id="fPhone" value="${esc(state.phone)}" placeholder="010-0000-0000" maxlength="30" autocomplete="tel" inputmode="tel" aria-describedby="phoneHint"><div class="fhint" id="phoneHint" aria-live="polite"></div></div>
      <label class="hp" aria-hidden="true">회사명<input type="text" id="fCompany" tabindex="-1" autocomplete="off"></label>
      <div class="fld" style="margin-bottom:8px"><label class="lbl" for="fMemo">응원의 메시지 <span class="sub">선택</span></label><input type="text" id="fMemo" placeholder="배우들에게 전할 응원의 메시지를 남겨주세요 (선택)" maxlength="80"></div>
      <div class="err" id="fErr" role="alert"></div>
      <p class="privacy-note"><svg class="ico" style="width:12px;height:12px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg> ${esc(CFG.booking.privacyNote)}</p>
      <label class="agree"><input type="checkbox" id="fAgree"><span class="box"><svg viewBox="0 0 24 24"><polyline points="4 12 10 18 20 6"></polyline></svg></span><span class="txt">${esc(CFG.booking.agreeText)} <span class="req">*</span></span></label>
      <div class="ferr" id="eAgree" aria-live="polite" style="margin-left:32px"></div>`;

    const sel = body.querySelector("#fActor"), customWrap = body.querySelector("#customWrap"), customIn = body.querySelector("#fActorCustom");
    const nameIn = body.querySelector("#fName"), phoneIn = body.querySelector("#fPhone"), agreeIn = body.querySelector("#fAgree");
    if (state.actor === "__none__") sel.value = "__none__";
    else if (state.actor === "__custom__" || (state.actor && actors.indexOf(state.actor) < 0)) {
      sel.value = "__custom__"; customWrap.style.display = "block"; customIn.value = state.actor === "__custom__" ? "" : state.actor;
    }
    function resolveActor() {
      if (sel.value === "__custom__") return (customIn.value || "").trim();
      if (sel.value === "__none__") return "미정";
      return sel.value;
    }
    function E(id) { return body.querySelector("#" + id); }
    function mark(el, on) { if (el) el.classList.toggle("is-bad", on); }
    function clearFixed() {
      const agreeLbl = agreeIn.closest(".agree");
      if (sel.value !== "") { E("eActor").textContent = ""; mark(sel, false); }
      if (sel.value !== "__custom__" || (customIn.value || "").trim()) { E("eActorCustom").textContent = ""; mark(customIn, false); }
      if (nameIn.value.trim()) { E("eName").textContent = ""; mark(nameIn, false); }
      if (validPhone(phoneIn.value)) mark(phoneIn, false);
      if (agreeIn.checked) { E("eAgree").textContent = ""; mark(agreeLbl, false); }
    }
    function refresh() {
      customWrap.style.display = sel.value === "__custom__" ? "block" : "none";
      const a = resolveActor();
      state.name = nameIn.value; state.phone = phoneIn.value;
      if (sel.value) state.actor = sel.value === "__custom__" ? (((customIn.value || "").trim()) || "__custom__") : sel.value;
      const phoneOk = validPhone(phoneIn.value);
      const ph = body.querySelector("#phoneHint");
      if (ph) { const raw = phoneIn.value.trim(); ph.textContent = (raw && !phoneOk) ? "휴대폰 번호를 정확히 입력해주세요 (010-1234-5678)" : ""; }
      const ok = !!nameIn.value.trim() && phoneOk && !!a && sel.value !== "" && agreeIn.checked;
      clearFixed();
      setCta("예매 완료", ok, submit, showMissing);
    }
    function showMissing() {
      const agreeLbl = agreeIn.closest(".agree");
      const miss = [];
      if (sel.value === "") { E("eActor").textContent = "초대해준 배우를 선택해주세요."; mark(sel, true); miss.push(sel); }
      else if (sel.value === "__custom__" && !(customIn.value || "").trim()) { E("eActorCustom").textContent = "배우 이름을 입력해주세요."; mark(customIn, true); miss.push(customIn); }
      if (!nameIn.value.trim()) { E("eName").textContent = "이름을 입력해주세요."; mark(nameIn, true); miss.push(nameIn); }
      if (!validPhone(phoneIn.value)) { const ph = E("phoneHint"); if (ph) ph.textContent = phoneIn.value.trim() ? "휴대폰 번호를 정확히 입력해주세요 (010-1234-5678)" : "전화번호를 입력해주세요."; mark(phoneIn, true); miss.push(phoneIn); }
      if (!agreeIn.checked) { E("eAgree").textContent = "개인정보 수집·이용에 동의해주세요."; mark(agreeLbl, true); miss.push(agreeIn); }
      const first = miss[0]; if (!first) return;
      const target = first === agreeIn ? agreeLbl : first;
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) {} }, 250);
    }
    sel.onchange = refresh; customIn.oninput = refresh; nameIn.oninput = refresh; agreeIn.onchange = refresh;
    phoneIn.oninput = () => { phoneIn.value = formatPhone(phoneIn.value); refresh(); };
    refresh();

    async function submit(confirmAdd) {
      state.name = nameIn.value.trim(); state.phone = phoneIn.value.trim(); state.actor = resolveActor();
      const s = sessByNo(state.sessionNo);
      const payload = { name: state.name, phone: state.phone, actor: state.actor, sessionNo: state.sessionNo, people: state.people,
        memo: (body.querySelector("#fMemo").value || "").trim(), company: (body.querySelector("#fCompany").value || "") };
      const c = sheet.querySelector("#sheetCta"); c.disabled = true; c.innerHTML = `<span class="spin"></span>접수 중…`;
      const errEl = body.querySelector("#fErr"); errEl.textContent = "";
      try {
        const j = await apiReserve(payload, confirmAdd === true);
        if (j && j.needConfirm) {
          const yes = await askAddConfirm(j.error || "이미 같은 이름·연락처로 예매하셨어요.\n추가 예매가 필요하신가요?");
          if (yes) return submit(true);
          refresh(); return;
        }
        if (j && j.dup) {
          await infoPopup(j.error || "이미 같은 회차로 예매 내역이 있어요.\n예매 내역을 확인해주세요.");
          closeBooking(() => openManage({ name: state.name, phone: state.phone })); return;
        }
        if (!j || !j.ok) throw new Error((j && j.error) || "접수에 실패했어요. 잠시 후 다시 시도해주세요.");
        state.bookingId = j.bookingId || "";
        renderStep(3);
      } catch (e) {
        errEl.textContent = e.message || "잠시 후 다시 시도해주세요.";
        refresh();
      }
    }
  }
  async function apiReserve(payload, confirm) {
    if (CFG.booking.scriptUrl) {
      const r = await fetch(CFG.booking.scriptUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: "reserve", confirm: !!confirm }, payload)) });
      return await r.json();
    }
    if (!CFG.booking.demoMode) throw new Error("예매 접수 서버가 연결되지 않았습니다. (content.js의 booking.scriptUrl)");
    const list = demoStore();
    const phone = (payload.phone || "").replace(/\D/g, "");
    const same = list.filter((r) => r.name === payload.name && String(r.phone || "").replace(/\D/g, "") === phone && String(r.status || "").indexOf("취소") < 0);
    if (same.some((r) => Number(r.sessionNo) === Number(payload.sessionNo))) return { ok: false, dup: true, error: "이미 같은 회차로 예매 내역이 있어요.\n예매 내역을 확인해주세요." };
    if (same.length && !confirm) return { ok: false, needConfirm: true, error: "이미 같은 이름·연락처로 예매하셨어요.\n추가 예매가 필요하신가요?" };
    const s = sessByNo(payload.sessionNo);
    const bookingId = "DEMO-" + String(list.length + 1).padStart(3, "0");
    list.push({ bookingId, createdAt: new Date().toISOString(), name: payload.name, phone: payload.phone, actor: payload.actor, sessionNo: payload.sessionNo, sessionLabel: sessLabel(payload.sessionNo), week: s ? weekLabel(s.week) : "", people: payload.people, memo: payload.memo || "", status: "확정" });
    demoSave(list);
    return { ok: true, bookingId };
  }

  /* STEP 3 — 완료 */
  function renderDone() {
    if (!sheet) return;
    sheet.querySelector("#sheetTitle").textContent = "예매 완료";
    sheet.querySelector(".s-back").style.visibility = "hidden";
    const body = sheet.querySelector("#sheetBody");
    body.innerHTML = `<div class="done">
      <div class="ck">✓</div>
      <h3>예매가 접수되었어요</h3>
      <div class="sum" style="text-align:left;margin:22px 0 0">
        ${state.bookingId ? `<div class="row"><span class="k">예매번호</span><span class="v">${esc(state.bookingId)}</span></div>` : ""}
        <div class="row"><span class="k">회차</span><span class="v">${esc(sessLabel(state.sessionNo))}</span></div>
        <div class="row"><span class="k">인원</span><span class="v">${state.people}명</span></div>
        <div class="row"><span class="k">예매자</span><span class="v">${esc(state.name)}</span></div>
        <div class="row"><span class="k">초대 배우</span><span class="v">${esc(state.actor)}</span></div>
      </div>
      <div style="margin-top:26px;background:var(--gold-bg);border:1px solid var(--gold-line);border-radius:12px;padding:16px;text-align:left">
        <p style="margin:0;color:var(--gold-ink);font-size:.92rem;line-height:1.7"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg> ${CFG.booking.doneNoticeHtml || ""}</p>
      </div>
      <button class="share-btn" id="shareDone" style="display:flex;width:100%;justify-content:center;margin-top:26px;padding:13px;font-size:.95rem"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4"/><path d="M8.5 7.5 12 4l3.5 3.5"/><path d="M5 13v5.4c0 .9.7 1.6 1.6 1.6h10.8c.9 0 1.6-.7 1.6-1.6V13"/></svg> 공연 소식 공유하기</button>
      <p style="font-size:.84rem;margin-top:26px">${esc(CFG.booking.doneFooter || "")}</p>
    </div>`;
    body.querySelector("#shareDone").onclick = shareSite;
    setCta("닫기", true, () => closeBooking());
  }

  /* ---------------- 예매 내역 확인 ---------------- */
  let msheet = null, mstep = 1, _mClosing = false, _mHist = false;
  const mstate = { name: "", phone: "", list: [] };
  function mOnPop() { _mClosing = false; destroyManage(); }
  function openManage(prefill) {
    if (msheet) return;
    mstate.name = (prefill && prefill.name) || ""; mstate.phone = (prefill && prefill.phone) || ""; mstate.list = [];
    msheet = document.createElement("div"); msheet.className = "sheet";
    msheet.innerHTML = `<div class="sheet-bar"><button class="s-back" aria-label="뒤로">‹</button><h2 id="mTitle"></h2><button class="s-close" aria-label="닫기">✕</button></div>
      <div class="sheet-body" id="mBody"></div>
      <div class="sheet-cta"><button class="btn" id="mCta"></button></div>`;
    document.body.appendChild(msheet); document.body.style.overflow = "hidden";
    const w = document.querySelector(".wrap"); if (w) w.setAttribute("inert", "");
    msheet.querySelector(".s-back").onclick = () => { if (mstep === 2) mRenderLookup(); else closeManage(); };
    msheet.querySelector(".s-close").onclick = closeManage;
    _mHist = false;
    try { history.pushState({ m: 1 }, ""); _mHist = true; window.addEventListener("popstate", mOnPop); } catch (_) {}
    setupDialog(msheet, "예매 내역 확인", () => closeManage());
    if (mstate.name && mstate.phone) {
      mstep = 2; msheet.querySelector("#mTitle").textContent = "내 예매 내역";
      msheet.querySelector(".s-back").style.visibility = "visible"; mSetCta("");
      msheet.querySelector("#mBody").innerHTML = `<div class="m-empty">불러오는 중…</div>`;
      mFetchList().then((res) => { if (res !== true) mRenderLookup(); });
    } else mRenderLookup();
  }
  function destroyManage() {
    if (!msheet) return;
    window.removeEventListener("popstate", mOnPop);
    msheet.remove(); msheet = null; mstep = 1; _mHist = false; document.body.style.overflow = "";
    const w = document.querySelector(".wrap"); if (w) w.removeAttribute("inert");
    const b = $("#manageBtn"); if (b) b.focus();
  }
  function closeManage() {
    if (!msheet || _mClosing) return; _mClosing = true;
    if (_mHist) history.back(); else { _mClosing = false; destroyManage(); }
  }
  function mSetCta(label, enabled, onclick) {
    const c = msheet.querySelector("#mCta"); const bar = c.closest(".sheet-cta");
    if (!label) { bar.style.display = "none"; return; }
    bar.style.display = ""; c.textContent = label; c.disabled = !enabled; c.onclick = enabled ? onclick : null;
  }
  function mRenderLookup() {
    mstep = 1;
    msheet.querySelector("#mTitle").textContent = "예매 내역 확인";
    msheet.querySelector(".s-back").style.visibility = "hidden";
    const body = msheet.querySelector("#mBody");
    body.innerHTML = `
      <p class="m-desc">예매하신 <b>이름</b>과 <b>전화번호</b>를 입력하면 예매 내역을 확인할 수 있어요.<br>예매 변경·취소는 초대해주신 배우에게 문의해주세요.</p>
      <div class="fld"><label class="lbl" for="mName">이름 <span class="req">*</span></label><input type="text" id="mName" value="${esc(mstate.name)}" placeholder="이름" maxlength="40" autocomplete="name"></div>
      <div class="fld"><label class="lbl" for="mPhone">전화번호 <span class="req">*</span></label><input type="tel" id="mPhone" value="${esc(mstate.phone)}" placeholder="010-0000-0000" maxlength="30" inputmode="tel" autocomplete="tel" aria-describedby="mPhoneHint"><div class="fhint" id="mPhoneHint" aria-live="polite"></div></div>
      <div class="err" id="mErr" role="alert"></div>`;
    const nameIn = body.querySelector("#mName"), phoneIn = body.querySelector("#mPhone");
    function refresh() {
      const ok = validPhone(phoneIn.value);
      const ph = body.querySelector("#mPhoneHint");
      if (ph) { const raw = phoneIn.value.trim(); ph.textContent = (raw && !ok) ? "휴대폰 번호를 정확히 입력해주세요 (010-1234-5678)" : ""; }
      mSetCta("조회하기", !!nameIn.value.trim() && ok, lookup);
    }
    nameIn.oninput = refresh;
    phoneIn.oninput = () => { phoneIn.value = formatPhone(phoneIn.value); refresh(); };
    refresh();
    async function lookup() {
      mstate.name = nameIn.value.trim(); mstate.phone = phoneIn.value.trim();
      const c = msheet.querySelector("#mCta"); c.disabled = true; c.innerHTML = `<span class="spin"></span>조회 중…`;
      const errEl = body.querySelector("#mErr"); errEl.textContent = "";
      const res = await mFetchList();
      if (res === true) return;
      errEl.textContent = res; refresh();
    }
  }
  async function mFetchList() {
    try {
      let j;
      if (CFG.booking.scriptUrl) {
        const u = new URL(CFG.booking.scriptUrl);
        u.searchParams.set("action", "lookup"); u.searchParams.set("name", mstate.name); u.searchParams.set("phone", mstate.phone);
        const r = await fetch(u.toString()); j = await r.json();
      } else if (CFG.booking.demoMode) {
        const phone = mstate.phone.replace(/\D/g, "");
        j = { ok: true, list: demoStore().filter((r) => r.name === mstate.name && String(r.phone || "").replace(/\D/g, "") === phone) };
      } else j = { ok: false, error: "예매 조회 서버가 연결되지 않았습니다." };
      if (!j || !j.ok) return (j && j.error) || "조회 실패";
      mstate.list = j.list || [];
      if (!mstate.list.length) return "일치하는 예매 내역이 없어요. 이름·전화번호를 확인해주세요.";
      mRenderList();
      return true;
    } catch (e) { return e.message || "잠시 후 다시 시도해주세요."; }
  }
  function mRenderList() {
    mstep = 2;
    msheet.querySelector("#mTitle").textContent = "내 예매 내역";
    msheet.querySelector(".s-back").style.visibility = "visible";
    mSetCta("");
    const body = msheet.querySelector("#mBody");
    if (!mstate.list.length) { body.innerHTML = `<div class="m-empty">남은 예매가 없어요.</div>`; return; }
    body.innerHTML = mstate.list.map((r) => `
      <div class="mcard">
        ${r.bookingId ? `<div class="mrow"><span class="k">예매번호</span><span class="v">${esc(r.bookingId)}</span></div>` : ""}
        <div class="mrow"><span class="k">회차</span><span class="v">${esc(r.sessionLabel || sessLabel(r.sessionNo))}</span></div>
        <div class="mrow"><span class="k">인원</span><span class="v">${Number(r.people) || 0}명</span></div>
        <div class="mrow"><span class="k">초대 배우</span><span class="v">${esc(r.actor || "-")}</span></div>
        ${r.status ? `<div class="mrow"><span class="k">상태</span><span class="v">${esc(r.status)}</span></div>` : ""}
      </div>`).join("")
      + `<div style="margin-top:18px;background:var(--gold-bg);border:1px solid var(--gold-line);border-radius:12px;padding:14px 16px;text-align:center;color:var(--gold-ink);font-size:.9rem;line-height:1.6"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg> 예매 내역 <b style="color:var(--gold-ink-strong);font-weight:700">수정을 원하시면 초대 배우</b>에게 문의해주세요.</div>`;
  }

  /* ---------------- 하단 고정 바 ---------------- */
  function renderCtaBar() {
    const b = CFG.booking;
    const openBtn = $("#openBtn"), manageBtn = $("#manageBtn");
    manageBtn.textContent = b.manageLabel || "예매 내역 확인";
    manageBtn.onclick = () => openManage();
    if (b.enabled) {
      openBtn.textContent = b.openLabel || "예매하기";
      openBtn.disabled = false; openBtn.removeAttribute("aria-disabled");
      /* 지금 상세 캐스팅(#sec-fullcast)에서 보고 있는 회차를 예매 모달의 주차·회차에 미리 선택해 연다 */
      openBtn.onclick = () => {
        const cur = fcCurSession();
        openBooking(cur ? { week: cur.week, sessionNo: Number(cur.no) } : null);
      };
    } else {
      openBtn.textContent = b.closedLabel || "예매 마감";
      openBtn.disabled = true; openBtn.setAttribute("aria-disabled", "true"); openBtn.onclick = null;
    }
  }
  let ctaBound = false;
  function initCtaScroll() {
    const bar = $("#ctaBar"); if (!bar || ctaBound) return; ctaBound = true;
    const SHOW_AT = 12; let shown = null, raf = 0;
    function update() {
      raf = 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight > SHOW_AT + 40;
      const show = !scrollable || y > SHOW_AT;
      if (show === shown) return; shown = show;
      bar.classList.toggle("tucked", !show);
      if (show) bar.removeAttribute("inert"); else bar.setAttribute("inert", "");
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    window.addEventListener("load", update);
    bar._update = update;
    update();
  }

  /* ---------------- 시트 설정(선택) 불러오기 ---------------- */
  let manualConfig = false;
  let _cfgLoading = null;   // 진행 중인 config 요청 — 중복 호출은 같은 요청을 공유
  let _cfgFetchedAt = 0;    // 마지막으로 시트 설정을 받아온 시각(ms)
  /* opts.maxAge: 이 시간(ms) 안에 받아온 설정이 있으면 네트워크를 다시 부르지 않음
     opts.live: 실행 중 갱신일 때 화면도 다시 그림 */
  function loadSheetConfig(opts) {
    if (!CFG.booking.scriptUrl || manualConfig) return Promise.resolve(false);
    if (_cfgLoading) return _cfgLoading;
    const maxAge = (opts && typeof opts.maxAge === "number") ? opts.maxAge : 0;
    if (maxAge > 0 && _cfgFetchedAt && (Date.now() - _cfgFetchedAt) < maxAge) return Promise.resolve(false);
    _cfgLoading = (async () => {
      try {
        const u = new URL(CFG.booking.scriptUrl);
        u.searchParams.set("action", "config");
        u.searchParams.set("_t", String(Date.now()));   // 브라우저·중간 캐시에 이전 응답이 남지 않도록
        const r = await fetch(u.toString(), { cache: "no-store" });
        const j = await r.json();
        _cfgFetchedAt = Date.now();
        if (manualConfig) return false;
        if (j && j.ok && j.config) {
          const changed = applySheetConfig(j.config);
          if (changed && opts && opts.live) redrawAfterConfigChange();
          return changed;
        }
      } catch (_) {
        /* 받지 못하면 마지막으로 받아 둔 설정으로 계속 동작 */
      } finally { _cfgLoading = null; }
      return false;
    })();
    return _cfgLoading;
  }
  /* 시트 설정이 실행 중에 바뀌면 이미 그려진 화면도 맞춰 갱신(보던 탭 유지) */
  function redrawAfterConfigChange() {
    if (sheet) { renderCtaBar(); return; }   // 예매 시트 작성 중이면 하단 버튼만 갱신
    const at = activeTab;
    renderApp();
    activeTab = at; markChips();
  }
  function applySheetConfig(map) {
    const before = JSON.stringify(CFG);
    const rows = (CFG.performance.rows || []);
    const setRow = (k, v) => { if (v === undefined || v === null || v === "") return; const r = rows.find((x) => x.key === k); if (r) r.value = String(v); };
    if (map["performance.eyebrow"]) CFG.performance.eyebrow = map["performance.eyebrow"];
    if (map["performance.title"]) CFG.performance.title = map["performance.title"];
    if (map["performance.byline"]) CFG.performance.byline = map["performance.byline"];
    if (map["performance.notice"]) CFG.performance.notice = map["performance.notice"];
    setRow("period", map["performance.period"]); setRow("hours", map["performance.hours"]);
    setRow("runtime", map["performance.runtime"]); setRow("price", map["performance.price"]);
    setRow("venue", map["performance.venue"]);
    const setSlide = (i, v) => { if (!v) return; if (CFG.hero.slides[i]) CFG.hero.slides[i].src = v; else CFG.hero.slides.push({ src: v, alt: "" }); };
    setSlide(0, map["hero.poster"]); setSlide(1, map["hero.group"]);
    if (map["hero.shareImage"]) CFG.hero.shareImage = map["hero.shareImage"];
    if (map["detail.image1"] && CFG.detail.images[0]) CFG.detail.images[0].src = map["detail.image1"];
    if (map["detail.synopsis"] !== undefined && map["detail.synopsis"] !== null && String(map["detail.synopsis"]).trim() !== "") {
      // 시트 셀의 실제 줄바꿈과 사용자가 직접 쓴 \n 두 글자 모두 줄바꿈으로 표시
      CFG.detail.synopsis = String(map["detail.synopsis"]).replace(/\\n/g, "\n");
      refreshDetailPane();
    }
    if (map["site.shareTitle"]) CFG.site.shareTitle = map["site.shareTitle"];
    if (map["site.shareDescription"]) CFG.site.shareDescription = map["site.shareDescription"];
    if (map["booking.enabled"] !== undefined && map["booking.enabled"] !== "") CFG.booking.enabled = !/^(false|0|no|off|마감)$/i.test(String(map["booking.enabled"]).trim());
    if (map["booking.openLabel"]) CFG.booking.openLabel = map["booking.openLabel"];
    if (map["booking.closedLabel"]) CFG.booking.closedLabel = map["booking.closedLabel"];
    if (map["booking.manageLabel"]) CFG.booking.manageLabel = map["booking.manageLabel"];
    if (map["booking.closed"] !== undefined && map["booking.closed"] !== null && String(map["booking.closed"]).trim() !== "") CFG.booking.closed = parseBookingClosed(map["booking.closed"]);
    if (map["booking.closedMessage"]) CFG.booking.closedMessage = String(map["booking.closedMessage"]);
    return JSON.stringify(CFG) !== before;
  }

  /* ---------------- 전체 렌더 ---------------- */
  function renderApp() {
    renderPoster();
    renderHead();
    renderTabs();
    renderCtaBar();
    requestAnimationFrame(() => {
      $("#fullcast").style.setProperty("--fc-top", ($("#tabs") ? $("#tabs").offsetHeight : 64) + "px");
      if (typeof $("#fullcast")._draw === "function") $("#fullcast")._draw();
      const bar = $("#ctaBar"); if (bar && bar._update) bar._update();
    });
  }

  /* ---------------- 시작 ---------------- */
  async function init() {
    ensureKakaoSdk();
    renderApp();
    initCtaScroll();
    if (!$("#shareTop")._bound) { $("#shareTop")._bound = true; $("#shareTop").onclick = shareSite; }
    await loadSheetConfig();
    renderApp();
    if ($("#castbody")) renderCastPane();
    // 구글 시트 등 다른 앱에 다녀와 페이지로 돌아오면 시트 설정을 다시 확인 — ON/OFF 변경이 새로고침 없이 반영
    const recheckConfig = () => {
      if (document.hidden || manualConfig) return;
      loadSheetConfig({ live: true, maxAge: 1000 });
    };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) recheckConfig(); });
    window.addEventListener("pageshow", (e) => { if (e.persisted) recheckConfig(); });
    window.addEventListener("focus", recheckConfig);
    window.addEventListener("load", () => setTimeout(() => { $$('#sec-detail img[loading="lazy"]').forEach((im) => { im.loading = "eager"; }); }, 1500));
    window.addEventListener("resize", () => { const host = $("#fullcast"); if (host) host.style.setProperty("--fc-top", ($("#tabs") ? $("#tabs").offsetHeight : 64) + "px"); }, { passive: true });
  }

  // editor.html 미리보기용 — 수정한 설정을 그대로 받아 다시 그림
  window.addEventListener("message", (ev) => {
    if (!ev.data || ev.data.type !== "site-config-preview") return;
    manualConfig = true;
    CFG = normalize(ev.data.config);
    fcState.session = null;
    renderApp();
    if ($("#castbody")) renderCastPane();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
