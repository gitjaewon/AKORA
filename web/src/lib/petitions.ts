// 국민동의청원: 공식 데이터 연동 전까지 쓰는 예시(mock) 데이터.
// 화면에 반드시 "예시"로 표시한다. 실존 인물·실제 청원 번호는 넣지 않는다.

export type Petition = {
  title: string;
  /** 예시 동의 수와 목표 (없으면 "연동 예정"만 표시) */
  agreed?: number;
  goal?: number;
  related?: string; // 관련 토론으로 보낼 검색어
};

export const OFFICIAL_PETITION_URL = "https://petitions.assembly.go.kr/";

export const PETITIONS: Petition[] = [
  { title: "전세사기 피해자 보호 제도 개선 요청", agreed: 36000, goal: 50000, related: "전세사기" },
  { title: "지역 의료 서비스 접근성 개선 요청" },
];
