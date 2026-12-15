/* Student UI: anonymous registration, QR presentation and lifecycle sync. */
(() => {
  "use strict";
  const text = window.StampTourText;
  const ui = window.StampTourUI.create("student");
  const {
    root,
    panel,
    state,
    logs,
    config,
    booths,
    colors,
    I,
    E,
    brand,
    statusbar,
    sparks,
    rankData,
    maskName,
    podium,
    credits,
    loginArt,
    mount,
    render,
    persist,
    toast,
    showModal,
    closeModal,
  } = ui;

  function studentLogin() {
    const sConf = text.section("student");
    const aConf = window.APP_CONFIG?.auth || {};
    const title = sConf.loginTitle;
    const desc = sConf.loginDesc;
    const btnText = sConf.loginButton;
    const placeholder = aConf.studentIdPlaceholder || "학번을 입력하세요 (예: 20101)";
    const help = aConf.studentIdHelp || "4~8자리 숫자 학번";

    return `<article class="ft-phone"><div class="ft-login">${brand()}${loginArt("student")}<div class="ft-login-title"><h1>${title}</h1><p>${E(desc)}</p></div><form class="ft-form" data-form="student"><label for="ft-student-id">${E(text.get("student.studentIdLabel"))}<input id="ft-student-id" name="studentId" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="${E(placeholder)}"><small>${E(help)}</small></label><label for="ft-student-name">${E(text.get("student.studentNameLabel"))}<input id="ft-student-name" name="name" maxlength="20" autocomplete="off" placeholder="${E(text.get("student.studentNamePlaceholder"))}"></label><div class="ft-error" role="alert"></div><button type="submit" class="ft-primary cursor-interaction">${E(btnText)} ${I("arrow-right")}</button></form><p class="ft-small-note">${E(text.get("student.introNote"))}</p></div></article>`;
  }

  function progress() {
    const n = state.stamps.length;
    const label = text.get("student.progressLabel");
    return `<section class="ft-progress-card"><div class="ft-progress-top"><div><span class="ft-progress-label">${E(label)}</span><div class="ft-count">${n}<span> / ${booths.length}</span></div></div><div class="ft-progress-sticker" aria-hidden="true">${I((booths.length > 0 && n === booths.length) ? "party-popper" : "sparkles")}</div></div><div class="ft-progress" role="progressbar" aria-label="스탬프 수집" aria-valuemin="0" aria-valuemax="${booths.length}" aria-valuenow="${n}"><div style="width:${(booths.length ? n / booths.length : 0) * 100}%"></div></div><div class="ft-progress-note"><span>${E(booths.length > 0 && n === booths.length ? text.get("student.allCollected") : text.get("student.remaining", { count: booths.length - n }))}</span><span>${Math.round((booths.length ? n / booths.length : 0) * 100)}%</span></div></section>`;
  }

  function guidanceItems(kind) {
    return guidance.filter(item => item.kind === kind).map(item => `
      <article class="ft-guidance-item">
        <h3>${E(item.title)}</h3>
        <p>${E(item.body)}</p>
      </article>`).join("");
  }

  function guidanceSection(kind, title) {
    const items = guidanceItems(kind);
    return items ? `<section class="ft-guidance-section" aria-label="${E(title)}"><h2>${title}</h2>${items}</section>` : "";
  }

  function completionPrize() {
    return guidanceItems("prize") || text.get("completion.prizeNote");
  }

  function stampGrid() {
    const cConf = text.section("completion");
    const sConf = text.section("student");
    const bannerTitle = cConf.bannerTitle;
    const bannerBtn = cConf.bannerButton;
    const heading = sConf.gridHeading;
    const empty = sConf.emptyBooths;

    return `${guidanceSection("notice", text.get("student.notices"))}${guidanceSection("prize", text.get("student.prizes"))}<section>${(booths.length > 0 && state.stamps.length === booths.length) ? `<div class="ft-complete-banner">${I("party-popper")}<b>${E(bannerTitle)}</b><button type="button" class="cursor-interaction" data-action="complete">${E(bannerBtn)}</button></div>` : ""}<div class="ft-section-heading ft-booth-heading"><h2>${E(heading)}</h2><div class="ft-booth-heading-actions"><span>${E(text.get("student.boothCount", { count: booths.length }))}</span>${ui.boothSortControls()}</div></div><div class="ft-booth-grid">${!booths.length ? `<div class="ft-empty">${E(empty)}</div>` : ""}${ui.orderedBooths().map(({ booth: b, index: i }) => `<div class="ft-stamp-card ${state.stamps.includes(b.id) ? "done" : ""}" style="--sticker-color:${colors[i % 4]};--tilt:${[-8, 6, -5, 5][i % 4]}deg" aria-label="${E(b.name)}, ${E(b.location)}, ${state.stamps.includes(b.id) ? "방문 완료" : "방문 전"}">${state.stamps.includes(b.id) ? `<span class="ft-stamp-check">${I("circle-check")}</span>` : ""}<span class="ft-sticker">${I(b.icon)}</span><h3>${E(b.name)}</h3><span class="ft-location">${I("map-pin")}${E(b.location || (sConf.locationDefault || text.get("student.locationDefault")))}</span></div>`).join("")}</div></section>`;
  }

  function studentRanking() {
    const rows = rankData(), me = state.myRank;
    return `${state.rankingLoading ? `<p class="ft-small-note" role="status">랭킹을 불러오고 있어요…</p>` : ""}${state.rankingError ? `<p class="ft-alert" role="alert">${E(state.rankingError)}</p>` : ""}${!state.rankingLoading && !state.rankingError && !rows.length ? `<div class="ft-empty">아직 적립된 랭킹이 없어요.</div>` : ""}${podium()}<section class="ft-my-rank"><div><span class="ft-eyebrow">${E(state.studentName)}님의 현재 순위</span><div><strong>${me ? me.rank + "위" : state.stamps.length ? "집계 전" : "순위 외"}</strong></div></div><div><span class="ft-eyebrow">모은 스탬프</span><div><b>${state.stamps.length}개</b></div></div></section><div class="ft-section-heading"><h2>스탬프 랭킹 TOP 20</h2><button type="button" class="ft-icon-button cursor-interaction" aria-label="랭킹 새로고침" data-action="refresh">${I("rotate-cw")}</button></div>${rows
      .slice(0, 20)
      .map(
        (p) =>
          `<div class="ft-rank-row"><span>${p.rank}</span><span>${E(p.name)}<small>${E(p.id)}</small></span><b>${p.count}개</b></div>`,
      )
      .join(
        "",
      )}<p class="ft-rules">상단 시상대는 순위별 대표 학생과 함께 오른 인원수를 표시해요. 스탬프가 많은 순서로 집계하고, 동점이면 마지막 스탬프를 먼저 모은 학생이 앞서요.</p>${guidanceSection("prize", text.get("student.prizes")) || `<p class="ft-rules">${text.get("completion.prizeNote")}</p>`}`;
  }

  function clubRanking() {
    const rows = state.clubRanking;
    const icons = new Map(booths.map(booth => [booth.id, booth.icon]));
    const status = state.clubRankingLoading
      ? `<p class="ft-small-note" role="status">동아리 랭킹을 불러오고 있어요…</p>`
      : state.clubRankingError
        ? `<div class="ft-alert" role="alert">${E(state.clubRankingError)}<button type="button" class="ft-link-button" data-action="refresh">${E(text.get("common.retry"))}</button></div>`
        : !rows.length
          ? `<div class="ft-empty">아직 등록된 동아리 부스가 없어요.</div>`
          : !rows.some(row => row.count > 0)
            ? `<p class="ft-small-note" role="status">아직 방문 기록이 없어요. 첫 스탬프를 모아 랭킹을 시작해 보세요!</p>` : "";
    return `<section class="ft-club-ranking" aria-label="동아리 방문 랭킹">
      ${podium(false, "club") || `<div class="ft-club-ranking-hero">${sparks()}<span class="ft-chip">${I("trophy")}CLUB RANKING</span><h2>오늘의 <span class="ft-highlight">인기 동아리</span></h2><p>어떤 동아리를 가장 많이 만났을까요?<br>스탬프를 받은 학생이 많은 순서예요.</p></div>`}
      <div class="ft-section-heading"><h2>동아리 랭킹</h2><button type="button" class="ft-icon-button cursor-interaction" aria-label="동아리 랭킹 새로고침" data-action="refresh" ${state.clubRankingLoading ? "disabled" : ""}>${I("rotate-cw")}</button></div>
      ${status}
      ${rows.length ? `<ol class="ft-club-ranking-list" role="list">${rows.map(row => `<li class="ft-club-rank${row.rank && row.rank <= 3 ? ` ft-club-rank-top ft-club-rank-${row.rank}` : ""}" data-club-id="${E(row.id)}"><span class="ft-club-rank-position" aria-label="${row.rank ? `${row.rank}위` : "방문 기록 없음"}">${row.rank || "—"}</span><span class="ft-club-rank-icon" aria-hidden="true">${I(icons.get(row.id) || service.defaultBoothIcon)}</span><div class="ft-club-rank-info"><h3>${E(row.name)}</h3><span>${I("map-pin")}${E(row.location || text.get("student.locationDefault"))}</span></div><div class="ft-club-rank-count"><b>${row.count.toLocaleString(text.locale)}<small>명</small></b><span>방문 학생</span></div></li>`).join("")}</ol>` : ""}
      <p class="ft-rules">방문 학생 수가 같으면 공동 순위예요. 아직 방문 기록이 없는 동아리는 순위 없이 표시해요.</p>
    </section>`;
  }

  function student() {
    if (state.role === "student" && state.page === "login") return studentLogin();
    const fConf = window.APP_CONFIG?.festival || {};
    const mConf = text.section("menu");
    const sConf = text.section("student");

    const heroSubtitle = fConf.heroSubtitle || "모으는 재미가 있는 동아리 발표회";
    const heroTitle = fConf.heroTitle || "우리 동아리의<br><span class=\"ft-highlight\">반짝이는 순간들!</span>";
    const heroSticker = fConf.heroSticker || "LET'S<br>COLLECT!";

    const tabMain = mConf.main;
    const tabRanking = mConf.ranking;
    const tabClubs = mConf.clubs;
    const creditsLabel = mConf.credits;

    const scanBtn = sConf.scanButton;
    const qrDesc = sConf.qrModalDesc;
    const copyright = fConf.copyright || "";

    return `<article class="ft-phone ft-student-app">${statusbar()}<header class="ft-header">${brand()}<button type="button" class="ft-avatar-button cursor-interaction" data-action="student-login" aria-label="학생 계정 전환">${E(state.studentName.slice(1, 2) || "나")}</button></header><main class="ft-content">${state.studentTab === "main" ? `<section class="ft-hero"><p class="ft-eyebrow">${E(heroSubtitle)}</p><h1>${heroTitle}</h1><span class="ft-hero-sticker" aria-hidden="true">${heroSticker}</span></section>${progress()}` : ""}<nav class="ft-tabs" role="tablist" aria-label="학생 메뉴">${[
      ["main", tabMain],
      ["ranking", tabRanking],
      ["clubs", tabClubs],
    ]
      .map(
        ([k, label]) =>
          `<button type="button" class="cursor-interaction" role="tab" aria-selected="${state.studentTab === k}" aria-controls="ft-student-tab-panel" id="ft-student-tab-${k}" data-action="student-tab" data-tab="${k}">${label}</button>`,
      )
      .join(
        "",
      )}</nav><div role="tabpanel" id="ft-student-tab-panel" aria-labelledby="ft-student-tab-${state.studentTab}">${state.studentTab === "ranking" ? studentRanking() : state.studentTab === "clubs" ? clubRanking() : stampGrid()}</div></main><div class="ft-bottom ft-student-qr-dock"><button type="button" class="ft-primary cursor-interaction" data-action="present-qr">${I("qr-code")}${E(scanBtn)}</button><p class="ft-small-note" style="text-align:center;margin:6px 0 0">${E(qrDesc)}</p></div><footer class="ft-student-footer"><button type="button" class="ft-link-button cursor-interaction" data-action="credits" aria-haspopup="dialog">${E(creditsLabel)}</button><p class="ft-small-note">${E(copyright)}</p></footer></article>`;
  }

  // Reserve the actual dock height, including wrapped text and device safe areas.
  let qrDockObserver = null;
  function syncQrDock() {
    qrDockObserver?.disconnect();
    const dock = panel.querySelector(".ft-student-qr-dock");
    if (!dock) return;
    const measure = () => {
      const height = Math.ceil(dock.getBoundingClientRect().height);
      if (height) panel.style.setProperty("--ft-qr-dock-height", `${height}px`);
    };
    measure();
    if (window.ResizeObserver) {
      qrDockObserver = new window.ResizeObserver(measure);
      qrDockObserver.observe(dock);
    }
  }

  // ---------------------------------------------------------
  // 📱 스마트 감지 폴링 엔진 (학생 QR 제시 중 1.5초 간격 체크)
  // ---------------------------------------------------------
  let qrPollingTimer = null;
  let qrPollingTimeout = null;
  let qrPollingVersion = 0;

  function stopQrPolling() {
    ++qrPollingVersion;
    if (qrPollingTimer) { clearInterval(qrPollingTimer); qrPollingTimer = null; }
    if (qrPollingTimeout) { clearTimeout(qrPollingTimeout); qrPollingTimeout = null; }
  }

  function playSuccessChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") ctx.resume();
      const notes = [{ f: 587.33, d: 0.1, t: 0.0 }, { f: 880.00, d: 0.25, t: 0.1 }];
      notes.forEach(n => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.f, ctx.currentTime + n.t);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + n.t);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.t + n.d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + n.t);
        osc.stop(ctx.currentTime + n.t + n.d);
      });
    } catch (_) {}
  }

  function startQrPolling() {
    stopQrPolling();
    const current = activeStudent, ticket = qrPollingVersion;
    const prevCount = state.stamps.length;
    let checking = false;
    qrPollingTimer = setInterval(async () => {
      if (checking || !current || current !== activeStudent || ticket !== qrPollingVersion) return;
      checking = true;
      try {
        const freshStamps = await service.studentStamps(current.id);
        if (current !== activeStudent || ticket !== qrPollingVersion) return;
        const known = new Set(booths.map(b => b.id));
        const currentValidStamps = [...new Set(freshStamps.map(s => s.club_id).filter(id => known.has(id)))];
        
        if (currentValidStamps.length > prevCount) {
          stopQrPolling();
          state.stamps = currentValidStamps;
          
          const statusEl = document.getElementById("ft-qr-polling-status");
          if (statusEl) {
            statusEl.innerHTML = `<span style="color:#059669;font-weight:700">🎉 ${E(text.get("student.stampEarned"))}</span>`;
          }
          
          playSuccessChime();
          if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches && window.confetti) {
            window.confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
          }

          toast(`${text.get("student.stampEarned")} 🎉`);

          const successTicket = qrPollingVersion;
          setTimeout(async () => {
            if (current !== activeStudent || successTicket !== qrPollingVersion) return;
            await closeModal(false);
          }, 1400);
        }
      } catch (_) { /* 일시적 연결 실패는 다음 주기에 재시도합니다. */ }
      finally { checking = false; }
    }, 1500);

    qrPollingTimeout = setTimeout(() => {
      stopQrPolling();
      const status = document.getElementById("ft-qr-polling-status");
      if (status) status.textContent = "자동 확인이 끝났어요. QR 창을 닫고 다시 열어 주세요.";
    }, 60000);
  }

  function openStudentModal(kind) {
    if (kind === "present-qr") {
      const sConf = text.section("student");
      const modalTitle = sConf.qrModalTitle;
      const modalDesc = sConf.qrModalDesc;
      const modalHint = sConf.qrModalHint;

      showModal(
        modalTitle,
        `<div style="text-align:center;">
          <div style="display:inline-flex;align-items:center;gap:6px;background:#f1f5f9;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;color:#334155;margin-bottom:8px;">
            <span>${E(activeStudent.id)}</span>
            <span>·</span>
            <span>${E(activeStudent.name)}</span>
          </div>
          <div id="ft-student-qr-container" style="display:flex;justify-content:center;align-items:center;background:#fff;border-radius:16px;padding:12px;margin:8px auto;width:176px;height:176px;box-shadow:0 2px 12px rgba(0,0,0,0.06);border:1px solid #e2e8f0;"></div>
          <div id="ft-qr-polling-status" class="ft-small-note" style="text-align:center;color:#0284c7;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#0ea5e9;"></span>
            ${E(text.get("student.qrWaiting"))}
          </div>
          <p class="ft-small-note" style="text-align:center;color:#64748b;margin-top:6px;line-height:1.4;">
            ${E(modalDesc)}<br>${E(modalHint)}
          </p>
        </div>`
      );

      const current = activeStudent, ticket = qrPollingVersion;
      setTimeout(() => {
        const qrEl = document.getElementById("ft-student-qr-container");
        if (!qrEl || current !== activeStudent || ticket !== qrPollingVersion) return;
        if (qrEl && typeof window.QRCode === "function") {
          qrEl.innerHTML = "";
          new QRCode(qrEl, {
            text: `STAMP:${activeStudent.id}`,
            width: 152,
            height: 152,
            colorDark: "#0f172a",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
          });
        }
        startQrPolling();
      }, 50);

    } else if (kind === "complete") {
      const cConf = text.section("completion");
      const cModalTitle = cConf.modalTitle;
      const cModalDesc = cConf.modalDesc;

      showModal(
        "완주를 축하해요",
        `<div class="ft-celebration">${sparks()}<div class="ft-place ft-place-1"><div class="ft-medal-art"><span class="ft-crown">${I("crown")}</span><div class="ft-medal-seal">${I("sparkles")}</div></div></div><h3>${cModalTitle}</h3><p>${E(state.studentName)}님, ${booths.length}개 부스를 모두 만났어요.<br>${cModalDesc}</p><div class="ft-prize-note" id="ft-completion-prize">${completionPrize()}</div><button type="button" class="ft-primary cursor-interaction" data-action="close-modal">${E(text.get("student.returnToBoard"))}</button></div>`,
      );
    }
  }


  const service = window.StampTourService;
  let activeStudent = null, boardVersion = 0, rankingVersion = 0, clubRankingVersion = 0;
  let pageLeaving = false;
  let guidance = [], guidanceVersion = 0;
  async function loadGuidance() {
    const student = activeStudent, ticket = ++guidanceVersion;
    let rows;
    try {
      rows = await service.eventGuidance();
    } catch (_) {
      return;
    }
    if (student !== activeStudent || ticket !== guidanceVersion || pageLeaving) return;
    if (JSON.stringify(rows) === JSON.stringify(guidance)) return;
    guidance = rows;
    render();
    const prize = root.querySelector("#ft-completion-prize");
    if (prize) prize.innerHTML = completionPrize();
  }

  async function loadBoard(refreshClubs = true) {
    if (!activeStudent) return false;
    const current = activeStudent, ticket = ++boardVersion;
    if (refreshClubs) void loadGuidance();
    try {
      const [clubs, stamps] = await Promise.all([
        refreshClubs ? service.clubs() : Promise.resolve([...booths]),
        service.studentStamps(current.id),
      ]);
      if (current !== activeStudent || ticket !== boardVersion) return false;
      booths.splice(0, booths.length, ...clubs);
      const known = new Set(clubs.map(booth => booth.id));
      state.stamps = [...new Set(stamps.map(stamp => stamp.club_id).filter(id => known.has(id)))];
      state.error = "";
      render();
      const completed = booths.length > 0 && state.stamps.length === booths.length;
      const key = `celebrated_${current.id}`;
      if (completed && !sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "true");
        openStudentModal("complete");
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) window.confetti?.({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
      return true;
    } catch (error) {
      if (current === activeStudent && ticket === boardVersion) { state.error = error.message; render(); }
      return false;
    }
  }
  async function onModalClose() {
    const wasQr = !!document.getElementById("ft-student-qr-container");
    stopQrPolling();
    if (!wasQr || !activeStudent || pageLeaving || document.visibilityState !== "visible") return;
    const current = activeStudent;
    await loadBoard(false);
    if (current !== activeStudent) return;
    if (state.studentTab === "ranking") await loadRanking();
    else if (state.studentTab === "clubs") await loadClubRanking();
  }
  async function loadRanking() {
    if (!activeStudent) return;
    const current = activeStudent, ticket = ++rankingVersion;
    state.rankingLoading = true; state.rankingError = ""; render();
    try {
      const data = await service.studentRanking(current.id);
      if (current !== activeStudent || ticket !== rankingVersion) return;
      state.myRank = data.mine;
      state.rankingError = data.podiumError;
      state.ranking = data.top.map(row => ({ rank: Number(row.rank), name: row.masked_name, id: row.masked_student_id, count: Number(row.stamp_count), masked: true }));
      state.studentPodium = data.podium.map(row => ({ rank: Number(row.rank), name: row.masked_name, id: row.masked_student_id, count: Number(row.stamp_count), memberCount: Number(row.member_count), masked: true }));
    } catch (error) {
      if (current === activeStudent && ticket === rankingVersion) { state.ranking = []; state.studentPodium = []; state.myRank = null; state.rankingError = error.message; }
    } finally {
      if (current === activeStudent && ticket === rankingVersion) { state.rankingLoading = false; render(); }
    }
  }
  async function loadClubRanking() {
    if (!activeStudent) return;
    const current = activeStudent, ticket = ++clubRankingVersion;
    state.clubRankingLoading = true; state.clubRankingError = ""; render();
    try {
      const rows = await service.clubRanking();
      if (current !== activeStudent || ticket !== clubRankingVersion) return;
      state.clubRanking = rows;
    } catch (error) {
      if (current === activeStudent && ticket === clubRankingVersion) {
        state.clubRanking = []; state.clubRankingError = error.message;
      }
    } finally {
      if (current === activeStudent && ticket === clubRankingVersion) { state.clubRankingLoading = false; render(); }
    }
  }
  async function submitForm(form) {
    const data = new FormData(form), error = form.querySelector(".ft-error");
    if (form.dataset.form === "student") {
      const id = String(data.get("studentId") || "").trim(), name = String(data.get("name") || "").trim();
      const idPattern = new RegExp(window.APP_CONFIG?.auth?.studentIdPattern || "^\\d{4,8}$");
      if (!idPattern.test(id)) {
        error.textContent = `학번 형식을 확인해 주세요. (${window.APP_CONFIG?.auth?.studentIdHelp || "학번 입력"})`;
        return;
      }
      if (!name) { error.textContent = "이름을 입력해 주세요."; return; }
      const student = { id, name };
      await service.studentLogin(student);
      localStorage.setItem("student_session", JSON.stringify(student));
      activeStudent = student; state.studentId = id; state.studentName = name;
      state.stamps = []; state.ranking = []; state.studentPodium = []; state.myRank = null; state.page = "app"; state.studentTab = "main";
      state.clubRanking = []; state.clubRankingLoading = false; state.clubRankingError = "";
      render(); await loadBoard(); toast(`${name}님, 투어를 시작해요!`);
    }
  }
  async function init() {
    activeStudent = service.savedStudent();
    if (!activeStudent) { state.page = "login"; state.ready = true; render(); return; }
    try {
      await service.studentLogin(activeStudent);
      state.studentId = activeStudent.id; state.studentName = activeStudent.name;
      state.page = "app"; state.ready = true; render();
      await loadBoard();
      if (state.studentTab === "ranking") await loadRanking();
      else if (state.studentTab === "clubs") await loadClubRanking();
    } catch (error) {
      activeStudent = null; state.page = "login"; state.ready = true; state.error = error.message; render();
    }
  }
  mount({
    view: student, onSubmit: submitForm, onRender: syncQrDock,
    onModalClose,
    onRefresh: () => state.studentTab === "clubs" ? loadClubRanking() : loadRanking(),
    async onAction(action, button) {
      if (action === "student-tab") {
        state.studentTab = button.dataset.tab; render();
        panel.querySelector(`[data-tab="${state.studentTab}"]`)?.focus();
        if (state.studentTab === "ranking") await loadRanking();
        else if (state.studentTab === "clubs") await loadClubRanking();
      } else if (action === "student-login") {
        stopQrPolling();
        localStorage.removeItem("student_session");
        activeStudent = null; ++boardVersion; ++rankingVersion; ++clubRankingVersion;
        state.stamps = []; state.ranking = []; state.studentPodium = []; state.myRank = null; state.page = "login"; state.error = "";
        state.clubRanking = []; state.clubRankingLoading = false; state.clubRankingError = "";
        render();
      } else if (["complete", "present-qr"].includes(action)) {
        if (!booths.length && action !== "complete") { toast("부스 목록을 먼저 불러와 주세요."); return; }
        openStudentModal(action);
      } else if (action === "retry") {
        if (activeStudent) await loadBoard(); else await init();
      }
    },
  });
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible") { closeModal(false); return; }
    if (activeStudent) {
      await loadBoard();
      if (state.studentTab === "ranking") await loadRanking();
      else if (state.studentTab === "clubs") await loadClubRanking();
    }
  });
  window.addEventListener("pagehide", () => { pageLeaving = true; closeModal(false); qrDockObserver?.disconnect(); });
  window.addEventListener("pageshow", () => { pageLeaving = false; syncQrDock(); });
  init();
})();
