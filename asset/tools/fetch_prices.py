"""공공데이터포털에서 국내 주식과 ETF 종가를 하루 한 번 받아 assets/prices.js로 저장한다.
인증키는 환경 변수 DATA_GO_KR_KEY에서만 읽고, 화면이나 파일에 적지 않는다.
쓰는 법: python fetch_prices.py assets/prices.js
출처: 공공데이터포털 금융위원회_주식시세정보, 금융위원회_증권상품시세정보 (공공누리 제1유형, 출처표시)"""
import datetime, json, os, sys, time, urllib.error, urllib.parse, urllib.request

BASE = os.environ.get("DATA_GO_KR_BASE", "https://apis.data.go.kr/1160100")
STOCK = BASE + "/GetStockSecuritiesInfoService_V3/getStockPriceInfo_V3"
ETF = BASE + "/GetSecuritiesProductInfoService_V3/getETFPriceInfo_V3"
MIN_STOCK, MIN_ETF = 2000, 800


def call(url, key, day):
    """하루치 전체 종가를 {종목코드: 종가}로 돌려준다. 자료가 없는 날이면 빈 것."""
    out, page = {}, 1
    while True:
        q = urllib.parse.urlencode({"resultType": "json", "numOfRows": 10000, "pageNo": page, "basDt": day})
        k = key if "%" in key else urllib.parse.quote(key, safe="")
        for n in range(3):
            try:
                with urllib.request.urlopen(f"{url}?serviceKey={k}&{q}", timeout=60) as r:
                    body = r.read().decode("utf-8")
                break
            except urllib.error.HTTPError as e:
                if e.code in (401, 403):
                    sys.exit(f"인증키나 활용 신청을 확인해 주세요 (오류 {e.code}, {url.rsplit('/', 1)[1]})")
                err = f"오류 {e.code}"
            except (urllib.error.URLError, TimeoutError):
                err = "연결 실패"
            if n == 2:
                sys.exit(f"종가를 받지 못했어요: {err}")
            time.sleep(5 * (n + 1))
        try:
            d = json.loads(body)
            d = d.get("response", d)
            head, b = d["header"], d["body"]
        except (ValueError, KeyError, AttributeError):
            sys.exit("응답 모양이 가이드와 달라요")
        if str(head.get("resultCode")) not in ("00", "0"):
            sys.exit("공공데이터포털이 오류를 돌려줬어요: " + str(head.get("resultMsg"))[:80])
        items = (b.get("items") or {})
        items = items.get("item", []) if isinstance(items, dict) else items
        items = [items] if isinstance(items, dict) else items
        for x in items:
            if str(x["basDt"]) != day:
                sys.exit("요청한 날짜와 다른 자료가 왔어요")
            code, v = str(x["srtnCd"]).strip()[-6:], float(x["clpr"] or 0)
            if v > 0:
                out[code] = int(v) if v == int(v) else v
        if page * 10000 >= int(b.get("totalCount") or 0) or not items:
            return out
        page += 1


def main(path):
    key = os.environ.get("DATA_GO_KR_KEY", "").strip()
    if not key:
        sys.exit("환경 변수 DATA_GO_KR_KEY에 인증키가 없어요")
    kst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date()
    for back in range(1, 13):  # 연휴가 길어도 찾도록 12일까지
        d = kst - datetime.timedelta(days=back)
        if d.weekday() > 4:
            continue
        day = d.strftime("%Y%m%d")
        s = call(STOCK, key, day)
        if not s:
            continue
        e = call(ETF, key, day)
        if e:  # 주식과 ETF가 같은 날짜로 모두 있을 때만 쓴다
            break
    else:
        sys.exit("최근 12일 안에 자료가 없어요")
    if len(s) < MIN_STOCK or len(e) < MIN_ETF:
        sys.exit(f"종목 수가 너무 적어서 저장하지 않았어요 (주식 {len(s)}, ETF {len(e)})")
    s.update(e)
    js = "/* 국내 주식과 ETF 종가. 출처: 공공데이터포털 금융위원회_주식시세정보, 금융위원회_증권상품시세정보 */\nwindow.PX=" + json.dumps(
        {"d": d.isoformat(), "p": ",".join(f"{c}:{v}" for c, v in sorted(s.items()))}) + ";\n"
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(js)
    os.replace(tmp, path)
    print(d.isoformat(), "종가", len(s), "개 저장")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "assets/prices.js")
