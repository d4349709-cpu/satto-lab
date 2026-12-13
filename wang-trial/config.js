/* ================================================================
   『왕을 심판하라』 역사 판결문 공모전 – 설정 파일
   운영자는 이 파일만 고치면 됩니다.
   ================================================================ */
window.CONTEST_CONFIG = {
  // 구글 Apps Script 웹 앱 주소 (배포 후 받은 https://script.google.com/macros/s/.../exec)
  // 비워 두면 '체험 모드'로 동작합니다. (이 브라우저에만 저장, 실제 접수 안 됨)
  API_URL: "https://script.google.com/macros/s/AKfycbyjdZqQO8_Zu2y8PIePBXn_xPmCPWLNjjxmPqE3f1becShZQHGy-0r8ekISw5r0koDT/exec",

  // 체험 모드에서 쓰는 판사 암호와 진행 단계
  // 실제 운영 때는 구글 시트 '설정' 탭의 값이 쓰입니다.
  DEMO_JUDGE_CODE: "업경탕탕탕",
  DEMO_PHASE: "open",            // open(판결 접수) · vote(공개·공감) · result(시상 발표) · closed(휴정)

  // 일정 (안내 문구용)
  DATES: {
    open: "2027년 3월 1일 ~ 3월 31일",
    vote: "접수 마감 뒤 안내",
    result: "접수 마감 뒤 안내"
  },

  // 수상자 보호자 확인용 신청서 주소 (네이버폼·구글폼 등). 수상자에게만 보여 줍니다.
  WINNER_FORM_URL: "",

  // 문의처 (화면에 글자로 표시)
  CONTACT: "출판사 이메일 주소를 적어 주세요",
  PRIVACY_URL: "",
  TEACHER_GUIDE_URL: ""
};
