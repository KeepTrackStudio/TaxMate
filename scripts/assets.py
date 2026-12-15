"""
OG 이미지(1200x630), 파비콘, 애플 아이콘을 독립 headless Chromium으로 만든다.
사용: python3 scripts/assets.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
APP = ROOT / "src" / "app"
ICON_SVG = (APP / "icon.svg").read_text(encoding="utf-8")

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage", "--force-color-profile=srgb"])
    page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1, locale="ko-KR")
    page.goto((ROOT / "scripts" / "og.html").as_uri(), wait_until="networkidle")
    page.evaluate("document.fonts && document.fonts.ready")
    page.wait_for_timeout(700)
    page.screenshot(path=str(PUBLIC / "og.png"))
    print("saved public/og.png")

    # 아이콘: SVG를 투명 배경으로 512px 렌더
    page.set_content(
        "<html><body style='margin:0;background:transparent'>"
        f"<div style='width:512px;height:512px'>{ICON_SVG.replace('width=\"40\" height=\"40\"', 'width=\"512\" height=\"512\"')}</div>"
        "</body></html>"
    )
    page.wait_for_timeout(300)
    page.screenshot(path=str(ROOT / "public" / "_icon512.png"), omit_background=True, clip={"x": 0, "y": 0, "width": 512, "height": 512})
    browser.close()

icon = Image.open(PUBLIC / "_icon512.png").convert("RGBA")
icon.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print("saved public/favicon.ico")

apple = Image.new("RGBA", (180, 180), (10, 15, 22, 255))
apple.paste(icon.resize((180, 180), Image.LANCZOS), (0, 0), icon.resize((180, 180), Image.LANCZOS))
apple.convert("RGB").save(APP / "apple-icon.png")
print("saved src/app/apple-icon.png")

(PUBLIC / "_icon512.png").unlink()
