"""End-to-end checks for whole episodes, local saves and isolated API profiles. No paid calls."""
import json
import zipfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DS = "https://api.deepseek.com"
OT = "https://api.onetoken.love/v1"
CUSTOM = "https://writer.example.test/openai/v1"
LOCAL = "http://127.0.0.1:11434/v1"
TOKEN = {DS: "fake-deepseek-test", OT: "fake-onetoken-test", CUSTOM: "fake-custom-test", LOCAL: ""}
PASSWORD = "not-a-real-passphrase"


def packet(name):
    return {"标题": name + "标题", "梗概": name + "简介", "正文": name + "正文\n第二行",
            "人物": [{"姓名": "测试甲", "外貌": "测试造型", "戏份": "主角"}],
            "场景": [{"地点": "测试房间", "时段": "夜", "提示词": "测试环境提示"}],
            "道具": [{"名称": "测试道具", "提示词": "材质和外形"}], "复用": []}


def check(page):
    replies, calls, problems = [], [], []
    page.on("pageerror", lambda e: problems.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    page.set_default_timeout(4800)

    def mock(route):
        req = route.request
        base = next((root for root in TOKEN if req.url in (root + "/chat/completions", root + "/models")), None)
        if not base:
            problems.append("Unexpected API destination")
            return route.abort()
        headers = {"Access-Control-Allow-Origin": "*",
                   "Access-Control-Allow-Headers": "authorization,content-type",
                   "Access-Control-Allow-Methods": "GET,POST,OPTIONS"}
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        key = TOKEN[base]
        assert req.headers.get("authorization") == ("Bearer " + key if key else None)
        if req.method == "GET":
            assert req.url.endswith("/models")
            return route.fulfill(headers=headers, json={"data": [{"id": "deepseek-flash" if base == DS else "local-test"}]})
        assert req.method == "POST" and req.url.endswith("/chat/completions")
        assert all(v not in req.post_data for v in TOKEN.values() if v)
        assert replies, "Unexpected request"
        calls.append((base, req.post_data_json))
        candidate = replies.pop(0)
        if candidate is None:
            return route.fulfill(status=429, headers=headers, json={"error": "rate limit"})
        text = candidate if isinstance(candidate, str) else json.dumps(candidate, ensure_ascii=False)
        if base == DS:
            assert req.post_data_json["model"] == "deepseek-flash"
            assert req.post_data_json["response_format"] == {"type": "json_object"}
            frames = [{"choices": [{"delta": {"reasoning_content": "reasoning is hidden"}}]},
                      {"choices": [{"delta": {"content": text[:18]}}]},
                      {"choices": [{"delta": {"content": text[18:]}, "finish_reason": "stop"}]}]
            body = "".join("data: " + json.dumps(v) + "\n\n" for v in frames) + "data: [DONE]\n\n"
            return route.fulfill(headers=headers, content_type="text/event-stream", body=body)
        assert "response_format" not in req.post_data_json
        return route.fulfill(headers=headers, json={"choices": [{"message": {"content": text}, "finish_reason": "stop"}]})

    page.route("https://**/*", mock)
    page.route("http://**/*", mock)
    page.goto((ROOT / "index.html").as_uri())

    def action(name):
        panel = next((p + " " for p in ["#apiPanel", "#writerPanel", "#modal"]
                      if page.locator(p + "[open]").count()), "")
        page.locator(panel + f'[data-action="{name}"]:visible').first.click()

    def field(name):
        return page.locator(f'main [data-field="{name}"]')

    def provider(name):
        page.click(f'[data-provider="{name}"]')

    def generate(reply, title, button="generate-episode"):
        before = len(calls)
        replies.append(reply)
        action(button)
        expect(page.locator("#episodeResult h3")).to_have_text(title)
        expect(page.locator('[data-action="ai-accept"]')).to_be_visible()
        assert len(calls) == before + 1 and not replies

    def remember():
        page.check("#otRemember")
        page.fill("#otPass", PASSWORD)
        page.fill("#otConfirm", PASSWORD)

    def allow_endpoint(base):
        page.fill("#apiBase", base)
        expect(page.locator("#otKey")).to_be_disabled()
        with page.expect_navigation(wait_until="load"):
            action("approve-custom")
        expect(page.locator("#apiBase")).to_have_value(base)
        expect(page.locator("#otKey")).to_be_enabled()
        expect(page.locator("#otKey")).to_have_value("")

    def save_profile(base, model=""):
        if TOKEN[base]:
            page.fill("#otKey", TOKEN[base])
        action("ot-list")
        expect(page.locator("#otListArea")).to_be_visible()
        if model:
            page.fill("#otModel", model)
        action("ot-save")
        expect(page.locator("#apiPanel")).to_be_hidden()

    assert not calls and not problems
    action("new-book")
    page.fill('#modal [data-field="剧名"]', "整集流程测试")
    action("save-edit")
    action("generate-episode")
    expect(page.locator("#apiPanel")).to_be_visible()
    assert not calls
    provider("deepseek")
    expect(page.locator("#otModel")).to_have_value("deepseek-flash")
    page.fill("#otKey", TOKEN[DS])
    action("ot-list")
    expect(page.locator("#otListArea")).to_be_visible()
    remember()
    generate(packet("甲"), "甲标题", "ot-save")
    assert calls[-1][0] == DS
    sent = json.dumps(calls[-1][1], ensure_ascii=False)
    assert "整集流程测试" in sent and "localminidrama-writer" in sent
    assert "标题" in sent and "本集资产" in sent and "完整正文" in sent
    expect(field("剧本")).to_have_value("")
    expect(page.locator(".resultRow")).to_have_count(3)
    expect(page.locator('[data-action="ai-accept"]')).to_contain_text("采用并保存")
    generate(packet("乙"), "乙标题", "ai-send")
    page.click('[data-version="1"]')
    expect(page.locator("#episodeResult h3")).to_have_text("甲标题")
    action("ai-accept")
    expect(field("标题")).to_have_value("甲标题")
    expect(field("简介")).to_have_value("甲简介")
    expect(field("剧本")).to_have_value("甲正文\n第二行")
    expect(page.locator(".assetLine")).to_have_count(3)
    page.click('[data-open="C01"]')
    page.check("#shared")
    action("save-edit")
    field("剧本").fill("首集保存版本")
    action("save-episode")
    field("剧本").fill("首集未确认更改")
    action("add-episode")
    field("简介").fill("本集要求")
    field("剧本").fill("第二集原稿")
    action("save-episode")
    second = {"本集": {"集号": 2, "标题": "第二集新标题", "简介": "本集概述", "剧本": "新正文"},
              "资产": {"角色": [{"姓名": "测试甲"}], "道具": [{"名称": "道具乙", "提示词": "乙外形"}]}}
    generate(second, "第二集新标题")
    sent = json.dumps(calls[-1][1], ensure_ascii=False)
    assert "本集要求" in sent and "第二集原稿" in sent and "测试甲" in sent
    assert "测试房间" not in sent and "首集未确认更改" not in sent
    expect(field("剧本")).to_have_value("第二集原稿")
    expect(page.locator('[data-action="ai-accept"]')).to_contain_text("替换并保存")
    expect(page.locator(".resultRow")).to_have_count(2)
    action("ai-close")
    page.reload()
    action("episode-menu")
    action("episode-preview")
    expect(page.locator("#episodeResult h3")).to_have_text("第二集新标题")
    page.click(".previewAssets summary")
    page.uncheck('[data-result="1"]')
    action("ai-accept")
    expect(field("剧本")).to_have_value("新正文")
    expect(page.locator(".assetLine")).to_have_count(1)
    expect(page.locator('[data-open="C01"]')).to_contain_text("测试甲")
    page.reload()
    expect(field("剧本")).to_have_value("新正文")
    action("episode-menu")
    action("saved-episode")
    page.select_option("#savedVersion", "1")
    action("restore-episode")
    expect(field("剧本")).to_have_value("第二集原稿")
    expect(field("简介")).to_have_value("本集要求")
    expect(page.locator(".assetLine")).to_have_count(1)
    page.click('[data-episode="1"]')
    expect(field("剧本")).to_have_value("首集未确认更改")
    action("episode-menu")
    action("saved-episode")
    action("restore-episode")
    expect(field("剧本")).to_have_value("首集保存版本")
    expect(page.locator(".assetLine")).to_have_count(3)
    expect(page.locator("#apiSettings")).to_have_attribute("data-state", "locked")
    page.click("#apiSettings")
    page.fill("#unlockPassword", PASSWORD)
    action("ot-unlock")
    expect(page.locator("#unlockArea")).to_be_hidden()
    action("ot-save")
    # Both a malformed generation and a rate limit must preserve prior drafts and never retry.
    before = len(calls)
    replies.append('{"标题":"未完成"')
    action("generate-episode")
    expect(page.locator("#writerNotice")).to_contain_text("JSON")
    expect(field("剧本")).to_have_value("首集保存版本")
    replies.append(None)
    action("ai-send")
    expect(page.locator("#writerNotice")).to_contain_text("429")
    assert len(calls) == before + 2
    action("ai-close")
    page.click("#apiSettings")
    provider("onetoken")
    expect(page.locator("#otKey")).to_have_value("")
    save_profile(OT, "onetoken-text")
    generate(packet("另一接口"), "另一接口标题")
    assert calls[-1][0] == OT and calls[-1][1]["model"] == "onetoken-text"
    action("ai-close")
    page.click("#apiSettings")
    provider("deepseek")
    expect(page.locator("#otKey")).to_have_value("")
    action("ot-save")
    generate(packet("换回"), "换回标题")
    assert calls[-1][0] == DS
    action("ai-close")
    page.click("#apiSettings")
    provider("custom")
    page.fill("#apiBase", "http://cloud.example.test/v1")
    expect(page.locator("#otKey")).to_be_disabled()
    expect(page.locator('[data-action="approve-custom"]')).to_be_hidden()
    allow_endpoint(CUSTOM)
    expect(field("剧本")).to_have_value("首集保存版本")
    page.fill("#otKey", TOKEN[CUSTOM])
    remember()
    save_profile(CUSTOM, "my-text")
    generate(packet("自定义"), "自定义标题")
    assert calls[-1][0] == CUSTOM
    action("ai-close")
    page.reload()
    page.click("#apiSettings")
    expect(page.locator("#apiBase")).to_have_value(CUSTOM)
    page.fill("#unlockPassword", PASSWORD)
    action("ot-unlock")
    expect(page.locator("#unlockArea")).to_be_hidden()
    page.fill("#otKey", TOKEN[CUSTOM])
    page.fill("#apiBase", LOCAL)
    expect(page.locator("#otKey")).to_have_value("")
    expect(page.locator("#otKey")).to_be_disabled()
    expect(page.locator('[data-action="ot-list"]')).to_be_disabled()
    allow_endpoint(LOCAL)
    save_profile(LOCAL, "local-test")
    generate(packet("本机"), "本机标题")
    assert calls[-1][0] == LOCAL
    action("ai-close")
    page.reload()
    expect(page.locator("#apiSettings")).to_have_attribute("data-state", "ready")
    storage = page.evaluate("JSON.stringify(localStorage)")
    assert all(v not in storage for v in TOKEN.values() if v)
    assert PASSWORD not in storage and "reasoning is hidden" not in storage
    with page.expect_download() as result:
        action("export")
    with zipfile.ZipFile(result.value.path()) as archive:
        assert archive.namelist() == ["project.json"]
        value = archive.read("project.json").decode()
        project = json.loads(value)
        assert [ep["script_content"] for ep in project["episodes"]] == ["首集保存版本", "第二集原稿"]
        assert len(project["characters"]) == len(project["scenes"]) == len(project["props"]) == 1
        assert project["drama"]["metadata"]["lmd_author_assets"]["episodes"][1] == {"C": [0], "S": [], "P": []}
    with page.expect_download() as result:
        action("backup-work")
    backup = result.value.path().read_text(encoding="utf-8")
    assert "自定义标题" in backup and "自定义标题" not in value
    for secret in [*TOKEN.values(), *TOKEN.keys(), PASSWORD, "my-text", "deepseek-flash", "local-test"]:
        if secret:
            assert secret not in value and secret not in backup
    page.click("#apiSettings")
    action("ot-clear")
    page.click("#apiSettings")
    expect(page.locator("#apiBase")).to_have_value("")
    page.fill("#apiBase", LOCAL)
    expect(page.locator("#otKey")).to_be_disabled()
    expect(page.locator('[data-action="approve-custom"]')).to_be_visible()
    provider("deepseek")
    expect(page.locator("#unlockArea")).to_be_visible()
    action("ot-close-config")
    assert not problems and not replies, problems
    print("PASS · 整集一键生成、三版候选、分集保存、三种服务、地址授权、无密钥本机模式与 ZIP 隔离")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            check(browser.new_page(accept_downloads=True, viewport={"width": 1280, "height": 800}))
        finally:
            browser.close()
