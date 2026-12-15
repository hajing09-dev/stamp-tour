/* Administration, booth management and realtime reporting. */
(() => {
  "use strict";
  const text = window.StampTourText;
  const ui = window.StampTourUI.create("admin");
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
    statusbar,
    totals,
    rankData,
    podium,
    mount,
    render,
    toast,
  } = ui;

  const burstTitle = text.get("admin.burstTitle");
  const reviewStatusLabels = {
    GRANTS_PAUSED: text.get("admin.pauseGrants"), GRANTS_RESUMED: text.get("admin.resumeGrants"), GRANTS_REVOKED: text.get("admin.revokeGrants"),
  };
  const grantFailureLabels = { ALREADY_STAMPED: "중복 지급", ERROR_EXPIRED_CODE: "코드 만료" };

  function burstButton(id, label, className = "ft-log-badge alert", beforeId = "") {
    return `<button type="button" class="${className}" data-action="review-burst" data-alert="${E(id)}" data-before="${E(beforeId)}">${E(label)}</button>`;
  }

  function burstHistoryButton(boothId, label, className = "ft-link-button", beforeId = "") {
    return `<button type="button" class="${className}" data-action="burst-history" data-booth="${E(boothId)}" data-before="${E(beforeId)}">${E(label)}</button>`;
  }

  function stampHistoryButton(boothId, label, className = "ft-link-button", studentId = "", beforeId = "") {
    return `<button type="button" class="${className}" data-action="stamp-history" data-booth="${E(boothId)}" data-student="${E(studentId)}" data-before="${E(beforeId)}">${E(label)}</button>`;
  }

  function logRows() {
    const warning = state.logsError ? `<div class="ft-alert" role="alert">${E(state.logsError)}<button type="button" class="ft-link-button" data-action="retry">${E(text.get("common.retry"))}</button></div>` : "";
    if (!logs.length)
      return warning || `<div class="ft-empty">${I("inbox")}<p>${state.logsCleared ? "화면을 비웠어요." : "아직 지급 기록이 없어요."}</p></div>`;
    const shown = state.logsExpanded ? logs : logs.slice(0, 6);
    const rows = shown.map(log => {
      const actionLabel = reviewStatusLabels[log.status];
      const badge = log.burst_count ? burstButton(log.id, burstTitle)
        : actionLabel && log.related_alert_id ? burstButton(log.related_alert_id, actionLabel)
        : actionLabel ? `<span class="ft-log-badge alert">${E(actionLabel)}</span>`
        : log.revoked_at ? '<span class="ft-log-badge alert">취소된 지급</span>'
        : `<span class="ft-log-badge ${log.status === "SUCCESS" ? "" : "fail"}">${log.status === "SUCCESS" ? "지급 완료" : "지급 실패"}</span>`;
      const boothName = booths.find(booth => booth.id === log.club_id)?.name || log.club_id || "시스템";
      return `<div class="ft-log-row"><span class="ft-log-time">${E(log.time)}</span><div><div class="ft-log-top"><b>${E(boothName)}</b>${badge}</div><span class="ft-log-message">${E(log.message)}</span></div></div>`;
    }).join("");
    return `${warning}${rows}${logs.length > 6 ? `<button type="button" class="ft-link-button cursor-interaction" style="width:100%;margin-top:9px" data-action="expand-logs">${state.logsExpanded ? "기록 접기" : `이전 기록 ${logs.length - 6}건 더 보기`}${I(state.logsExpanded ? "chevron-up" : "chevron-down")}</button>` : ""}`;
  }

  function boothRows(counts) {
    return ui.orderedBooths().map(({ booth, index: i }) => `
      <div class="ft-admin-booth">
        <div class="ft-admin-booth-left">
          <span class="ft-admin-booth-icon" style="background:${colors[i % 4]}">${I(booth.icon)}</span>
          <div><h3>${E(booth.name)}</h3><small>${E(booth.location)}${booth.pausedAlertId ? " · 지급 정지 중" : ""}</small></div>
        </div>
        <div class="ft-admin-booth-actions">
          <div class="ft-admin-booth-count">${counts[i] ?? "—"}명<small>지급 완료</small></div>
          <button type="button" class="ft-link-button" data-action="edit-booth" data-booth="${E(booth.id)}" aria-label="${E(booth.name)} ${E(text.get("admin.boothManage"))}">${E(text.get("admin.boothManage"))}</button>
        </div>
      </div>`).join("");
  }

  function dashboard() {
    const t = totals();
    const adConf = text.section("admin");
    const festConf = window.APP_CONFIG?.festival || {};

    const title = adConf.title;
    const desc = adConf.desc;
    const sticker = festConf.adminHeaderSticker || "GOOD<br>CLUB DAY!";
    const metricStamps = adConf.metricTotalStamps;
    const metricParts = adConf.metricParticipants;
    const metricFail = adConf.metricFailed;
    const boothTitle = adConf.boothStatusTitle;
    const auditTitle = adConf.auditLogTitle;

    return `<div class="ft-admin-heading"><div><span class="ft-eyebrow">${E(config.eventName)}</span><h1>${title}</h1><p>${E(desc)}</p><button type="button" class="ft-secondary ft-guidance-manage" data-action="manage-guidance">${I("megaphone")}안내 문구 관리</button></div><span class="ft-header-sticker" aria-hidden="true">${sticker}</span></div><section class="ft-metrics" aria-label="행사 주요 지표">${[
      [t.stamps, "건", metricStamps, "stamp"],
      [booths.length, "개", "부스 수", "store"],
      [t.participants, "명", metricParts, "users"],
      [t.failed, "건", metricFail, "shield-alert"],
    ]
      .map(
        ([value, unit, label, icon]) =>
          `<div class="ft-metric"><div class="ft-metric-title"><span>${E(label)}</span>${I(icon)}</div><div class="ft-metric-value"><b>${value}</b><span>${unit}</span></div></div>`,
      )
      .join(
        "",
      )}</section><div class="ft-dashboard-grid"><section class="ft-admin-box"><div class="ft-section-heading ft-booth-heading"><h2>${E(boothTitle)}</h2><div class="ft-booth-heading-actions">${ui.boothSortControls()}<button type="button" class="ft-secondary" data-action="add-booth">${I("plus")}부스 추가</button></div></div>${boothRows(t.counts)}</section><section class="ft-admin-box"><div class="ft-section-heading"><h2>${E(auditTitle)}</h2><button type="button" class="ft-link-button cursor-interaction" data-action="clear-logs">화면 비우기</button></div>${logRows()}</section></div><p class="ft-admin-note">참여 학생은 스탬프를 한 개 이상 받은 학생 수예요.</p>`;
  }

  function mobileRankRows() {
    const rows = rankData().filter(
      (p) => !state.search || p.name.includes(state.search) || p.id.includes(state.search),
    );
    return rows.length
      ? rows
          .map(
            (p) =>
              `<div class="ft-rank-row"><span>${p.rank}</span><div><b>${E(p.name)}</b><div class="ft-eyebrow">${E(p.id)} · 최근 ${p.time}</div></div><b>${p.count}개</b></div>`,
          )
          .join("")
      : '<div class="ft-empty">검색 결과가 없어요.</div>';
  }

  function adminTableRows() {
    const rows = rankData().filter(
      (p) => !state.search || p.name.includes(state.search) || p.id.includes(state.search),
    );
    return rows.length
      ? rows
          .map(
            (p) =>
              `<tr><td>${p.rank <= 3 ? `<span class="ft-table-medal ${p.rank === 2 ? "silver" : p.rank === 3 ? "bronze" : ""}">${p.rank}</span>` : p.rank}</td><td>${E(p.id)}</td><td>${E(p.name)}</td><td><b>${p.count}개</b></td><td>${E(p.time)}</td></tr>`,
          )
          .join("")
      : '<tr><td colspan="5"><div class="ft-empty">검색 결과가 없어요.</div></td></tr>';
  }

  function adminRanking() {
    const adConf = text.section("admin");
    const placeholder = adConf.searchPlaceholder;

    return `${state.rankingLoading ? `<p class="ft-small-note" role="status">랭킹을 불러오고 있어요…</p>` : ""}${state.rankingError ? `<p class="ft-alert" role="alert">${E(state.rankingError)}</p>` : ""}<div class="ft-admin-heading"><div><span class="ft-eyebrow">${E(config.eventName)} </span><h1>학생 랭킹</h1><p>학생별 적립 수와 최근 적립 시각을 확인해요.</p></div></div><div class="ft-admin-fame">${podium(true)}</div><div class="ft-admin-box"><div class="ft-search-row"><label class="ft-search" for="ft-admin-search">${I("search")}<input id="ft-admin-search" value="${E(state.search)}" placeholder="${E(placeholder)}" aria-label="참여 학생 검색"></label><span class="ft-chip">총 참여 학생 ${totals().participants}명</span><button type="button" class="ft-secondary cursor-interaction" data-action="refresh">${I("rotate-cw")}새로고침</button></div><div class="ft-ranking-table-wrap"><table class="ft-ranking-table"><thead><tr><th>순위</th><th>학번</th><th>이름</th><th>스탬프 수</th><th>최근 적립</th></tr></thead><tbody id="ft-desktop-ranking-body">${adminTableRows()}</tbody></table></div><div class="ft-mobile-rank" id="ft-mobile-ranking-body">${mobileRankRows()}</div><p class="ft-admin-note">스탬프 수가 같으면 마지막 적립 시각이 빠른 학생이 앞에 표시돼요.</p></div>`;
  }

  function admin() {
    const desktop = state.adminDevice === "desktop";
    const adConf = text.section("admin");
    const mConf = text.section("menu");
    const tabDashboard = adConf.tabDashboard;
    const tabRanking = adConf.tabRanking;
    const creditsLabel = mConf.credits;
    const copyright = window.APP_CONFIG?.festival?.copyright || "";

    return `<article class="ft-admin-app ${desktop ? "ft-admin-desktop" : ""}">${desktop ? "" : statusbar()}<header class="ft-admin-top"><div class="ft-brand"><span class="ft-brandmark">${I("sparkles")}</span><div><span class="ft-header-label">${E(text.get("admin.roleLabel"))}</span>${E(config.eventName)}</div></div><button type="button" class="ft-secondary cursor-interaction" data-action="logout">${I("log-out")}로그아웃</button></header><div class="ft-admin-layout"><nav class="ft-sidebar" aria-label="관리자 메뉴">${desktop ? '<p class="ft-sidebar-label">운영 공간</p>' : ""}<button type="button" class="cursor-interaction" data-action="admin-tab" data-tab="dashboard" ${state.adminTab === "dashboard" ? 'aria-current="page"' : ""}>${I("layout-dashboard")}${E(tabDashboard)}</button><button type="button" class="cursor-interaction" data-action="admin-tab" data-tab="ranking" ${state.adminTab === "ranking" ? 'aria-current="page"' : ""}>${I("trophy")}${E(tabRanking)}</button><button type="button" class="cursor-interaction" data-action="credits">${I("heart-handshake")}${E(creditsLabel)}</button>${desktop ? `<div class="ft-sidebar-footer"><span>${I("sparkles")}</span><b>함께 만드는<br>반짝이는 하루.</b><p>CLUB FESTIVAL<br>총괄 관리자 전용</p></div>` : ""}</nav><main class="ft-admin-main">${state.adminTab === "ranking" ? adminRanking() : dashboard()}<p class="ft-small-note">${E(copyright)}</p></main></div>${desktop ? "" : ""}</article>`;
  }


  const service = window.StampTourService;
  let active = false, ending = false, booting = false, stops = [], refreshTimer = null;
  let epoch = 0, refreshFlight = null, refreshAgain = false, logGeneration = 0;
  const seenLogs = new Set();
  const guidanceKinds = { notice: text.get("student.notices"), prize: text.get("student.prizes") };
  let guidance = [];

  async function openStampHistory(booth, studentId = "", beforeId = "") {
    const ticket = epoch;
    ui.showModal(text.get("admin.stampHistory"), '<p role="status">지급 기록을 불러오고 있어요.</p>');
    const pending = root.querySelector(".ft-layer");
    try {
      const history = await service.boothStampHistory(booth.id, studentId, beforeId);
      if (!active || ticket !== epoch || !pending?.isConnected) return;
      const rows = history.records.map(stamp => {
        const student = stamp.student_id.split("@")[0];
        const studentLabel = stamp.student_name ? `${stamp.student_name} · ${student}` : student;
        return `<li>
          <div><strong>${E(studentLabel)}</strong><small>${E(new Date(stamp.created_at).toLocaleString(text.locale))}</small></div>
          <button type="button" class="ft-link-button ft-admin-delete" data-action="confirm-stamp-revoke"
            data-booth="${E(booth.id)}" data-stamp="${E(stamp.id)}" data-label="${E(studentLabel)}"
            data-student="${E(studentId)}" data-before="${E(beforeId)}">지급 취소</button>
        </li>`;
      }).join("");
      ui.showModal(text.get("admin.stampHistory"), `
        <p><strong>${E(booth.name)}</strong></p>
        <form class="ft-form ft-stamp-history-search" data-form="search-stamp-history" data-booth="${E(booth.id)}">
          <label for="ft-stamp-history-student">학번
            <input id="ft-stamp-history-student" name="student" value="${E(studentId)}" maxlength="10" placeholder="학번 입력">
          </label>
          <button type="submit" class="ft-secondary">검색</button>
          <div class="ft-error" role="alert"></div>
        </form>
        ${rows ? `<ul class="ft-burst-history">${rows}</ul>` : '<p class="ft-small-note">조회된 지급 기록이 없어요.</p>'}
        <div class="ft-burst-history-nav">
          <button type="button" class="ft-link-button" data-action="edit-booth" data-booth="${E(booth.id)}">${E(text.get("admin.editBooth"))}</button>
          ${burstHistoryButton(booth.id, text.get("admin.burstHistory"))}
          ${studentId || beforeId ? stampHistoryButton(booth.id, "전체 지급 기록") : ""}
          ${history.nextBeforeId ? stampHistoryButton(booth.id, "이전 기록", "ft-link-button", studentId, history.nextBeforeId) : ""}
        </div>`);
    } catch (error) {
      if (active && ticket === epoch && pending?.isConnected) {
        ui.showModal(text.get("admin.stampHistory"), `<p role="alert">${E(error.message)}</p>
          ${stampHistoryButton(booth.id, text.get("common.retry"), "ft-secondary", studentId, beforeId)}`);
      }
    }
  }

  function confirmStampRevoke(booth, { stamp, label, student, before }) {
    ui.showModal(text.get("admin.revokeGrants"), `
      <p><strong>${E(label)}</strong> 학생의 <strong>${E(booth.name)}</strong> 스탬프를 취소할까요?</p>
      <p class="ft-small-note">스탬프판과 랭킹에서 빠지고, 지급 기록에 취소 이력이 남아요.</p>
      <form data-form="revoke-stamp" data-booth="${E(booth.id)}" data-stamp="${E(stamp)}"
        data-student="${E(student)}" data-before="${E(before)}">
        <div class="ft-error" role="alert"></div>
        <button type="submit" class="ft-secondary ft-admin-delete">지급 취소 확인</button>
        ${stampHistoryButton(booth.id, "돌아가기", "ft-link-button", student, before)}
      </form>`);
  }

  async function openBurstHistory(booth, beforeId) {
    const ticket = epoch;
    ui.showModal(text.get("admin.burstHistory"), '<p role="status">감지 기록을 불러오고 있어요.</p>');
    const pending = root.querySelector(".ft-layer");
    try {
      const history = await service.boothBurstHistory(booth.id, beforeId);
      if (!active || ticket !== epoch || !pending?.isConnected) return;
      const rows = history.records.map(entry => `
        <li>
          <div><strong>${E(new Date(entry.created_at).toLocaleString(text.locale))}</strong>
            <small>${E(entry.burst_window_seconds)}초 안에 스탬프 ${E(entry.burst_count)}건 지급</small>
          </div>
          ${burstButton(entry.id, "기록 열기", "ft-link-button", beforeId)}
        </li>`).join("");
      ui.showModal(text.get("admin.burstHistory"), `
        <p><strong>${E(booth.name)}</strong>${booth.pausedAlertId ? " · 지급 정지 중" : ""}</p>
        ${rows ? `<ul class="ft-burst-history">${rows}</ul>` : '<p class="ft-small-note">이 부스의 감지 기록이 없어요.</p>'}
        <div class="ft-burst-history-nav">
          <button type="button" class="ft-link-button" data-action="edit-booth" data-booth="${E(booth.id)}">${E(text.get("admin.editBooth"))}</button>
          ${stampHistoryButton(booth.id, text.get("admin.stampHistory"))}
          ${beforeId ? burstHistoryButton(booth.id, "최신 기록") : ""}
          ${history.nextBeforeId ? burstHistoryButton(booth.id, "이전 기록", "ft-link-button", history.nextBeforeId) : ""}
        </div>`);
    } catch (error) {
      if (active && ticket === epoch && pending?.isConnected) {
        ui.showModal(text.get("admin.burstHistory"), `<p role="alert">${E(error.message)}</p>
          ${burstHistoryButton(booth.id, text.get("common.retry"), "ft-secondary", beforeId)}`);
      }
    }
  }

  function showBurstReview(review, beforeId) {
    const id = E(review.alert_id);
    const context = `data-alert="${id}" data-before="${E(beforeId)}"`;
    const paused = Boolean(review.paused_alert_id);
    const time = value => new Date(value).toLocaleTimeString(text.locale);
    const grantRows = review.grants.map(grant => {
      const detail = grant.revoked_at ? `취소 완료 · ${time(grant.revoked_at)}`
        : grant.can_revoke ? time(grant.granted_at) : "취소할 수 있는 스탬프 없음";
      const control = grant.can_revoke ? `<input type="checkbox" name="logId" value="${E(grant.log_id)}">` : "";
      return `<label class="ft-review-option">${control}<span>${E(grant.student_name || "이름 미등록")} · ${E(grant.student_id)}<small>${E(detail)}</small></span></label>`;
    }).join("");
    const canRevoke = review.grants.some(grant => grant.can_revoke);
    ui.showModal(burstTitle, `
      <p><strong>${E(review.club_name)}</strong> · ${paused ? "지급 정지 중" : "지급 가능"}</p>
      <p class="ft-small-note">${E(time(review.window_start))} ~ ${E(time(review.detected_at))}</p>
      <form data-form="review-burst" ${context} data-task="${paused ? "resume" : "pause"}">
        <div class="ft-error" role="alert"></div>
        <button type="submit" class="ft-secondary">${E(paused ? reviewStatusLabels.GRANTS_RESUMED : reviewStatusLabels.GRANTS_PAUSED)}</button>
      </form>
      <form data-form="review-burst" ${context} data-task="revoke">
        <fieldset class="ft-review-grants"><legend>감지 시간대의 지급 내역</legend>
          ${canRevoke ? `<label class="ft-review-option ft-review-select-all"><input type="checkbox" data-select-all-grants><span>${E(text.get("admin.selectAll"))}</span></label>` : ""}
          ${grantRows || "<p>표시할 지급 내역이 없어요.</p>"}
        </fieldset>
        ${canRevoke ? `<label class="ft-review-option"><input type="checkbox" name="confirmed" required>
          <span>선택한 스탬프를 취소하면 학생 화면과 랭킹에 반영됩니다.</span>
        </label>
        <div class="ft-error" role="alert"></div>
        <button type="submit" class="ft-secondary ft-admin-delete">${E(text.get("admin.revokeSelected"))}</button>` : ""}
      </form>
      <div class="ft-burst-history-nav">${burstHistoryButton(review.club_id, "감지 기록 목록", "ft-link-button", beforeId)}</div>`);
  }

  async function openBurstReview(id, beforeId) {
    const ticket = epoch;
    ui.showModal(burstTitle, '<p role="status">감지 기록을 불러오고 있어요.</p>');
    const pending = root.querySelector(".ft-layer");
    try {
      const review = await service.reviewStampBurst(id);
      if (active && ticket === epoch && pending?.isConnected) showBurstReview(review, beforeId);
    } catch (error) {
      if (active && ticket === epoch && pending?.isConnected) {
        ui.showModal(burstTitle, `<p role="alert">${E(error.message)}</p>`);
      }
    }
  }

  function showGuidanceList() {
    const rows = guidance.map(item => `
      <li class="ft-guidance-admin-row">
        <div><strong>${E(item.title)}</strong><small>${E(guidanceKinds[item.kind])} · ${item.published ? "공개" : "비공개"}</small></div>
        <button type="button" class="ft-link-button" data-action="edit-guidance" data-guidance="${E(item.id)}" aria-label="${E(item.title)} 수정">수정</button>
      </li>`).join("");
    ui.showModal(text.get("admin.guidance"), `
      <button type="button" class="ft-secondary" data-action="add-guidance">${I("plus")}안내 문구 추가</button>
      ${rows ? `<ul class="ft-guidance-admin-list">${rows}</ul>` : '<p class="ft-small-note">아직 안내 문구가 없어요.</p>'}`);
  }

  async function openGuidanceList() {
    const ticket = epoch;
    ui.showModal(text.get("admin.guidance"), '<p role="status">안내 문구를 불러오고 있어요.</p>');
    const pending = root.querySelector(".ft-layer");
    try {
      const rows = await service.eventGuidance(true);
      if (!active || ticket !== epoch || !pending?.isConnected) return;
      guidance = rows;
      showGuidanceList();
    } catch (error) {
      if (active && ticket === epoch && pending?.isConnected) {
        ui.showModal(text.get("admin.guidance"), `<p role="alert">${E(error.message)}</p><button type="button" class="ft-secondary" data-action="manage-guidance">${E(text.get("common.retry"))}</button>`);
      }
    }
  }

  function showGuidanceForm(item) {
    ui.showModal(item ? "안내 문구 수정" : text.get("admin.addGuidance"), `
      <form class="ft-form" data-form="event-guidance" data-guidance="${E(item?.id || "")}">
        <label for="ft-guidance-kind">종류
          <select id="ft-guidance-kind" name="kind">${Object.entries(guidanceKinds).map(([kind, label]) =>
            `<option value="${kind}" ${item?.kind === kind ? "selected" : ""}>${label}</option>`).join("")}</select>
        </label>
        <label for="ft-guidance-title">제목
          <input id="ft-guidance-title" name="title" maxlength="80" value="${E(item?.title || "")}" required>
        </label>
        <label for="ft-guidance-body">내용
          <textarea id="ft-guidance-body" name="body" rows="5" maxlength="2000" required>${E(item?.body || "")}</textarea>
        </label>
        <label for="ft-guidance-visibility">공개 상태
          <select id="ft-guidance-visibility" name="visibility">
            <option value="draft">비공개</option>
            <option value="published" ${item?.published ? "selected" : ""}>학생에게 공개</option>
          </select>
        </label>
        <div class="ft-error" role="alert"></div>
        <button type="submit" class="ft-primary">${E(text.get("common.save"))}</button>
        <button type="button" class="ft-secondary" data-action="guidance-list">목록으로</button>
      </form>`);
  }

  function showBoothForm(booth) {
    const id = E(booth?.id || "");
    const icon = booth?.icon || service.defaultBoothIcon;
    ui.showModal(booth ? text.get("admin.editBooth") : text.get("admin.addBooth"), `
      ${booth?.pausedAlertId ? '<p class="ft-booth-form-status">지급 정지 중</p>' : ""}
      <form class="ft-form" data-form="save-booth" data-booth="${id}">
        <label for="ft-manage-booth-id">부스 ID
          <input id="ft-manage-booth-id" name="id" value="${id}" required ${booth ? "readonly" : 'pattern="[a-z][a-z0-9\x5c-]{1,39}" maxlength="40" placeholder="예: shic" autocapitalize="none"'}>
          ${booth ? "" : "<small>영문 소문자로 시작하고, 숫자와 하이픈을 포함해 2~40자로 입력해 주세요.</small>"}
        </label>
        <label for="ft-manage-booth-name">부스 이름
          <input id="ft-manage-booth-name" name="name" value="${E(booth?.name || "")}" required maxlength="80">
        </label>
        <label for="ft-manage-booth-location">위치 (선택)
          <input id="ft-manage-booth-location" name="location" value="${E(booth?.locationValue || "")}" maxlength="120">
        </label>
        <label for="ft-manage-booth-icon">부스 아이콘
          <span class="ft-booth-icon-picker">
            <span class="ft-admin-booth-icon" data-booth-icon-preview>${I(icon)}</span>
            <select id="ft-manage-booth-icon" name="icon">
              ${Object.entries(service.boothIcons).map(([value, label]) =>
                `<option value="${value}" ${value === icon ? "selected" : ""}>${label}</option>`).join("")}
            </select>
          </span>
        </label>
        <div class="ft-error" role="alert"></div>
        <button type="submit" class="ft-primary">${E(booth ? text.get("admin.saveChanges") : text.get("admin.addBooth"))}</button>
        ${booth ? `<div class="ft-booth-form-actions">
          <button type="button" class="ft-secondary" data-action="booth-operator" data-booth="${id}">${E(text.get("admin.operator"))}</button>
          ${stampHistoryButton(booth.id, text.get("admin.stampHistory"), "ft-secondary")}
        </div>
        <button type="button" class="ft-link-button ft-admin-delete ft-booth-delete-link" data-action="confirm-delete-booth" data-booth="${id}">${E(text.get("admin.deleteBooth"))}</button>` : ""}
      </form>`);
  }

  function confirmBoothDeletion(booth) {
    const id = E(booth.id);
    ui.showModal(text.get("admin.deleteBooth"), `
      <p><strong>${E(booth.name)}</strong> (${id})을 삭제하시겠습니까?</p>
      <p class="ft-small-note">운영진 계정이 연결되어 있거나 지급 기록이 있는 부스는 삭제할 수 없어요.</p>
      <form class="ft-form" data-form="delete-booth" data-booth="${id}">
        <div class="ft-error" role="alert"></div>
        <button type="submit" class="ft-secondary ft-admin-delete">삭제 확인</button>
        <button type="button" class="ft-secondary" data-action="edit-booth" data-booth="${id}">${E(text.get("common.cancel"))}</button>
      </form>`);
  }

  function operatorForm(booth, action, label, withPassword = false) {
    return `<form class="ft-form" data-form="manage-operator" data-booth="${E(booth.id)}" data-task="${action}">
      ${withPassword ? `<label for="ft-operator-password">새 비밀번호
        <input id="ft-operator-password" name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="72">
        <small>12자 이상 입력해 주세요. 부스 담당자에게 직접 전달해 주세요.</small>
      </label>` : ""}
      <div class="ft-error" role="alert"></div>
      <button type="submit" class="${withPassword ? "ft-primary" : "ft-secondary"}">${E(label)}</button>
    </form>`;
  }

  async function showOperatorForm(booth, from) {
    const ticket = epoch;
    const operator = await service.boothOperator(booth.id);
    if (!active || ticket !== epoch || (from && !from.isConnected)) return;
    const linked = operator?.role === "L2" && operator.club_id === booth.id;
    let form;
    if (!operator) form = operatorForm(booth, "create", "계정 발급", true);
    else if (linked) {
      form = operatorForm(booth, "password", "비밀번호 변경", true)
        + operatorForm(booth, operator.is_approved ? "disable" : "enable", operator.is_approved ? "계정 비활성화" : "계정 활성화");
      if (!operator.is_approved) form += operatorForm(booth, "unlink", "부스 연결 해제");
    }
    else if (operator.role === "L2" && operator.club_id === null) form = operatorForm(booth, "link", "부스 연결");
    else form = '<p class="ft-small-note">같은 ID가 다른 계정에 사용 중이에요.</p>';
    ui.showModal(`${booth.name} ${text.get("admin.operator")}`, `
      <p class="ft-small-note">로그인할 때 부스 목록에서 ${E(booth.name)}을 선택해 주세요.</p>
      ${linked ? `<p class="ft-small-note">계정 상태 · ${operator.is_approved ? "활성" : "비활성"}</p>` : ""}
      ${form}`);
  }

  function dispose() {
    active = false; ++epoch;
    clearTimeout(refreshTimer); refreshTimer = null;
    stops.splice(0).forEach(stop => stop());
  }
  async function terminate() {
    if (ending) return;
    ending = true; dispose();
    state.ready = false; state.error = "로그인 권한이 만료됐어요."; render();
    ui.showModal("로그인이 종료됐어요", `<p>다른 기기에서 로그인했거나 현재 권한이 만료됐어요.</p><button type="button" class="ft-primary" data-action="session-exit">다시 로그인</button>`, { dismissible: false });
    try { await service.logout(); } catch (_) {}
  }
  function mergeLogs(records) {
    for (const row of records) {
      const key = row.id != null ? String(row.id) : `${row.created_at}|${row.student_id}|${row.club_id}|${row.status}`;
      if (seenLogs.has(key)) {
        if (row.revoked_at) {
          const existing = logs.find(log => String(log.id) === key);
          if (existing) existing.revoked_at = row.revoked_at;
        }
        continue;
      }
      seenLogs.add(key);
      const studentId = String(row.student_id).split("@")[0];
      const actionLabel = reviewStatusLabels[row.status];
      const message = actionLabel
        ? `${studentId} 관리자 · ${row.status === "GRANTS_REVOKED"
          ? `${row.affected_count}건 취소${!row.related_alert_id && row.affected_students?.[0] ? ` · 학번 ${row.affected_students[0].split("@")[0]}` : ""}`
          : actionLabel}`
        : row.burst_count
        ? `${row.burst_window_seconds}초 안에 스탬프 ${row.burst_count}건 적립`
        : `${studentId} 학생${grantFailureLabels[row.status] ? ` · ${grantFailureLabels[row.status]}` : ""}`;
      const time = new Date(row.created_at).toLocaleTimeString(text.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
      logs.push({ ...row, time, message });
    }
    logs.sort((a,b) => Date.parse(b.created_at)-Date.parse(a.created_at) || Number(b.id)-Number(a.id));
    if (logs.length > 200) logs.splice(200); // Display limit only; database records remain unchanged.
  }
  async function loadLogs() {
    const ticket = epoch, generation = logGeneration;
    try {
      const records = await service.initialLogs();
      if (!active || ticket !== epoch || generation !== logGeneration) return;
      mergeLogs(records); state.logsError = "";
    } catch (error) { if (active && ticket === epoch && generation === logGeneration) state.logsError = error.message; }
  }
  async function refreshData() {
    if (!active) return;
    if (refreshFlight) { refreshAgain = true; return refreshFlight; }
    const ticket = epoch, wantsRanking = state.adminTab === "ranking";
    if (wantsRanking) { state.rankingLoading = true; state.rankingError = ""; render(); }
    refreshFlight = (async () => {
      const [metrics, ranking] = await Promise.allSettled([service.metrics(), wantsRanking ? service.adminRanking() : Promise.resolve(null)]);
      if (!active || ticket !== epoch) return;
      if (metrics.status === "fulfilled") { state.metrics = { ...metrics.value, counts: booths.map(booth => metrics.value.counts.get(booth.id) || 0) }; state.error = ""; }
      else { state.error = metrics.reason.message; state.metrics = { stamps: "—", participants: "—", failed: "—", counts: [] }; }
      if (wantsRanking) {
        if (ranking.status === "fulfilled") state.ranking = ranking.value;
        else { state.ranking = []; state.rankingError = ranking.reason.message; }
        state.rankingLoading = false;
      }
      render();
    })();
    try { await refreshFlight; }
    finally { refreshFlight = null; if (refreshAgain && active) { refreshAgain = false; scheduleRefresh(); } }
  }
  function scheduleRefresh() {
    if (!active || refreshTimer) return;
    refreshTimer = setTimeout(() => { refreshTimer = null; refreshData(); }, 300);
  }
  async function init() {
    if (booting || ending) return;
    booting = true; dispose();
    try {
      const current = await service.staffAccess("L3");
      if (!current) { ui.navigate("portal.html?role=admin"); return; }
      const clubs = await service.clubs(true);
      booths.splice(0, booths.length, ...clubs);
      active = true; state.error = "";
      stops.push(service.watchStaff(current, terminate));
      // Subscribe before the initial query and merge by log ID to avoid gaps/duplicates.
      stops.push(service.watchAdmin(scheduleRefresh, record => {
        if (!active) return;
        if (record.status === "GRANTS_PAUSED" || record.status === "GRANTS_RESUMED") {
          const booth = booths.find(item => item.id === record.club_id);
          if (booth) booth.pausedAlertId = record.status === "GRANTS_PAUSED" ? record.related_alert_id : null;
        }
        state.logsCleared = false; mergeLogs([record]);
        if (state.ready && state.adminTab === "dashboard") render();
        scheduleRefresh();
      }));
      await Promise.all([loadLogs(), refreshData()]);
      if (active) { state.ready = true; render(); }
    } catch (error) { if (error.code === "ACCESS_DENIED") await terminate(); else { state.error = error.message; render(); } }
    finally { booting = false; }
  }
  mount({
    view: admin, onRefresh: async () => { await Promise.all([loadLogs(), refreshData()]); if (active) render(); },
    async onLogout() {
      if (ending) return;
      ending = true;
      try { await service.logout(); dispose(); ui.navigate("portal.html?role=admin"); }
      catch (error) { ending = false; throw error; }
    },
    async onAction(action, button) {
      if (action === "retry") { if (active) { await Promise.all([loadLogs(), refreshData()]); render(); } else await init(); return; }
      if (!active) return;
      if (action === "review-burst") {
        await openBurstReview(button.dataset.alert, button.dataset.before);
      } else if (action === "add-booth") {
        showBoothForm();
      } else if (action === "manage-guidance") {
        await openGuidanceList();
      } else if (action === "guidance-list") {
        showGuidanceList();
      } else if (action === "add-guidance") {
        showGuidanceForm();
      } else if (action === "edit-guidance") {
        const item = guidance.find(entry => entry.id === button.dataset.guidance);
        if (item) showGuidanceForm(item);
      } else if (["edit-booth", "booth-operator", "confirm-delete-booth", "burst-history", "stamp-history", "confirm-stamp-revoke"].includes(action)) {
        const booth = booths.find(item => item.id === button.dataset.booth);
        if (!booth) return;
        if (action === "edit-booth") showBoothForm(booth);
        else if (action === "confirm-delete-booth") confirmBoothDeletion(booth);
        else if (action === "burst-history") await openBurstHistory(booth, button.dataset.before);
        else if (action === "stamp-history") await openStampHistory(booth, button.dataset.student, button.dataset.before);
        else if (action === "confirm-stamp-revoke") confirmStampRevoke(booth, button.dataset);
        else await showOperatorForm(booth, button);
      } else if (action === "admin-tab") {
        state.adminTab = button.dataset.tab; state.search = ""; render();
        if (state.adminTab === "ranking") await refreshData();
      } else if (action === "clear-logs") {
        ++logGeneration; logs.splice(0); state.logsCleared = true; render(); toast("현재 화면의 기록만 비웠어요.");
      } else if (action === "expand-logs") { state.logsExpanded = !state.logsExpanded; render(); }
    },
    async onSubmit(form) {
      if (!active) return;
      const ticket = epoch;
      const data = new FormData(form);
      if (form.dataset.form === "search-stamp-history" || form.dataset.form === "revoke-stamp") {
        const booth = booths.find(item => item.id === form.dataset.booth);
        if (!booth) return;
        if (form.dataset.form === "search-stamp-history") {
          const student = String(data.get("student") || "").trim();
          if (student && !/^[A-Za-z0-9]{4,10}$/.test(student)) throw new Error("학번을 확인해 주세요.");
          await openStampHistory(booth, student);
          return;
        }
        const cancelled = await service.revokeBoothStamp(booth.id, form.dataset.stamp);
        if (!active || ticket !== epoch) return;
        if (form.isConnected) await openStampHistory(booth, form.dataset.student, form.dataset.before);
        toast(cancelled ? "스탬프 지급을 취소했어요." : "이미 취소되었거나 지급 기록이 없어요.");
        await Promise.all([loadLogs(), refreshData()]);
        if (active && ticket === epoch) render();
      } else if (form.dataset.form === "review-burst") {
        const task = form.dataset.task;
        const selected = data.getAll("logId");
        if (task === "revoke" && (!selected.length || !data.has("confirmed"))) {
          throw new Error("취소할 스탬프를 선택하고 확인란을 체크해 주세요.");
        }
        const review = await service.reviewStampBurst(form.dataset.alert, task, task === "revoke" ? selected : null);
        if (!active || ticket !== epoch) return;
        const booth = booths.find(item => item.id === review.club_id);
        if (booth) booth.pausedAlertId = review.paused_alert_id;
        if (form.isConnected) showBurstReview(review, form.dataset.before);
        toast(task === "revoke" ? `스탬프 ${review.affected_count}건을 취소했어요.`
          : review.paused_alert_id ? "지급을 정지했어요." : "지급을 재개했어요.");
        await Promise.all([loadLogs(), refreshData()]);
        if (active && ticket === epoch) render();
      } else if (form.dataset.form === "event-guidance") {
        const id = form.dataset.guidance;
        const kind = String(data.get("kind") || "");
        const title = String(data.get("title") || "").trim();
        const body = String(data.get("body") || "").trim();
        if (!Object.hasOwn(guidanceKinds, kind) || !title || !body) throw new Error("종류, 제목, 내용을 입력해 주세요.");
        const entry = await service.saveEventGuidance(id, { kind, title, body, published: data.get("visibility") === "published" });
        if (!active || ticket !== epoch) return;
        guidance = id ? guidance.map(item => item.id === id ? entry : item) : [entry, ...guidance];
        if (form.isConnected) showGuidanceList();
        toast("안내 문구를 저장했어요.");
      } else if (form.dataset.form === "save-booth") {
        const editing = Boolean(form.dataset.booth);
        const id = form.dataset.booth || String(data.get("id") || "").trim();
        const name = String(data.get("name") || "").trim();
        const location = String(data.get("location") || "").trim() || null;
        const icon = String(data.get("icon") || service.defaultBoothIcon);
        if ((!editing && !/^[a-z][a-z0-9-]{1,39}$/.test(id)) || !name) {
          throw new Error("부스 ID와 이름을 확인해 주세요.");
        }
        const booth = await service.saveBooth({ id, name, location, icon }, editing);
        if (!active || ticket !== epoch) return;
        const index = booths.findIndex(item => item.id === id);
        if (index < 0) {
          const counts = booths.map((_, i) => state.metrics.counts[i] ?? "—");
          booths.push(booth);
          state.metrics.counts = [...counts, 0];
        } else {
          booths[index] = booth;
        }
        if (form.isConnected) ui.closeModal();
        render();
        toast(editing ? "부스 정보를 저장했어요." : "부스를 추가했어요. 운영진 계정에서 계정을 발급할 수 있어요.");
      } else if (form.dataset.form === "delete-booth") {
        await service.deleteBooth(form.dataset.booth);
        if (!active || ticket !== epoch) return;
        const index = booths.findIndex(booth => booth.id === form.dataset.booth);
        if (index >= 0) {
          booths.splice(index, 1);
          state.metrics.counts.splice(index, 1);
        }
        if (form.isConnected) ui.closeModal();
        render();
        toast("부스를 삭제했어요.");
      } else if (form.dataset.form === "manage-operator") {
        await service.manageBoothOperator(form.dataset.booth, form.dataset.task, data.get("password") ?? undefined);
        if (!active || ticket !== epoch) return;
        if (form.isConnected) ui.closeModal();
        toast("운영진 계정에 변경을 적용했어요.");
      }
    },
  });
  window.addEventListener("pagehide", dispose, { once: true });
  window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
  init();
  root.addEventListener("change", (event) => {
    const control = event.target;
    if (control.id === "ft-manage-booth-icon" && Object.hasOwn(service.boothIcons, control.value)) {
      const preview = control.form.querySelector("[data-booth-icon-preview]");
      preview.innerHTML = I(control.value);
      ui.syncIcons();
    } else if (control.matches('.ft-review-grants [data-select-all-grants], .ft-review-grants input[name="logId"]')) {
      const group = control.closest(".ft-review-grants");
      const selectAll = group.querySelector("[data-select-all-grants]");
      const grants = Array.from(group.querySelectorAll('input[name="logId"]:enabled'));
      if (control === selectAll) {
        grants.forEach(grant => { grant.checked = selectAll.checked; });
      }
      const checked = grants.filter(grant => grant.checked).length;
      selectAll.checked = checked === grants.length;
      selectAll.indeterminate = checked > 0 && checked < grants.length;
    }
  });
  root.addEventListener("input", (event) => {
    if (event.target.id !== "ft-admin-search") return;
    state.search = event.target.value.trim();
    panel.querySelector("#ft-mobile-ranking-body").innerHTML = mobileRankRows();
    panel.querySelector("#ft-desktop-ranking-body").innerHTML = adminTableRows();
  });
})();
