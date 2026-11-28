// 뉴스에서 찾을 사건 유형과, 유형별로 연결할 법 조문.
// AI는 이 목록 안에서만 관련 조문을 고른다 (없는 조문을 지어내지 않게).

export type LawRef = { law: string; article?: string; title: string };

export type IssueTopic = {
  id: string;
  label: string;
  category: string;
  queries: string[]; // 네이버 뉴스 검색어
  laws: LawRef[];
  precedentQuery: string; // 판례 검색어
};

export const ISSUE_TOPICS: IssueTopic[] = [
  {
    id: "drunk-driving",
    label: "음주운전",
    category: "교통·안전",
    queries: ["음주운전 혐의", "음주운전 연예인", "음주운전 사고"],
    laws: [
      { law: "도로교통법", article: "제44조", title: "술에 취한 상태에서의 운전 금지" },
      { law: "도로교통법", article: "제148조의2", title: "음주운전 등의 벌칙" },
      { law: "특정범죄 가중처벌 등에 관한 법률", article: "제5조의11", title: "위험운전 등 치사상" },
    ],
    precedentQuery: "음주운전",
  },
  {
    id: "jeonse-fraud",
    label: "전세사기",
    category: "주거·부동산",
    queries: ["전세사기", "전세사기 피해자", "깡통전세"],
    laws: [
      { law: "형법", article: "제347조", title: "사기" },
      { law: "주택임대차보호법", article: "제3조", title: "대항력 등" },
      { law: "전세사기피해자 지원 및 주거안정에 관한 특별법", title: "전세사기 피해자 결정과 지원" },
    ],
    precedentQuery: "전세사기",
  },
  {
    id: "tax-evasion",
    label: "탈세",
    category: "경제·금융",
    queries: ["탈세 의혹", "세금 추징 연예인", "조세포탈 혐의"],
    laws: [
      { law: "조세범 처벌법", article: "제3조", title: "조세 포탈 등" },
      { law: "특정범죄 가중처벌 등에 관한 법률", article: "제8조", title: "조세 포탈의 가중처벌" },
    ],
    precedentQuery: "조세포탈",
  },
  {
    id: "drugs",
    label: "마약",
    category: "사법·권리",
    queries: ["마약 투약 혐의", "마약 연예인", "마약류 적발"],
    laws: [{ law: "마약류 관리에 관한 법률", title: "마약류의 취급 제한과 처벌" }],
    precedentQuery: "마약류 관리에 관한 법률 위반",
  },
  {
    id: "voice-phishing",
    label: "보이스피싱",
    category: "경제·금융",
    queries: ["보이스피싱", "전화금융사기"],
    laws: [
      { law: "전기통신금융사기 피해 방지 및 피해금 환급에 관한 특별법", title: "피해금 환급과 지급정지" },
      { law: "형법", article: "제347조", title: "사기" },
    ],
    precedentQuery: "전기통신금융사기",
  },
  {
    id: "stalking",
    label: "스토킹",
    category: "사법·권리",
    queries: ["스토킹 범죄", "스토킹 혐의"],
    laws: [{ law: "스토킹범죄의 처벌 등에 관한 법률", title: "스토킹범죄의 처벌과 피해자 보호" }],
    precedentQuery: "스토킹범죄",
  },
  {
    id: "deepfake",
    label: "딥페이크 성범죄",
    category: "디지털·AI",
    queries: ["딥페이크 성범죄", "딥페이크 합성물"],
    laws: [{ law: "성폭력범죄의 처벌 등에 관한 특례법", article: "제14조의2", title: "허위영상물 등의 반포등" }],
    precedentQuery: "허위영상물",
  },
  {
    id: "workplace-bullying",
    label: "직장 내 괴롭힘",
    category: "노동·취업",
    queries: ["직장 내 괴롭힘", "갑질 의혹"],
    laws: [{ law: "근로기준법", article: "제76조의2", title: "직장 내 괴롭힘의 금지" }],
    precedentQuery: "직장 내 괴롭힘",
  },
  {
    id: "school-violence",
    label: "학교폭력",
    category: "교육·청년",
    queries: ["학교폭력", "학폭 의혹"],
    laws: [{ law: "학교폭력예방 및 대책에 관한 법률", title: "학교폭력 심의와 조치" }],
    precedentQuery: "학교폭력",
  },
  {
    id: "defamation",
    label: "악플·명예훼손",
    category: "디지털·AI",
    queries: ["악성 댓글 고소", "명예훼손 고소"],
    laws: [
      { law: "형법", article: "제307조", title: "명예훼손" },
      { law: "정보통신망 이용촉진 및 정보보호 등에 관한 법률", article: "제70조", title: "정보통신망을 이용한 명예훼손" },
    ],
    precedentQuery: "정보통신망 명예훼손",
  },
  {
    id: "data-breach",
    label: "개인정보 유출",
    category: "디지털·AI",
    queries: ["개인정보 유출", "해킹 개인정보"],
    laws: [{ law: "개인정보 보호법", title: "개인정보 유출 통지와 손해배상" }],
    precedentQuery: "개인정보 유출 손해배상",
  },
  {
    id: "industrial-accident",
    label: "산업재해",
    category: "노동·취업",
    queries: ["중대재해 사망사고", "산업재해 사망"],
    laws: [
      { law: "중대재해 처벌 등에 관한 법률", title: "경영책임자의 안전 확보 의무와 처벌" },
      { law: "산업안전보건법", title: "사업주의 안전조치 의무" },
    ],
    precedentQuery: "중대재해처벌법",
  },
];

export function topicById(id: string) {
  return ISSUE_TOPICS.find((t) => t.id === id);
}

/** 국가법령정보센터 조문 링크 */
export function lawUrl(ref: { law: string; article?: string }) {
  const path = ref.article ? `${ref.law}/${ref.article}` : ref.law;
  return `https://www.law.go.kr/법령/${encodeURIComponent(path).replace(/%2F/g, "/")}`;
}

/** 국가법령정보센터 판례 검색 링크 (법제처 API 연동 전 대체) */
export function precedentSearchUrl(query: string) {
  return `https://www.law.go.kr/precSc.do?menuId=7&subMenuId=47&tabMenuId=213&query=${encodeURIComponent(query)}`;
}
