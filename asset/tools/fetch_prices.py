"""공공데이터포털에서 국내 주식과 ETF 종가를 하루 한 번 받아 assets/prices.js로 저장한다.
인증키는 환경 변수 DATA_GO_KR_KEY에서만 읽고, 화면이나 파일에 적지 않는다.
쓰는 법: python fetch_prices.py assets/prices.js
출처: 공공데이터포털 금융위원회_주식시세정보, 금융위원회_증권상품시세정보 (공공누리 제1유형, 출처표시)"""
import datetime, http.client, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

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
        for n in range(5):
            try:
                req = urllib.request.Request(f"{url}?serviceKey={k}&{q}", headers={"User-Agent": "price-fetch/1.0", "Accept": "application/json"})
                with urllib.request.urlopen(req, timeout=40) as r:
                    body = r.read().decode("utf-8")
                break
            except urllib.error.HTTPError as e:
                if e.code in (401, 403):
                    sys.exit(f"인증키나 활용 신청을 확인해 주세요 (오류 {e.code}, {url.rsplit('/', 1)[1]})")
                err = f"오류 {e.code}"
            except (OSError, http.client.HTTPException) as x:
                err = "연결 실패"
                print("다시 시도", n + 1, type(x).__name__, type(getattr(x, "reason", x)).__name__, flush=True)
            if n == 4:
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


def relay(path):
    """직접 받지 못하면 앱의 Apps Script가 받아 둔 종가를 가져온다. 주소는 config.js에 있다."""
    try:
        with open(os.path.join(os.path.dirname(path), "config.js"), encoding="utf-8") as f:
            m = re.search(r'ASSET_API\s*=\s*"(https://script\.google\.com/[^"]+)"', f.read())
        if not m:
            return None
        with urllib.request.urlopen(m[1] + "?a=px", timeout=90) as r:
            x = json.loads(r.read().decode("utf-8"))
    except (OSError, ValueError, http.client.HTTPException):
        return None
    p = x.get("p", "")
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", str(x.get("d"))) or not re.fullmatch(r"[0-9A-Z]{6}:[\d.]+(,[0-9A-Z]{6}:[\d.]+)*", p):
        return None
    return (x["d"], p) if p.count(",") >= MIN_STOCK + MIN_ETF else None


def save(path, day, p):
    js = "/* 국내 주식과 ETF 종가. 출처: 공공데이터포털 금융위원회_주식시세정보, 금융위원회_증권상품시세정보 */\nwindow.PX=" + json.dumps({"d": day, "p": p}) + ";\n"
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(js)
    os.replace(path + ".tmp", path)
    print(day, "종가", p.count(",") + 1, "개 저장")


def main(path):
    got = relay(path)
    if got:
        return save(path, *got)
    try:
        direct(path)
    except SystemExit as e:
        print(f"::warning::{e}. 전에 받은 종가를 그대로 둡니다")


def direct(path):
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
    save(path, d.isoformat(), ",".join(f"{c}:{v}" for c, v in sorted(s.items())))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "assets/prices.js")
