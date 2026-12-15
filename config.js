/**
 * Festival Stamp Tour - Application Configuration & i18n
 * 축제 명칭, 부스 목표, 시스템 안내 문구 및 에러 메시지 중앙 관리 모듈
 * 
 * 💡 본 저장소를 포크하여 사용 시, 아래 APP_CONFIG 내의 설정값만 수정하면
 *    Supabase 연결, 행사 명칭, 학번 자릿수, 텍스트 문구, 부스 아이콘까지
 *    프런트엔드 화면에 반영됩니다. DB 검증·도메인과 PWA 설치 정보는 README를 참고하세요.
 */

window.APP_CONFIG = {
  locale: "ko",

  // 1. Supabase 클라우드 데이터베이스 연결 설정
  // 💡 포크 후 본인의 Supabase 프로젝트 URL과 Publishable Anon Key로 교체해 주세요.
  supabase: {
    url: "https://ivhdgijhvvvdcxsfmlpd.supabase.co/",
    anonKey: "sb_publishable_hMMfcKDUhJvNJzq5MFaA8A_u2tM7Nks"
  },

  // 2. 인증 및 학생 식별 규칙 설정
  auth: {
    domain: "@festival.com",          // 내부 식별용 가상 이메일 도메인
    studentIdPattern: "^\\d{4,8}$",   // 학번 정규식 (기본: 4~8자리 숫자, 필요시 "^[A-Za-z0-9]{4,10}$" 등으로 변경 가능)
    studentIdPlaceholder: "학번을 입력하세요 (예: 20101)",
    studentIdHelp: "4~8자리 숫자 학번"
  },

  // 3. 행사 기본 브랜드 및 헤더 메타 정보
  festival: {
    title: "동아리 발표회",
    subTitle: "동아리제 스탬프 투어",
    categoryChip: "함께 만드는 동아리제",
    heroTitle: "우리 동아리의<br><span class=\"ft-highlight\">반짝이는 순간들!</span>",
    heroSubtitle: "모으는 재미가 있는 동아리 발표회",
    heroSticker: "LET'S<br>COLLECT!",
    loginArtBadge: "CLUB DAY",
    adminHeaderSticker: "GOOD<br>CLUB DAY!",
    copyright: "© 2026 Festival Stamp Tour System. All Rights Reserved."
  },

  // 공통 화면 문구는 locales/ko.js에 있습니다. 필요한 항목만 여기서 덮어쓰세요.
  // 예: student: { gridHeading: "어느 부스부터 둘러볼까요?" },

  // 제작 크레딧
  credits: {
    title: "제작 크레딧",
    subtitle: "Festival Stamp Tour System",
    teamName: "FESTIVAL DEV & DESIGN TEAM",
    description: "본 스탬프 투어 및 실시간 보안 관제 플랫폼은 참가자들의 즐거운 축제 경험과 공정한 이벤트 운영을 위해 제작되었습니다.",
    members: [
      {
        role: "Project Architecture & Full-stack",
        name: "개발 총괄",
        desc: "시스템 아키텍처, 실시간 보안 검증 파이프라인 및 DB 설계"
      },
      {
        role: "UI/UX & Design System",
        name: "디자인 총괄",
        desc: "미니멀 스티커북 테마 및 반응형 인터랙션 구현"
      },
      {
        role: "Security & Infrastructure",
        name: "인프라 / 보안",
        desc: "Supabase DB 최적화 및 보안 검증 체계"
      }
    ],
    techStack: "HTML5 · CSS3 (Custom Stickerbook) · Vanilla JS · Supabase (PostgreSQL)",
    repoNotice: "본 시스템은 오픈소스 기반으로 커스텀이 가능하도록 설계되었습니다."
  }
};
