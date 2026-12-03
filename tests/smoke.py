import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]


def check(browser, url):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, locale="ru-RU", timezone_id="Europe/Moscow"
    )
    page.clock.install(time="2026-12-03T11:35:10+03:00")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    expect(page.locator("#empty")).to_be_visible()
    expect(page.locator("#day-heading")).to_have_text("Сегодня")
    expect(page.locator("#examples, #week")).to_have_count(0)
    today = page.locator("#jump").input_value()
    page.locator("#jump").click()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    expect(page.locator("#today")).to_be_visible()
    page.locator("#today").click()
    expect(page.locator("#jump")).to_have_value(today)
    page.locator("#new-title").fill("Собрать референсы")
    page.locator("#new-title").press("Enter")
    page.evaluate("""() => {
        const key = Object.keys(localStorage).find(key => key.startsWith('meow.task.'));
        const legacyTask = JSON.parse(localStorage.getItem(key));
        delete legacyTask.time;
        localStorage.setItem(key, JSON.stringify(legacyTask));
    }""")
    page.locator("#new-title").fill("Проверить заметку")
    page.locator("#new-title").press("Enter")
    open_task = page.get_by_role("button", name="Открыть задачу: Проверить заметку", exact=True)
    open_task.click()
    page.locator("#edit-time").fill("16:00")
    page.locator("#edit-priority").select_option("high")
    page.locator("#edit-note").fill("Первая строка\nВторая строка")
    page.get_by_role("button", name="Сохранить").click()
    expect(page.locator(".task-title").first).to_have_text("Проверить заметку")
    expect(page.locator("time")).to_have_text("в 16:00")
    expect(page.locator(".countdown")).to_have_text("Через 4 ч 24 мин")
    page.clock.fast_forward(60_000)
    expect(page.locator(".countdown")).to_have_text("Через 4 ч 23 мин")
    page.get_by_role("button", name="Открыть задачу: Собрать референсы", exact=True).click()
    expect(page.locator("#edit-time")).to_have_value("")
    page.locator("#edit-time").fill("09:30")
    page.get_by_role("button", name="Сохранить").click()
    page.locator("#sort").select_option("time")
    expect(page.locator("time")).to_have_text(["в 09:30", "в 16:00"])
    expect(page.locator(".countdown").first).to_have_text("Время прошло")
    page.locator("#new-title").fill("Купить корм")
    page.locator("#new-title").press("Enter")
    expect(page.locator(".task-title")).to_have_text(["Собрать референсы", "Проверить заметку", "Купить корм"])
    page.get_by_role("button", name="Удалить задачу: Купить корм").click()
    page.locator("#sort").select_option("old")
    expect(page.locator(".task-title").first).to_have_text("Собрать референсы")
    page.reload()
    expect(page.locator("time")).to_have_text(["в 09:30", "в 16:00"])
    expect(page.locator(".task-title")).to_have_text(["Собрать референсы", "Проверить заметку"])
    open_task = page.get_by_role("button", name="Открыть задачу: Проверить заметку, в 16:00", exact=True)
    open_task.click()
    expect(page.locator("#edit-note")).to_have_value("Первая строка\nВторая строка")
    expect(page.locator("#edit-time")).to_have_value("16:00")
    page.locator("#edit-note").fill("")
    page.locator("#edit-date").fill("2035-01-03")
    page.get_by_role("button", name="Сохранить").click()
    expect(page.locator("#jump")).to_have_value("2035-01-03")
    expect(page.locator(".task")).to_have_count(1)
    expect(page.locator("time")).to_have_text("в 16:00")
    expect(page.locator(".countdown")).to_have_text("Через 2953 д 4 ч")
    expect(page.locator(".note-preview")).to_have_count(0)
    page.locator("#today").click()
    expect(page.locator("#jump")).to_have_value(today)
    expect(page.locator(".task-title")).to_have_text("Собрать референсы")
    page.locator("#jump").fill("2035-01-03")
    page.locator(".toggle").click()
    expect(page.locator(".toggle")).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".countdown")).to_have_count(0)
    remove = page.get_by_role("button", name="Удалить задачу: Проверить заметку")
    expect(remove).to_be_visible()
    remove.click()
    expect(page.locator("#editor")).not_to_be_visible()
    expect(page.locator("#empty")).to_be_visible()
    page.locator("#undo").click()
    expect(page.locator(".toggle")).to_have_attribute("aria-pressed", "true")
    page.locator(".toggle").click()
    expect(page.locator(".countdown")).to_have_count(1)
    page.locator(".toggle").click()
    open_task.click()
    page.locator("#clear-time").click()
    expect(page.locator("#edit-time")).to_have_value("")
    page.get_by_role("button", name="Сохранить").click()
    expect(page.locator("time")).to_have_count(0)
    page.get_by_role("button", name="Открыть задачу: Проверить заметку", exact=True).click()
    page.locator("#delete-task").click()
    expect(page.locator("#empty")).to_be_visible()
    page.locator("#undo").click()
    page.locator("#theme").click()
    expect(page.locator(".portrait")).to_have_attribute("data-frame", "black-night")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    expect(page.locator("#jump")).to_have_value(today)
    page.locator("#jump").fill("2035-01-03")
    expect(page.locator(".toggle")).to_have_attribute("aria-pressed", "true")
    page.emulate_media(reduced_motion="reduce")
    page.locator("#theme").click()
    expect(page.locator(".portrait")).to_have_attribute("data-frame", "silver-day")
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 850})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    assert page.locator(".portrait img").evaluate_all(
        "images => images.every(image => image.complete && image.naturalWidth > 0)"
    )
    assert page.locator(".brand-mark").evaluate("image => image.complete && image.naturalWidth === 160")
    assert page.evaluate("document.fonts.check('16px Manrope') && document.fonts.size >= 1")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else (ROOT / "dist" / "index.html").as_uri()
    with sync_playwright() as playwright, playwright.chromium.launch() as browser:
        check(browser, url)
    print("OK: add, complete, delete, persistence, live countdown, calendar, notes and themes")
