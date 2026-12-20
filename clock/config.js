// 공개해도 되는 값만 둡니다. 입장 코드는 Apps Script 스크립트 속성(CLOCK_CODE)에만 있어요.
window.CLOCK_CFG = {
  // Apps Script 웹 앱 주소. 비워 두면 체험 모드(코드 아무거나, 통계는 예시 숫자)로 돌아가요.
  API: 'https://script.google.com/macros/s/AKfycbwLOpXaaCIRLf8TykW1oH35keqVK8ESOSrjAQyW_b7N_JL7AIZm4SMrhEY9UlPvds7kIg/exec',
  // 코드 받는 곳
  INSTA: '',   // 인스타그램 게시글 주소 (팔로우 + 댓글 → 사또샘이 DM)
  BLOG: '',    // 블로그 안내 글 주소
  LAB: 'https://d4349709-cpu.github.io/satto-lab/',
  // 계산에 쓴 기준 문서
  DOCS: [
    { k: 'law', n: '교육공무원 승진규정', s: '대통령령, 법제처 현행', url: 'https://www.law.go.kr/법령/교육공무원승진규정' },
    { k: 'gm', sido: 'gg', n: '경기도교육청 평정업무처리요령 (중등)', s: '2026. 2. 28. 기준', url: '' },
    { k: 'ge', sido: 'gg', n: '경기도교육청 평정업무처리요령 (초등·유아)', s: '2026. 2. 28. 기준', url: '' },
    { k: 'g36', sido: 'gg', n: '제36차 교육전문직원 선발 전형기준', s: '경기도교육청, 2027년 선발부터', url: '' },
    { k: 'sa', sido: 'se', n: '서울특별시교육청 교육공무원 승진가산점 평정 규정', s: '공고 제2025-29호, 2025. 7. 1. 시행', url: 'https://www.sen.go.kr/user/bbs/BD_selectBbs.do?q_bbsSn=1100&q_bbsDocNo=20250113191542700' },
    { k: 'sj', sido: 'se', n: '2026 서울 중등 교육전문직원 임용후보자 선발 전형 시행 계획', s: '서울특별시교육청 중등교육과, 2026. 4. 9.', url: 'https://www.sen.go.kr/user/bbs/BD_selectBbs.do?q_bbsSn=1100&q_bbsDocNo=20260409100227058' },
    { k: 'na', sido: 'gn', n: '경상남도교육청 교육공무원가산점평정규정 (중등)', s: '고시 제2026-10호, 2027. 3. 1. 시행', url: 'https://www.gne.go.kr/works/user/bbs/BD_selectBbs.do?q_bbsSn=1238&q_bbsDocNo=20260706132036103' },
    { k: 'nj', sido: 'gn', n: '2027. 교육전문직원 공개전형 시행 공고', s: '경상남도교육청 공고 제2026-311호, 2026. 9. 22.', url: 'https://www.gne.go.kr/works/user/bbs/BD_selectBbs.do?q_bbsSn=1250&q_bbsDocNo=20260922142028317' },
    { k: 'mt', n: '국가공무원 명예퇴직수당 등 지급 규정', s: '대통령령, 법제처 현행', url: 'https://www.law.go.kr/법령/국가공무원명예퇴직수당등지급규정' },
    { k: 'pay', n: '공무원보수규정 [별표 11] 교원 봉급표', s: '인사혁신처, 2026년', url: 'https://www.law.go.kr/법령/공무원보수규정' }
  ]
};
