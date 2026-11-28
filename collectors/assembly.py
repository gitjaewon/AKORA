"""열린국회정보 의안 접수목록(TVBPMBILL11) 수집기 - MVP용 최소 정보.

의원·정부·위원회안을 모두 담고 있고, 상태별 날짜가 같이 와서
이 API 하나로 발의 → 위원회 → 본회의 → 처리 결과를 추적할 수 있다.

인증키가 없으면 페이지당 5건 제한. ASSEMBLY_API_KEY를 넣으면 1000건.
"""
import json
import os
import urllib.parse
import urllib.request

URL = "https://open.assembly.go.kr/portal/openapi/TVBPMBILL11"
KEY = os.environ.get("ASSEMBLY_API_KEY", "")
PAGE_SIZE = 1000 if KEY else 5


def fetch_page(page: int = 1, age: int = 22) -> tuple[int, list[dict]]:
    query = {"Type": "json", "pIndex": page, "pSize": PAGE_SIZE, "AGE": age}
    if KEY:
        query["KEY"] = KEY
    # 기본 User-Agent는 400 Bad Request로 거절된다
    req = urllib.request.Request(f"{URL}?{urllib.parse.urlencode(query)}",
                                 headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.load(res)
    if "TVBPMBILL11" not in data:
        r = data.get("RESULT", {})
        if r.get("CODE") == "INFO-200":  # 데이터 없음
            return 0, []
        raise RuntimeError(f"{r.get('CODE')} {r.get('MESSAGE')}")
    head, body = data["TVBPMBILL11"]
    return head["head"][0]["list_total_count"], body.get("row", [])


def status(row: dict) -> str:
    """상태별 날짜로 현재 단계를 정한다."""
    if row.get("PROC_RESULT_CD"):
        return row["PROC_RESULT_CD"]          # 원안가결, 수정가결, 부결, 폐기, 철회, 대안반영폐기 등
    if row.get("LAW_SUBMIT_DT") or row.get("CMT_PROC_DT"):
        return "본회의 심의"
    if row.get("COMMITTEE_DT"):
        return "위원회 심사"
    return "발의"


def normalize(row: dict) -> dict:
    """MVP에서 쓰는 필드만 남긴다."""
    return {
        "bill_id": row["BILL_ID"],            # 고유키
        "bill_no": row["BILL_NO"],
        "name": row["BILL_NAME"],
        "proposer": row["PROPOSER"],
        "proposer_kind": row["PROPOSER_KIND"],  # 의원 / 정부 / 위원장
        "committee": row["CURR_COMMITTEE"],
        "proposed_at": row["PROPOSE_DT"],
        "status": status(row),
        "decided_at": row["PROC_DT"],
        "link": row["LINK_URL"],              # 공식 원문
    }


def fetch_bills(limit: int | None = None, age: int = 22) -> list[dict]:
    """최신순으로 받는다.

    키가 없으면 pIndex가 무시되고 항상 첫 5건만 오므로 1페이지에서 멈춘다.
    """
    bills, seen, page = [], set(), 1
    while True:
        total, rows = fetch_page(page, age)
        new = [normalize(r) for r in rows if r["BILL_ID"] not in seen]
        seen.update(b["bill_id"] for b in new)
        bills += new
        if (not new or not KEY or len(bills) >= total
                or (limit and len(bills) >= limit)):
            return bills[:limit] if limit else bills
        page += 1


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(__file__), "..", "data", "samples")
    os.makedirs(out, exist_ok=True)
    bills = fetch_bills(limit=PAGE_SIZE)
    with open(os.path.join(out, "bills.json"), "w", encoding="utf-8") as f:
        json.dump(bills, f, ensure_ascii=False, indent=2)
    for b in bills:
        print(f"{b['proposed_at']}  {b['status']:6}  {b['name']}")
