"""국가법령정보 공동활용(open.law.go.kr, 법제처) 수집기.

LAW_OC 환경변수에 신청자 ID(OC)가 필요하다. 신청할 때 이 코드를 돌릴
서버의 IP나 도메인을 등록해야 하며, 등록되지 않은 곳에서 부르면
"사용자 정보 검증에 실패하였습니다"가 돌아온다.
"""
import json
import os
import urllib.parse
import urllib.request

SEARCH = "https://www.law.go.kr/DRF/lawSearch.do"
SERVICE = "https://www.law.go.kr/DRF/lawService.do"
OC = os.environ.get("LAW_OC", "")


def _get(url: str, **params) -> dict:
    if not OC:
        raise RuntimeError("LAW_OC 환경변수가 없습니다. open.law.go.kr에서 OC를 신청하세요.")
    query = urllib.parse.urlencode({"OC": OC, "type": "JSON", **params})
    req = urllib.request.Request(f"{url}?{query}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.load(res)
    if "result" in data and "msg" in data:
        raise RuntimeError(f"law.go.kr: {data['result']} {data['msg']}")
    return data


def search_laws(query: str = "", page: int = 1, display: int = 100) -> dict:
    """현행법령 검색."""
    return _get(SEARCH, target="law", query=query, page=page, display=display)


def search_effective(ef_from: str, ef_to: str, page: int = 1) -> dict:
    """시행일 기준 법령 검색. 날짜는 YYYYMMDD ("오늘부터 달라지는 법")."""
    return _get(SEARCH, target="eflaw", efYd=f"{ef_from}~{ef_to}", page=page, display=100)


def law_text(law_id: str) -> dict:
    """법령 본문 (조문 포함)."""
    return _get(SERVICE, target="law", ID=law_id)


def old_and_new(law_id: str) -> dict:
    """신구법 비교. 개정 전후 비교와 AI 요약의 입력."""
    return _get(SERVICE, target="oldAndNew", ID=law_id)


def law_terms(query: str) -> dict:
    """법령용어 검색."""
    return _get(SEARCH, target="lstrm", query=query)
