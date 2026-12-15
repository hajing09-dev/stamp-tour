/* Original staff authentication and single-device sessions with the C login layout. */
(() => {
  "use strict";
  const text = window.StampTourText;
  const ui = window.StampTourUI.create("portal");
  const {
    root,
    panel,
    state,
    config,
    booths,
    I,
    E,
    brand,
    statusbar,
    loginArt,
    mount,
    render,
    persist,
    navigate,
  } = ui;
  const desktop = window.matchMedia("(min-width: 761px)");
  state.adminId = "admin";

  function portal(role) {
    const pConf = text.section("portal");
    const fConf = window.APP_CONFIG?.festival || {};

    const chip = fConf.categoryChip || "함께 만드는 동아리제";
    const title = pConf.mobileTitle;
    const desc = pConf.mobileDesc;
    const roleBooth = pConf.roleBooth;
    const roleAdmin = pConf.roleAdmin;
    const boothLabel = pConf.boothSelectLabel;
    const adminIdLabel = pConf.adminIdLabel;
    const adminIdPlaceholder = pConf.adminIdPlaceholder;
    const pwLabel = pConf.passwordLabel;
    const pwPlaceholder = pConf.passwordPlaceholder;
    const btnSubmit = role === "booth" ? pConf.btnBoothLogin : pConf.btnLogin;
    const btnBack = pConf.btnBackToStudent;

    const accountField = role === "booth"
      ? `<label for="ft-portal-booth-${role}">${E(boothLabel)}<select name="booth" id="ft-portal-booth-${role}">${booths.map((b, i) => `<option value="${E(b.id)}" ${b.id === state.booth ? "selected" : ""}>${E(b.name)}</option>`).join("")}</select></label>`
      : `<label for="ft-portal-admin-id">${E(adminIdLabel)}<input type="text" id="ft-portal-admin-id" name="adminId" value="${E(state.adminId)}" placeholder="${E(adminIdPlaceholder)}" autocomplete="username"></label>`;

    return `<article class="ft-phone ft-mobile-portal">${statusbar()}<div class="ft-login">${brand()}${loginArt(role)}<div class="ft-login-title"><span class="ft-eyebrow">${E(chip)}</span><h1>${title}</h1><p>${E(desc)}</p></div><div class="ft-role-choice" aria-label="운영 역할">${[
      ["booth", "store", roleBooth],
      ["admin", "layout-dashboard", roleAdmin],
    ]
      .map(
        ([key, icon, label]) =>
          `<button type="button" class="cursor-interaction" data-action="portal-role" data-role="${key}" aria-pressed="${role === key}">${I(icon)}${E(label)}</button>`,
      )
      .join(
        "",
      )}</div><form class="ft-form" data-form="portal">${accountField}<label for="ft-portal-password-${role}">${E(pwLabel)}<input type="password" id="ft-portal-password-${role}" name="password" placeholder="${E(pwPlaceholder)}" autocomplete="current-password"></label><div class="ft-error" role="alert"></div><button type="submit" class="ft-primary cursor-interaction">${E(btnSubmit)}${I("arrow-right")}</button></form><p class="ft-small-note">허가된 운영진 계정의 인증 정보를 입력해 주세요.</p><button type="button" class="ft-link-button cursor-interaction" style="margin:17px auto 0" data-action="go-student">${I("arrow-left")}${E(btnBack)}</button></div></article>`;
  }

  function desktopPortal() {
    const pConf = text.section("portal");
    const fConf = window.APP_CONFIG?.festival || {};

    const chip = fConf.categoryChip || "함께 만드는 동아리제";
    const title = pConf.desktopTitle;
    const desc = pConf.desktopDesc;
    const adminIdLabel = pConf.adminIdLabel;
    const adminIdPlaceholder = pConf.adminIdPlaceholder;
    const pwLabel = pConf.passwordLabel;
    const pwPlaceholder = pConf.passwordPlaceholder;
    const btnSubmit = pConf.btnLogin;
    const btnBack = pConf.btnBackToStudent;

    return `<article class="ft-admin-login"><section class="ft-desktop-login-art">${brand()}${loginArt("admin")}<div><span class="ft-chip">${I("heart-handshake")}${E(chip)}</span><h1>${title}</h1><p>${desc}</p></div></section><section class="ft-desktop-login-form"><span class="ft-chip">${I("layout-dashboard")}총괄 관리자 전용</span><h2>관리자 로그인</h2><p>관리자 ID와 비밀번호로 관리 화면에 들어가세요.</p>${roleChoices()}<form class="ft-form" data-form="portal"><label for="ft-admin-desktop-id">${E(adminIdLabel)}<input type="text" id="ft-admin-desktop-id" name="adminId" value="${E(state.adminId)}" placeholder="${E(adminIdPlaceholder)}" autocomplete="username"></label><label for="ft-admin-desktop-password">${E(pwLabel)}<input type="password" id="ft-admin-desktop-password" name="password" placeholder="${E(pwPlaceholder)}" autocomplete="current-password"></label><div class="ft-error" role="alert"></div><button type="submit" class="ft-primary cursor-interaction">${E(btnSubmit)} ${I("arrow-right")}</button></form><p class="ft-small-note">허가된 운영진 계정의 인증 정보를 입력해 주세요.</p><a class="ft-link-button" href="index.html">${E(btnBack)}</a></section></article>`;
  }

  function roleChoices() {
    const pConf = text.section("portal");
    const roleBooth = pConf.roleBooth;
    const roleAdmin = pConf.roleAdmin;

    return `<div class="ft-role-choice" aria-label="운영 역할">${[
      ["booth", "store", roleBooth],
      ["admin", "layout-dashboard", roleAdmin],
    ]
      .map(
        ([role, icon, label]) =>
          `<button type="button" class="cursor-interaction" data-action="portal-role" data-role="${role}" aria-pressed="${state.role === role}">${I(icon)}${E(label)}</button>`,
      )
      .join("")}</div>`;
  }
  function view() {
    const wide = state.role === "admin" && desktop.matches;
    panel.classList.toggle("ft-wide-panel", wide);
    root.classList.toggle("ft-is-admin-desktop", wide);
    return wide ? desktopPortal() : portal(state.role);
  }

  const service = window.StampTourService;
  let signingIn = false;
  async function init() {
    try {
      const current = await service.restoreStaff();
      if (current) { navigate(service.staffRoute(current)); return; }
      const clubs = await service.clubs();
      booths.splice(0, booths.length, ...clubs);
      if (!booths.some(booth => booth.id === state.booth)) state.booth = booths[0]?.id || "";
      state.error = "";
    } catch (error) { state.error = error.message; }
    state.ready = true; render();
  }
  mount({
    view,
    async onAction(action, button) {
      if (action === "retry") { await init(); return; }
      if (action !== "portal-role" || signingIn) return;
      const select = panel.querySelector('select[name="booth"]');
      if (select) state.booth = select.value;
      const adminInput = panel.querySelector('input[name="adminId"]');
      if (adminInput) state.adminId = adminInput.value.trim();
      state.role = button.dataset.role;
      render(); panel.querySelector(`[data-role="${state.role}"]`)?.focus();
    },
    async onSubmit(form) {
      if (form.dataset.form !== "portal" || signingIn) return;
      const data = new FormData(form), password = String(data.get("password") || "").trim();
      const role = state.role === "admin" ? "L3" : "L2";
      const boothId = String(data.get("booth") || state.booth || "");
      const adminId = String(data.get("adminId") ?? state.adminId ?? "admin").trim();
      state.adminId = adminId;
      if (!password) throw new Error("비밀번호를 입력해 주세요.");
      if (role === "L3" && !adminId) throw new Error("관리자 ID를 입력해 주세요.");
      if (role === "L2" && !booths.some(booth => booth.id === boothId)) throw new Error("담당 부스를 선택해 주세요.");
      signingIn = true;
      try {
        const current = await service.staffLogin(role, role === "L3" ? adminId : boothId, password);
        form.reset();
        navigate(service.staffRoute(current));
      } finally { signingIn = false; }
    },
  });
  desktop.addEventListener("change", () => { if (!signingIn) render(); });
  init();
})();
