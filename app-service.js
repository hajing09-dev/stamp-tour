/* Existing Supabase contracts, shared by the C sticker-book presentation. */
(() => {
  "use strict";
  const client = () => {
    if (!window.supabase?.auth) throw new Error("서버 연결을 준비하지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
    return window.supabase;
  };
  const result = (response, message) => {
    if (response.error) throw new Error(message);
    return response;
  };
  const clearStaffStorage = () => {
    sessionStorage.removeItem("session_token");
    localStorage.removeItem("current_session_token");
  };
  const profileFields = "role, is_approved, club_id, active_session_id";
  const boothFields = "club_id, name, location, icon, created_at";
  const adminBoothFields = `${boothFields}, stamp_grants_paused_by_alert`;
  const defaultBoothIcon = "compass";
  const boothIcons = Object.freeze({
    compass: "나침반 (기본)",
    "code-xml": "코딩",
    bot: "로봇",
    music: "음표",
    guitar: "기타",
    camera: "카메라",
    "flask-conical": "과학",
    palette: "미술",
    dices: "주사위",
    play: "영상",
    soup: "음식",
    gift: "선물",
    "book-open": "책",
    mic: "마이크",
    trophy: "트로피",
  });
  const locationDefault = () => window.StampTourText?.get("student.locationDefault")
    || window.APP_CONFIG?.student?.locationDefault || "위치 안내 준비 중";
  const authDomain = () => window.APP_CONFIG?.auth?.domain || "@festival.com";
  const isValidStudentId = (id) => {
    const pattern = window.APP_CONFIG?.auth?.studentIdPattern || "^\\d{4,8}$";
    return new RegExp(pattern).test(String(id || "").trim());
  };

  async function session() {
    return result(await client().auth.getSession(), "로그인 정보를 확인하지 못했어요.").data.session;
  }
  async function profile() {
    const current = await session();
    if (!current?.user?.email) return null;
    const response = result(await client().from("users").select(profileFields).eq("student_id", current.user.email).single(), "사용자 권한을 확인하지 못했어요.");
    return { ...response.data, email: current.user.email };
  }
  function savedStudent() {
    try {
      const saved = JSON.parse(localStorage.getItem("student_session") || "null");
      return saved && isValidStudentId(saved.id) && typeof saved.name === "string" && saved.name.trim() ? saved : null;
    } catch (_) { return null; }
  }
  async function studentLogin(student) {
    const response = result(await client().rpc("register_student", {
      p_student_id: student.id, p_name: student.name,
    }), "학생 등록에 실패했어요. 연결과 서버 설정을 확인해 주세요.");
    if (!response.data?.success) throw new Error(response.data?.message || "학생 정보를 등록하지 못했어요.");
  }
  async function clubs(includeGrantState = false) {
    const response = result(await client().from("clubs").select(includeGrantState ? adminBoothFields : boothFields), "부스 목록을 불러오지 못했어요.");
    return (response.data || []).map(formatBooth);
  }
  function formatBooth(booth) {
    const icon = Object.hasOwn(boothIcons, booth.icon) ? booth.icon : defaultBoothIcon;
    return { id: booth.club_id, name: booth.name, location: booth.location || locationDefault(), locationValue: booth.location, icon, createdAt: booth.created_at, pausedAlertId: booth.stamp_grants_paused_by_alert };
  }
  async function saveBooth({ id, name, location, icon }, editing) {
    if (!Object.hasOwn(boothIcons, icon)) throw new Error("목록에 있는 부스 아이콘을 선택해 주십시오.");
    const table = client().from("clubs");
    const changes = { name, location, icon };
    const query = editing ? table.update(changes).eq("club_id", id) : table.insert({ club_id: id, ...changes });
    const response = await query.select(adminBoothFields).single();
    if (response.error?.code === "23505") throw new Error("이미 등록된 부스 ID예요.");
    return formatBooth(result(response, "부스를 저장하지 못했어요. 입력값과 관리자 권한을 확인해 주세요.").data);
  }
  async function deleteBooth(id) {
    const response = await client().from("clubs").delete().eq("club_id", id).select("club_id").maybeSingle();
    if (response.error?.code === "23503" || (!response.error && !response.data)) {
      throw new Error("삭제할 수 없습니다. 운영진 연결이나 지급 기록이 남아 있는지 확인해 주십시오.");
    }
    result(response, "부스를 삭제하지 못했습니다. 연결과 관리자 권한을 확인해 주십시오.");
  }
  const guidanceFields = "id, kind, title, body, published, created_at";
  async function eventGuidance(includeDrafts = false) {
    let query = client().from("event_guidance").select(guidanceFields);
    if (!includeDrafts) query = query.eq("published", true);
    const response = await query.order("created_at", { ascending: false }).order("id");
    return result(response, "행사 안내를 불러오지 못했습니다.").data || [];
  }
  async function saveEventGuidance(id, changes) {
    const table = client().from("event_guidance");
    const query = id ? table.update(changes).eq("id", id) : table.insert(changes);
    const response = await query.select(guidanceFields).single();
    return result(response, "안내 문구를 저장하지 못했습니다. 입력값과 관리자 권한을 확인해 주십시오.").data;
  }
  async function boothOperator(boothId) {
    const email = `${boothId.toLowerCase()}${authDomain().toLowerCase()}`;
    const response = await client().from("users").select("role, club_id, is_approved")
      .eq("student_id", email).maybeSingle();
    return result(response, "운영진 계정 상태를 확인하지 못했어요.").data;
  }
  async function manageBoothOperator(boothId, action, password) {
    const response = await client().functions.invoke("manage-booth-operator", {
      body: { boothId, action, password, sessionId: localStorage.getItem("current_session_token") }
    });
    if (response.error) {
      const detail = await response.error.context?.json?.().catch(() => null);
      throw new Error(detail?.message || "운영진 계정을 변경하지 못했어요. 서버 설정과 관리자 권한을 확인해 주세요.");
    }
  }
  async function studentStamps(id) {
    return result(await client().rpc("get_student_stamps", { p_student_id: id }), "스탬프판을 불러오지 못했어요.").data || [];
  }
  async function grantStamp(studentId) {
    // 부스 운영진이 학생 QR(학번)을 스캔/입력하여 스탬프를 즉시 지급하는 핵심 RPC
    const response = await client().rpc("booth_grant_stamp", { p_student_id: studentId });
    if (response.error) throw new Error(response.error.message || "서버 통신 장애가 발생했어요.");
    return response.data;
  }
  async function recentBoothVisitors(boothId) {
    const response = await client()
      .from("stamps")
      .select("student_id, created_at")
      .eq("club_id", boothId)
      .order("created_at", { ascending: false })
      .limit(5);
    if (response.error || !response.data) return [];
    
    // 학생 실명 매핑
    const emails = response.data.map(s => s.student_id);
    const usersRes = await client().from("users").select("student_id, name").in("student_id", emails);
    const nameMap = new Map();
    if (usersRes.data) {
      usersRes.data.forEach(u => nameMap.set(u.student_id, u.name));
    }
    return response.data.map(s => {
      const rawId = s.student_id.split("@")[0];
      return {
        id: rawId,
        name: nameMap.get(s.student_id) || nameMap.get(rawId) || "참가자",
        time: s.created_at
      };
    });
  }
  async function studentRanking(studentId = null) {
    const [mine, top, podium] = await Promise.all([
      client().rpc("get_my_rank", { p_student_id: studentId }),
      client().rpc("get_stamp_leaderboard", { p_limit: 20 }),
      client().rpc("get_stamp_podium"),
    ]);
    result(top, "랭킹을 불러오지 못했어요.");
    return {
      mine: mine.error ? null : mine.data?.[0] || null, top: top.data || [],
      podium: podium.error ? [] : podium.data || [],
      podiumError: podium.error ? "공동 순위 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요." : "",
    };
  }
  async function clubRanking() {
    const response = result(await client().rpc("get_club_leaderboard"), "동아리 랭킹을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    return (response.data || []).map(row => ({
      id: row.club_id, name: row.name, location: row.location || locationDefault(),
      count: Number(row.visitor_count), rank: row.rank == null ? null : Number(row.rank),
    }));
  }
  async function staffLogin(role, accountOrBoothId, password) {
    const rawId = String(accountOrBoothId || (role === "L3" ? "admin" : "")).trim();
    const email = (rawId.includes("@") ? rawId : `${rawId}${authDomain()}`).toLowerCase();
    result(await client().auth.signInWithPassword({ email, password }), "아이디 또는 비밀번호를 확인해 주세요.");
    try {
      const current = await profile();
      if (!current?.is_approved || current.role !== role || (role === "L2" && current.club_id !== rawId)) throw new Error("선택한 역할 또는 부스에 접근할 수 없는 계정이에요.");
      const token = crypto.randomUUID();
      result(await client().from("users").update({ active_session_id: token }).eq("student_id", email), "로그인 세션을 시작하지 못했어요. 다시 시도해 주세요.");
      localStorage.setItem("current_session_token", token);
      sessionStorage.setItem("session_token", JSON.stringify({ role, boothId: current.club_id, sessionId: token, authTime: Date.now() }));
      return { ...current, active_session_id: token };
    } catch (error) {
      await client().auth.signOut();
      clearStaffStorage();
      throw error;
    }
  }
  function staffRoute(current) {
    return current.role === "L3" ? "admin.html" : `booth.html?boothId=${encodeURIComponent(current.club_id)}`;
  }
  async function restoreStaff() {
    let token;
    try { token = JSON.parse(sessionStorage.getItem("session_token") || "null"); } catch (_) {}
    const local = localStorage.getItem("current_session_token");
    if (!token || !local) return null;
    if (Date.now() - token.authTime >= 12 * 60 * 60 * 1000) { clearStaffStorage(); return null; }
    const current = await profile();
    if (!current?.is_approved || !["L2", "L3"].includes(current.role) || current.active_session_id !== local) {
      await logout();
      return null;
    }
    return current;
  }
  async function staffAccess(role, boothId) {
    const current = await profile();
    if (!current) return null;
    const local = localStorage.getItem("current_session_token");
    if (!current.is_approved || current.role !== role || (role === "L2" && current.club_id !== boothId) || (local && current.active_session_id && current.active_session_id !== local)) {
      const error = new Error("로그인 권한이 만료됐어요. 운영진 계정으로 다시 로그인해 주세요.");
      error.code = "ACCESS_DENIED";
      throw error;
    }
    return current;
  }
  function watchStaff(current, onExpired) {
    const local = localStorage.getItem("current_session_token");
    let disposed = false, checking = false;
    const check = record => {
      const changed = record && ((record.active_session_id && record.active_session_id !== local) || (record.role && record.role !== current.role) || record.is_approved === false || (current.role === "L2" && "club_id" in record && record.club_id !== current.club_id));
      if (!disposed && changed) {
        disposed = true;
        onExpired();
      }
    };
    const channel = client().channel(`session-${current.email}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "users", filter: `student_id=eq.${current.email}` }, payload => check(payload.new)).subscribe();
    const timer = setInterval(async () => {
      if (disposed || checking) return;
      checking = true;
      try {
        const response = await client().from("users").select("active_session_id").eq("student_id", current.email).single();
        if (!response.error) check(response.data);
      } catch (_) { /* A temporary connection failure is not a session revocation. */ }
      finally { checking = false; }
    }, 15000);
    return () => { disposed = true; clearInterval(timer); client().removeChannel(channel); };
  }
  async function logout() {
    result(await client().auth.signOut(), "로그아웃하지 못했어요. 다시 시도해 주세요.");
    clearStaffStorage();
  }
  async function visitors(boothId) {
    return result(await client().from("stamps").select("*", { count: "exact", head: true }).eq("club_id", boothId), "적립 학생 수를 불러오지 못했어요.").count || 0;
  }
  function watchBooth(boothId, onStamp) {
    const channel = client().channel(`booth-${boothId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "stamps", filter: `club_id=eq.${boothId}` }, onStamp).subscribe();
    return () => client().removeChannel(channel);
  }
  async function metrics() {
    const data = result(await client().rpc("get_admin_metrics"), "전체 행사 데이터를 불러오지 못했어요.").data;
    return { stamps: data.stamps, participants: data.participants, counts: new Map(data.counts.map(row => [row.club_id, row.count])), failed: data.failed };
  }
  async function adminRanking() {
    const data = result(await client().rpc("get_admin_ranking"), "전체 행사 데이터를 불러오지 못했어요.").data || [];
    const rows = data.map(row => ({ email: row.student_id, count: Number(row.stamp_count), lastTime: row.last_stamp_at, name: row.name }))
      .sort((a, b) => b.count - a.count || Date.parse(a.lastTime) - Date.parse(b.lastTime));
    let rank = 0;
    return rows.map((row, index) => {
      const previous = rows[index - 1];
      if (!previous || previous.count !== row.count || Date.parse(previous.lastTime) !== Date.parse(row.lastTime)) rank++;
      return { ...row, id: row.email.split("@")[0], rank, time: new Date(row.lastTime).toLocaleString(window.StampTourText?.locale || "ko", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }) };
    });
  }
  async function initialLogs() {
    return result(await client().from("stamp_logs").select("*").order("created_at", { ascending: false }).limit(20), "최근 지급 기록을 불러오지 못했어요.").data || [];
  }
  async function boothBurstHistory(boothId, beforeId) {
    const pageSize = 10;
    const query = client().from("stamp_logs").select("id, created_at, burst_count, burst_window_seconds")
      .eq("club_id", boothId).eq("status", "SUCCESS").gt("burst_count", 0)
      .order("id", { ascending: false }).limit(pageSize + 1);
    if (beforeId) query.lt("id", beforeId);
    const { data } = result(await query, "감지 기록을 불러오지 못했어요.");
    const records = data.slice(0, pageSize);
    return { records, nextBeforeId: data.length > pageSize ? records.at(-1).id : null };
  }
  async function boothStampHistory(boothId, studentId, beforeId) {
    const pageSize = 10;
    const query = client().from("stamps").select("id, student_id, created_at")
      .eq("club_id", boothId).order("id", { ascending: false }).limit(pageSize + 1);
    if (studentId) query.in("student_id", [studentId, `${studentId}@festival.com`]);
    if (beforeId) query.lt("id", beforeId);
    const response = result(await query, "지급 기록을 불러오지 못했어요.");
    const records = response.data.slice(0, pageSize);
    if (records.length) {
      const ids = [...new Set(records.flatMap(row => {
        const number = row.student_id.split("@")[0];
        return [row.student_id, number, `${number}@festival.com`];
      }))];
      const profiles = result(await client().from("users").select("student_id, name").eq("role", "L1").in("student_id", ids),
        "학생 이름을 불러오지 못했어요.").data;
      const names = new Map(profiles.map(student => [student.student_id, student.name]));
      for (const row of records) {
        const number = row.student_id.split("@")[0];
        row.student_name = names.get(row.student_id) || names.get(number) || names.get(`${number}@festival.com`);
      }
    }
    return { records, nextBeforeId: response.data.length > pageSize ? records.at(-1).id : null };
  }
  async function revokeBoothStamp(boothId, stampId) {
    return result(await client().rpc("revoke_booth_stamp", { p_club_id: boothId, p_stamp_id: stampId }),
      "지급을 취소하지 못했어요. 다시 시도해 주세요.").data;
  }
  async function reviewStampBurst(id, action = "view", logIds = null) {
    const response = await client().rpc("review_stamp_burst", { p_alert_id: id, p_action: action, p_log_ids: logIds });
    return result(response, "감지 기록을 처리하지 못했어요. 화면을 다시 열고 시도해 주세요.").data;
  }
  function watchAdmin(onStamp, onLog) {
    const channel = client().channel("admin-hub")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "stamps" }, onStamp)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "stamp_logs" }, payload => onLog(payload.new)).subscribe();
    return () => client().removeChannel(channel);
  }
  window.StampTourService = { savedStudent, studentLogin, clubs, defaultBoothIcon, boothIcons, saveBooth, deleteBooth, boothOperator, manageBoothOperator, eventGuidance, saveEventGuidance, studentStamps, grantStamp, recentBoothVisitors, studentRanking, clubRanking, staffLogin, staffRoute, restoreStaff, staffAccess, watchStaff, logout, visitors, watchBooth, metrics, adminRanking, initialLogs, boothBurstHistory, boothStampHistory, revokeBoothStamp, reviewStampBurst, watchAdmin };
})();
