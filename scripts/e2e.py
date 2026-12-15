"""
브라우저에서 실제로 파일을 올리고 → 내보내기까지 확인하는 종단 검증.
실행: python3 scripts/e2e.py http://127.0.0.1:3100
"""
import sys
from pathlib import Path

import openpyxl
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3100"
ROOT = Path(__file__).resolve().parent.parent
SAMPLES = ROOT / "public" / "samples"
WORK = Path("/tmp/taxmate-e2e")
WORK.mkdir(exist_ok=True)

failures = []


def check(name, ok, detail=""):
    print(("  OK  " if ok else "  FAIL") + f" {name}" + (f" — {detail}" if detail and not ok else ""))
    if not ok:
        failures.append(name)


with sync_playwright() as p:
    browser = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
    ctx = browser.new_context(viewport={"width": 1440, "height": 1100}, accept_downloads=True, locale="ko-KR")
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")

    files = [
        str(SAMPLES / "sample-purchase-invoices.xlsx"),
        str(SAMPLES / "sample-purchase-card.xlsx"),
        str(SAMPLES / "sample-sales-invoices.csv"),
    ]
    page.set_input_files("#app input[type=file]", files)
    page.wait_for_selector("#app table", timeout=15000)
    page.wait_for_timeout(500)

    check("업로드 후 거래 21건 표시", page.locator("#app table tbody tr").count() == 21,
          f"{page.locator('#app table tbody tr').count()}건")
    body = page.locator("#app").inner_text()
    check("예상 납부세액 459,000원", "459,000" in body, body[:200])
    check("공제 매입세액 261,000원", "261,000" in body)
    check("파일 이름이 카드 자료로 표시", "sample-purchase-card.xlsx" in body)

    # 매출 파일만 매입으로 바꿔 보기 (토글 동작 확인)
    page.on("dialog", lambda d: d.accept())

    # 내보내기: xlsx
    with page.expect_download(timeout=20000) as dl:
        page.get_by_role("button", name="세무사 제출용 .xlsx").click()
    xlsx_path = WORK / "export.xlsx"
    dl.value.save_as(str(xlsx_path))
    wb = openpyxl.load_workbook(xlsx_path)
    check("xlsx 시트 3장", wb.sheetnames == ["요약", "매입매출장", "불공제-검토"], str(wb.sheetnames))
    ledger = wb["매입매출장"]
    check("매입매출장 22행(머리글 포함)", ledger.max_row == 22, str(ledger.max_row))
    check("머리글 16열", ledger.max_column == 16, str(ledger.max_column))
    first = [ledger.cell(row=2, column=c).value for c in range(1, 17)]
    check("첫 행 거래일자", first[1] == "2026-07-03", str(first))
    check("금액이 숫자로 저장", isinstance(first[6], int) and first[6] == 120000, repr(first[6]))
    check("숫자 서식 적용", ledger.cell(row=2, column=7).number_format == "#,##0", ledger.cell(row=2, column=7).number_format)
    summary_values = [cell.value for row in wb["요약"].iter_rows() for cell in row]
    check("요약 시트에 예상 납부세액", "예상 납부세액" in summary_values)
    check("요약 시트 납부세액 459000", 459000 in summary_values)

    # 내보내기: csv
    with page.expect_download(timeout=20000) as dl2:
        page.get_by_role("button", name="장부 정리용 .csv").click()
    csv_path = WORK / "export.csv"
    dl2.value.save_as(str(csv_path))
    raw = csv_path.read_bytes()
    check("CSV UTF-8 BOM", raw[:3] == b"\xef\xbb\xbf", str(raw[:6]))
    text = raw.decode("utf-8-sig")
    check("CSV 머리글", text.splitlines()[0].startswith("No,거래일자,구분,상호"), text.splitlines()[0][:60])
    check("CSV 22줄", len(text.strip().splitlines()) == 22, str(len(text.strip().splitlines())))

    # 매출 파일 방향 바꾸기
    page.locator("#app li", has_text="sample-sales-invoices.csv").get_by_role("button", name="매입").click()
    page.wait_for_timeout(400)
    body2 = page.locator("#app").inner_text()
    check("매출을 매입으로 바꾸면 매출세액 0원", "0원" in body2 and "720,000원" not in body2)

    # 검토 항목 모두 공제로
    page.locator("#app").get_by_role("button", name="검토 항목 모두 공제로").click()
    page.wait_for_timeout(400)
    body3 = page.locator("#app").inner_text()
    check("검토 → 공제 전환 후 세액 변화", "392,300" not in body3 and "459,000" not in body3, body3[:120])

    # 처음부터
    page.get_by_role("button", name="처음부터").click()
    page.wait_for_timeout(300)
    check("처음부터 → 업로드 화면", page.get_by_role("button", name="샘플 데이터로 30초 체험").is_visible())

    # 개인정보 페이지
    page.goto(BASE + "/privacy", wait_until="networkidle")
    check("개인정보처리방침 렌더", "개인정보처리방침" in page.title())
    page.goto(BASE + "/ads.txt", wait_until="networkidle")
    ads = page.inner_text("body")
    check("ads.txt 게시자 ID", "pub-5313226781714329" in ads, ads)

    browser.close()

print("\n" + ("전체 통과" if not failures else f"실패 {len(failures)}건: {failures}"))
sys.exit(1 if failures else 0)
