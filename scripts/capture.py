"""
프로덕션 빌드 화면을 독립 headless Chromium(Playwright)으로 캡처한다.
공유 브라우저 프로필은 건드리지 않고, 이 스크립트만의 브라우저를 띄운다.

사용: python3 scripts/capture.py http://127.0.0.1:3100
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3100"
OUT = Path(__file__).resolve().parent.parent / "docs"
OUT.mkdir(parents=True, exist_ok=True)


def settle(page, ms=700):
    page.wait_for_timeout(ms)
    page.evaluate("document.fonts && document.fonts.ready")


with sync_playwright() as p:
    browser = p.chromium.launch(args=["--font-render-hinting=none"])
    context = browser.new_context(
        viewport={"width": 1440, "height": 1150},
        device_scale_factor=2,
        locale="ko-KR",
        timezone_id="Asia/Seoul",
        color_scheme="dark",
    )
    page = context.new_page()
    errors = []
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: errors.append(str(err)))

    page.goto(BASE, wait_until="networkidle")
    settle(page, 1200)
    page.screenshot(path=str(OUT / "preview-hero.png"))
    print("saved preview-hero.png")

    # 샘플 체험 → 결과 화면
    page.get_by_role("button", name="샘플 데이터로 30초 체험").click()
    page.wait_for_selector("table", timeout=15000)
    page.wait_for_timeout(600)
    app = page.locator("#app")
    page.set_viewport_size({"width": 1440, "height": 1520})
    page.wait_for_timeout(400)
    page.evaluate(
        "() => { const el = document.querySelector('#app'); const top = el.getBoundingClientRect().top + window.scrollY - 88; window.scrollTo({ top, behavior: 'instant' }); }"
    )
    page.wait_for_timeout(500)
    print("scrollY", page.evaluate("window.scrollY"))
    page.screenshot(path=str(OUT / "preview-result.png"))
    print("saved preview-result.png")

    # 결과 화면 전체(세로로 긴) 캡처 — 검수용
    page.set_viewport_size({"width": 1440, "height": 1150})
    page.wait_for_timeout(300)
    app.screenshot(path=str(OUT / "preview-app-full.png"))
    print("saved preview-app-full.png")

    # 불공제 탭
    page.locator('[data-tab="off"]').click()
    page.wait_for_timeout(600)
    app.screenshot(path=str(OUT / "preview-off.png"))
    print("saved preview-off.png")

    # 공제 기준 · FAQ 섹션
    page.goto(BASE + "/#rules", wait_until="networkidle")
    page.wait_for_timeout(800)
    page.locator("#rules").screenshot(path=str(OUT / "preview-rules.png"))
    print("saved preview-rules.png")

    page.goto(BASE + "/#faq", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.locator("#faq").screenshot(path=str(OUT / "preview-faq.png"))
    print("saved preview-faq.png")

    page.goto(BASE + "/privacy", wait_until="networkidle")
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "preview-privacy.png"))
    print("saved preview-privacy.png")

    # 모바일 화면
    mobile = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        locale="ko-KR",
    )
    mpage = mobile.new_page()
    mpage.goto(BASE, wait_until="networkidle")
    settle(mpage, 900)
    mpage.screenshot(path=str(OUT / "preview-mobile-hero.png"))
    mpage.get_by_role("button", name="샘플 데이터로 30초 체험").click()
    mpage.wait_for_selector("ul li", timeout=15000)
    mpage.wait_for_timeout(700)
    mpage.locator("#app").screenshot(path=str(OUT / "preview-mobile-result.png"))
    print("saved mobile previews")

    print("console errors:", errors if errors else "none")
    browser.close()
