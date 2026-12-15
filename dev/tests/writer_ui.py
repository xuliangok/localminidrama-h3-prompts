"""Optional browser integration test. All HTTPS requests are handled locally."""
import json
import tempfile
import zipfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
KEY = "test-fixture-only"
PASSPHRASE = "fixture-browser-pass"


def check(page):
    warnings, requests, replies = [], [], []
    page.on("pageerror", lambda error: warnings.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())

    def mock(route):
        req = route.request
        url = "https://api.onetoken.love/v1/"
        if not req.url.startswith(url):
            warnings.append("Unexpected destination")
            return route.abort()
        headers = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "authorization, content-type",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        }
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        requests.append(req)
        assert req.headers["authorization"] == "Bearer " + KEY
        if req.method == "GET" and req.url == url + "models":
            return route.fulfill(headers=headers, json={"data": [
                {"id": "text-test"}, {"id": "media-test", "type": "video"}
            ]})
        assert req.url == url + "chat/completions" and req.method == "POST"
        assert replies, "Unexpected model generation"
        text = replies.pop(0)
        frame = {"choices": [{"delta": {"content": text}}]}
        raw = "data: " + json.dumps(frame) + "\n\ndata: [DONE]\n\n"
        return route.fulfill(headers=headers, content_type="text/event-stream", body=raw)

    page.route("https://**/*", mock)
    page.route("http://**/*", lambda r: r.abort())
    page.set_default_timeout(4200)

    def action(name):
        prefix = next((s + " " for s in ["#apiPanel", "#writerPanel", "#modal"]
                       if page.locator(s + "[open]").count()), "")
        page.locator(prefix + '[data-action="' + name + '"]:visible').first.click()

    def field(name):
        parent = "#modal" if page.locator("#modal[open]").count() else "main"
        return page.locator(parent + ' [data-field="' + name + '"]')

    def corner(name, kind="generate"):
        field(name).locator("xpath=ancestor::div[contains(@class,'inputBox')]").locator("[data-" + kind + "]").click()

    def generate(text, button="ai-send"):
        replies.append(text if isinstance(text, str) else json.dumps(text, ensure_ascii=False))
        before = len(requests)
        action(button)
        expect(page.locator('[data-action="ai-accept"]')).to_be_visible()
        assert len(requests) == before + 1
        assert not replies

    def export(name, folder):
        with page.expect_download() as result:
            action(name)
        location = Path(folder) / result.value.suggested_filename
        result.value.save_as(location)
        if location.suffix == ".zip":
            with zipfile.ZipFile(location) as archive:
                assert archive.namelist() == ["project.json"]
                value = archive.read("project.json").decode()
        else:
            value = location.read_text(encoding="utf-8")
        assert KEY not in value and PASSPHRASE not in value and "text-test" not in value
        return json.loads(value)

    page.goto((ROOT / "index.html").as_uri())
    assert not requests and not warnings
    action("new-book")
    field("剧名").fill("分集测试")
    field("简介").fill("全剧制作测试")
    action("save-edit")
    expect(page.locator(".sheet h1")).to_have_text("第一集")
    field("标题").fill("第一集标题")
    field("剧本").fill("仅在首集展示")
    page.locator('[data-create="角色"]').first.click()
    field("姓名").fill("公共人物")
    field("外貌").fill("造型描述")
    page.check("#shared")
    action("save-edit")
    page.locator('[data-create="道具"]').first.click()
    field("名称").fill("第一集物品")
    field("提示词").fill("道具描述")
    action("save-edit")
    action("add-episode")
    expect(page.locator(".sheet h1")).to_have_text("第二集")
    expect(field("剧本")).to_have_value("")
    assert page.locator(".assetLine").count() == 0
    page.click('[data-assets="common"]')
    assert page.locator(".assetLine").count() == 1
    page.click('[data-link="C01"]')
    page.click('[data-assets="local"]')
    assert page.locator(".assetLine").count() == 1
    field("剧本").fill("第二集原文")
    corner("剧本")
    action("ai-send")
    assert not requests
    page.fill("#otKey", KEY)
    action("ot-list")
    expect(page.locator("#otModel")).to_have_value("text-test")
    page.check("#otRemember")
    page.fill("#otPass", PASSPHRASE)
    page.fill("#otConfirm", PASSPHRASE)
    action("ot-save")
    expect(page.locator("#apiPanel")).to_be_hidden()
    assert len(requests) == 1
    generate("正文候选一")
    sent = requests[-1].post_data
    assert "仅在首集展示" not in sent and "第一集物品" not in sent and "公共人物" in sent
    assert "localminidrama-writer" in sent and "第二集原文" in sent
    assert "第二集原文" == field("剧本").input_value()
    page.check("#includeLast")
    generate("正文候选二")
    assert "仅在首集展示" in requests[-1].post_data
    page.click('[data-version="1"]')
    expect(page.locator("#writerResult")).to_have_value("正文候选一")
    action("ai-accept")
    expect(field("剧本")).to_have_value("正文候选一")
    corner("剧本", "restore")
    expect(field("剧本")).to_have_value("第二集原文")
    corner("剧本", "restore")
    expect(field("剧本")).to_have_value("正文候选一")
    generate({"角色": [{"姓名": "公共人物", "外貌": "重复描述"}],
              "场景": [{"地点": "场景测试", "时段": "日", "提示词": "空景说明"}],
              "道具": [{"名称": "第二集物品", "提示词": "单品说明"}]}, "extract")
    assert page.locator(".resultRow").count() == 2
    action("ai-accept")
    assert page.locator(".assetLine").count() == 3
    page.click('[data-view="boards"]')
    expect(page.locator("#generateEpisode")).to_have_count(0)
    generate([{"标题": "镜头验证", "秒数": 5, "场景": "S01", "角色": ["C01"], "道具": ["P02"],
               "图片提示词": "用于检查分镜编号的静态画面描述", "视频提示词": "动作说明"}], "split-shots")
    action("ai-accept")
    assert page.locator(".shotRow").count() == 1
    action("add-episode")
    field("剧本").fill("第三集文字")
    expect(page.locator(".assetLine")).to_have_count(0)
    page.click('[data-episode="2"]')
    page.reload()
    expect(page.locator(".sheet h1")).to_have_text("第二集")
    expect(field("剧本")).to_have_value("正文候选一")
    corner("剧本", "restore")
    expect(field("剧本")).to_have_value("第二集原文")
    corner("剧本", "restore")
    expect(page.locator("#apiSettings")).to_have_attribute("data-state", "locked")
    page.click("#apiSettings")
    page.fill("#unlockPassword", PASSPHRASE)
    action("ot-unlock")
    expect(page.locator("#unlockArea")).to_be_hidden()
    action("ot-save")
    expect(page.locator("#apiSettings")).to_have_attribute("data-state", "ready")
    storage = page.evaluate("JSON.stringify(localStorage)")
    assert KEY not in storage and PASSPHRASE not in storage
    with tempfile.TemporaryDirectory() as folder:
        full = export("export", folder)
        assert [e["script_content"] for e in full["episodes"]] == ["仅在首集展示", "正文候选一", "第三集文字"]
        assert len(full["characters"]) == 1 and len(full["props"]) == 2
        assert full["props"][1]["episode_index"] == full["scenes"][0]["episode_index"] == 1
        assert full["episodes"][1]["storyboards"][0]["prop_indices"] == [1]
        assert "正文候选二" not in str(full) and "第二集原文" not in str(full)
        action("episode-menu")
        one = export("export-current", folder)
        assert len(one["episodes"]) == 1 and one["episodes"][0]["episode_number"] == 1
        assert len(one["props"]) == 1 and one["props"][0]["episode_index"] == 0
        assert one["episodes"][0]["storyboards"][0]["prop_indices"] == [0]
        assert "第一集物品" not in str(one) and "第三集文字" not in str(one)
        saved = export("backup-work", folder)
        assert saved["links"]["C01"] == {"shared": True, "episodes": [1, 2]}
        assert "正文候选二" in str(saved)
        action("new-book")
        field("剧名").fill("独立剧本")
        action("save-edit")
        assert page.locator(".episodeRow").count() == 1 and not field("剧本").input_value()
        assert not page.locator(".assetLine").count()
        action("menu")
        action("import")
        page.fill("#importContent", json.dumps(saved, ensure_ascii=False))
        action("do-import")
        expect(field("剧本")).to_have_value("正文候选一")
        assert page.locator(".assetLine").count() == 3
    page.click('[data-open="C01"]')
    corner("外貌")
    generate("新的公共造型")
    action("ai-accept")
    action("save-edit")
    page.click('[data-episode="1"]')
    page.click('[data-open="C01"]')
    expect(field("外貌")).to_have_value("新的公共造型")
    corner("外貌", "restore")
    expect(field("外貌")).to_have_value("造型描述")
    action("save-edit")
    generate({"场景": [{"地点": "场景测试", "时段": "日", "提示词": "原场景"}]}, "extract")
    expect(page.locator(".resultRow")).to_have_count(1)
    expect(page.locator("[data-result]")).not_to_be_checked()
    expect(page.locator(".resultRow")).to_contain_text("转公共后复用")
    page.check("[data-result]")
    action("ai-accept")
    expect(page.locator('[data-open="S01"]')).to_be_visible()
    action("library")
    action("add-template")
    field("标题").fill("我的模板")
    corner("提示词")
    generate("请把 {{目标}} 写成可见的动作。")
    action("ai-accept")
    action("save-template")
    page.locator(".templateName").first.click()
    field("目标").fill("原参数")
    corner("目标")
    generate("参数二")
    action("ai-accept")
    expect(page.locator("#templateText")).to_contain_text("参数二")
    corner("目标", "restore")
    expect(page.locator("#templateText")).to_contain_text("原参数")
    action("write-template")
    action("ai-context")
    expect(page.locator("#sendPreview")).to_contain_text("请把 原参数 写成可见的动作。")
    action("ai-close")
    assert not warnings and not replies and len(requests) == 9, warnings
    print("PASS · 多剧本、分集、公共资产、AI 版本、模板、提取分镜、整剧与单集 ZIP、底稿恢复和密钥隔离")


def check_legacy(page):
    failures = []
    page.on("pageerror", lambda e: failures.append(str(e)))
    page.route("https://**/*", lambda r: r.abort())
    page.set_default_timeout(4000)
    page.goto((ROOT / "index.html").as_uri())
    old = {"active": "Uabc", "list": [
        {"id": "Uabc", "content": {
            "format": "lmd-work", "version": 1,
            "draft": {"剧名": "旧稿", "画幅": "16:9",
                      "剧集": [{"集号": 1, "剧本": "旧正文"}, {"集号": 2, "剧本": "旧第二集"}],
                      "角色": [{"编号": "C05", "姓名": "原人物", "外貌": "测试资料"}],
                      "场景": [{"编号": "S02", "地点": "原场景", "时段": "日", "提示词": "说明", "首集": 2}]},
            "notes": {"灵感立项": "旧笔记"}, "inputs": {"Ufff": {"题材": "原参数"}}, "counters": {}
        }},
        {"id": "Udef", "content": {"剧名": "另一本"}}
    ]}
    library = {"format": "lmd-personal-library", "version": 1, "favorites": ["Ufff"],
               "items": [{"id": "Ufff", "title": "自建条目", "kind": "提示词", "stage": "分集剧本",
                          "prompt": "模板 {{题材}}", "use": "", "method": "", "check": ""}]}
    page.evaluate("""([old, library]) => {
        localStorage.removeItem('lmd-author.books.2')
        localStorage.setItem('lmd-author.projects.1', JSON.stringify(old))
        localStorage.setItem('lmd-author.library.1', JSON.stringify(library))
    }""", [old, library])
    page.reload()
    expect(page.locator("#project option")).to_have_count(2)
    expect(page.locator("#project")).to_have_value("Uabc")
    expect(page.locator('main [data-field="剧本"]')).to_have_value("旧正文")
    page.click('[data-episode="2"]')
    expect(page.locator('main [data-field="剧本"]')).to_have_value("旧第二集")
    page.click('[data-phone="assets"]')
    expect(page.locator('[data-open="S02"]')).to_have_text("原场景 · 日")
    page.click('[data-assets="common"]')
    expect(page.locator('[data-open="C05"]')).to_contain_text("原人物")
    page.click('[data-link="C05"]')
    page.click("#more")
    page.click('#modal [data-action="legacy-notes"]')
    expect(page.locator('#modal [data-field="灵感立项"]')).to_have_value("旧笔记")
    page.keyboard.press("Escape")
    page.click("#more")
    page.click('#modal [data-action="library"]')
    page.click('[data-read="Ufff"]')
    expect(page.locator("#templateText")).to_have_text("模板 原参数")
    page.keyboard.press("Escape")
    page.reload()
    expect(page.locator(".sheet h1")).to_have_text("第二集")
    page.click('[data-phone="assets"]')
    expect(page.locator(".assetLine")).to_have_count(2)
    assert page.evaluate("JSON.parse(localStorage.getItem('lmd-author.projects.1'))") == old
    assert page.evaluate("JSON.parse(localStorage.getItem('lmd-author.library.1'))") == library
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click('[data-action="add-episode"]')
    page.click('[data-phone="assets"]')
    page.click('#export')
    expect(page.locator(".sheet h1")).to_have_text("第三集")
    expect(page.locator('main [data-field="剧本"]')).to_be_focused()
    page.click('[data-view="boards"]')
    page.click('[data-action="episode-menu"]')
    page.click('#modal [data-action="export-current"]')
    expect(page.locator('main [data-field="剧本"]')).to_be_focused()
    page.click('[data-phone="assets"]')
    page.locator('[data-create="角色"]').first.click()
    page.click('#modal [data-action="save-edit"]')
    expect(page.locator('#modal [data-field="姓名"]')).to_be_focused()
    page.fill('#modal [data-field="姓名"]', "验证名字")
    page.click('#modal [data-action="save-edit"]')
    expect(page.locator('#modal [data-field="外貌"]')).to_be_focused()
    page.fill('#modal [data-field="外貌"]', "验证造型")
    page.click('#modal [data-action="save-edit"]')
    expect(page.locator(".assetLine")).to_have_count(1)
    assert not failures, failures
    print("PASS · 手机界面、旧项目迁移、个人模板、填写记录及笔记")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            check(browser.new_page(accept_downloads=True, viewport={"width": 1366, "height": 800}))
            check_legacy(browser.new_page(viewport={"width": 390, "height": 844}))
        finally:
            browser.close()
