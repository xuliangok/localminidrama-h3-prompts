"""Verify the series dialog, saves, pause and private ZIP export with an intercepted text API."""
import json
import zipfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "index.html").as_uri()
TITLE = "书页里的来信"
TOKEN = "fake-series-test"
HEADERS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization,content-type",
           "Access-Control-Allow-Methods": "POST,OPTIONS"}


def outline():
    return {"剧名": TITLE, "主线": "顾遥整理旧书店，循着一封旧信找到母亲的笔友，把迟到的回信交给她。",
            "角色": [{"姓名": "顾遥", "外貌": "棕色围裙，齐肩短发", "别名": ["小遥"]}],
            "场景": [{"地点": "旧书店", "时段": "日", "提示词": "木书架，窗边有一张长桌"}],
            "道具": [{"名称": "旧信", "提示词": "浅黄信纸，边缘折痕"}],
            "分集大纲": [{"集号": i, "标题": t, "梗概": p, "人物": ["小遥"], "场景": ["旧书店·日"], "道具": ["旧信"]}
                       for i, (t, p) in enumerate([
                           ("夹在书里的信", "顾遥发现一封未寄出的旧信，信封上的名字与母亲相同。"),
                           ("消失的门牌", "信上的门牌已经撤去，顾遥在旧书店的借阅卡上找到了同一个地址。"),
                           ("等了二十年", "顾遥等到老顾客归还最后一本书，终于把回信交还原主。")], 1)]}


def episode(i):
    return {"集号": i, "标题": "模型另拟标题", "简介": "摘要" + str(i), "复用": ["C01", "S01", "P01"],
            "角色": [{"姓名": "小遥", "外貌": "禁止修改造型"}],
            "分场": [{"秒数": 25, "正文": "旧书店 · 日。顾遥翻开借阅簿，手指停在第%d页。" % i},
                     {"秒数": 65, "正文": "顾遥拿起旧信。窗外响起自行车铃。"}],
            "衔接": {"结尾": ["信封背面露出半截邮戳。", "顾遥听见有人在门外叫她的名字。", "两个人在窗边读完了信。"][i-1],
                   "状态": [{"编号": "P01", "现状": "顾遥握着旧信"}], "未解伏笔": "谁寄的信" if i < 3 else ""}}


def respond(route, data):
    if data is None:
        return route.fulfill(status=429, headers=HEADERS, json={"error": "rate limit"})
    content = data if isinstance(data, str) else json.dumps(data, ensure_ascii=False)
    return route.fulfill(headers=HEADERS, json={"choices": [{"message": {"content": content}, "finish_reason": "stop"}]})


def check(page):
    errors, replies, calls, held, downloads = [], [], [], [], []
    page.set_default_timeout(6200)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.on("download", lambda download: downloads.append(download))

    def mock(route):
        req = route.request
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=HEADERS)
        assert req.url == "https://api.onetoken.love/v1/chat/completions"
        assert req.method == "POST" and req.headers["authorization"] == "Bearer " + TOKEN
        assert TOKEN not in req.post_data
        msg = req.post_data_json["messages"]
        assert "localminidrama-writer" in msg[0]["content"]
        question = msg[-1]["content"]
        assert "保留的旧稿" not in question
        calls.append(json.loads(question.splitlines()[-1]))
        assert replies, "unexpected generation"
        answer = replies.pop(0)
        if answer == "hold":
            return held.append(route)
        respond(route, answer)

    page.route("https://**/*", mock)
    page.route("http://**/*", mock)
    page.goto(URL)
    expect(page.locator("#generateSeries")).to_be_visible()
    assert page.url == URL and "第一集" in page.title()
    assert page.locator("body").inner_text().strip() and not page.locator("dialog[open]").count()
    panel = page.locator("#seriesPanel")

    def act(s):
        panel.locator(f'[data-action="series-{s}"]').first.click()

    def configure():
        page.fill("#otKey", TOKEN)
        page.fill("#otModel", "text-test")
        page.click('[data-action="ot-save"]')
        expect(page.locator("#apiPanel")).to_be_hidden()

    def bookshelf():
        return page.evaluate("JSON.parse(localStorage.getItem('lmd-author.books.2')).list")

    def book():
        return bookshelf()[-1]["content"]

    def state():
        return book()["work"]["draft"]["剧集"]

    page.fill('main [data-field="剧本"]', "保留的旧稿")
    page.click("#generateSeries")
    act("plan")
    expect(page.locator("#seriesNotice")).to_contain_text("请填写故事简介")
    panel.locator('[data-field="简介"]').fill("整理旧书店时，顾遥意外发现一封母亲二十年前写下的信。")
    page.fill("#seriesCount", "3")
    page.fill("#seriesDuration", "1.5")
    page.select_option("#seriesUnit", "60")
    act("plan")
    configure()
    assert not calls
    replies.append(outline())
    act("plan")
    expect(panel.locator("[data-plan]")).to_have_count(3)
    assert len(calls) == 1 and calls[0]["每集秒数"] == 90 and calls[0]["总集数"] == 3
    assert len(bookshelf()) == 2 and not book()["series"]["approved"]
    assert not state()[0]["剧本"] and not downloads
    panel.locator(".seriesOverview summary").click()
    panel.locator('[data-field="主线"]').fill("作者修改的主线")
    panel.locator(".seriesOverview summary").click()
    panel.locator('[data-plan="1"] > summary').click()
    panel.locator('[data-refs-for="1"] summary').click()
    panel.locator('[data-plan-ref="P01"]').uncheck()
    assert book()["series"]["outline"][0]["资产"] == ["C01", "S01"]
    panel.locator('[data-plan="1"] [data-field="标题"]').fill("未寄出的回信")
    panel.locator('[data-plan="1"] [data-field="简介"]').fill("发现旧信后，顾遥决定找出收信人。")
    act("close")
    page.click("#generateSeries")
    expect(panel.locator('[data-plan="1"] > summary b')).to_have_text("未寄出的回信")
    assert len(calls) == 1
    replies.extend([episode(1), None])
    act("confirm")
    retry = panel.locator('[data-action="series-resume"]')
    expect(retry).to_have_text("继续生成第二集")
    expect(page.locator("#seriesNotice")).to_have_class("otInfo bad")
    assert calls[1]["全剧主线"] == "作者修改的主线" and calls[1]["本集"]["资产"] == ["C01", "S01"]
    assert calls[1]["本集"]["标题"] == "未寄出的回信" and calls[1]["本集"]["梗概"].startswith("发现旧信后")
    assert calls[2]["上集收尾"]["未解伏笔"] == "谁寄的信"
    assert calls[2]["最新资产状态"]["P01"] == "顾遥握着旧信"
    assert "自行车铃" in calls[2]["上集收尾"]["正文末段"]
    assert [bool(ep["剧本"]) for ep in state()] == [True, False, False]
    assert not downloads and not replies
    page.reload()
    expect(page.locator("#generateSeries")).to_have_text("继续整剧 1/3")
    page.click("#generateSeries")
    assert len(calls) == 3
    act("resume")
    configure()
    replies.append("hold")
    with page.expect_request(lambda request: request.method == "POST"):
        act("resume")
    act("after")
    assert held and len(held) == 1
    respond(held.pop(), episode(2))
    expect(retry).to_have_text("继续生成第三集")
    assert len(calls) == 4 and calls[3] == calls[2]
    assert [bool(ep["剧本"]) for ep in state()] == [True, True, False]
    assert not downloads
    replies.append("hold")
    with page.expect_request(lambda request: request.method == "POST"):
        act("resume")
    act("stop")
    held.pop().abort()
    expect(retry).to_have_text("继续生成第三集")
    assert len(calls) == 5 and not state()[-1]["剧本"]
    replies.append(episode(3))
    with page.expect_download() as received:
        act("resume")
    expect(page.locator("#seriesProgress")).to_have_text("整剧已完成")
    assert [c["本集"]["集号"] for c in calls[1:]] == [1, 2, 2, 3, 3]
    assert calls[-1]["本集"]["是否终集"] and calls[-1]["已写剧情"][1]["已发生"] == "摘要2"
    assert len(downloads) == 1 and received.value.suggested_filename == TITLE + ".zip"
    with zipfile.ZipFile(received.value.path()) as zipped:
        assert zipped.namelist() == ["project.json"]
        content = zipped.read("project.json").decode("utf-8")
        assert TOKEN not in content and "未解伏笔" not in content and "保留的旧稿" not in content
        project = json.loads(content)
        eps = project["episodes"]
        assert eps[0]["title"] == "未寄出的回信"
        assert [ep["episode_number"] for ep in eps] == [1, 2, 3]
        assert all("01:30" in ep["script_content"] and ep["duration"] == 2 for ep in eps)
        meta = project["drama"]["metadata"]
        assert meta["lmd_author_target_seconds"] == [90] * 3
        assert meta["lmd_author_assets"]["episodes"] == [{"C": [0], "S": [0], "P": [0]}] * 3
        assert "禁止修改造型" not in content and "棕色围裙" in content
    assert all(book()["links"][code]["episodes"] == [1, 2, 3] for code in ("C01", "S01", "P01"))
    assert TOKEN not in json.dumps(bookshelf()) and len(book()["work"]["draft"]["角色"]) == 1
    with page.expect_download():
        act("export")
    assert len(calls) == 6
    act("close")
    page.select_option("#project", index=0)
    expect(page.locator('main [data-field="剧本"]')).to_have_value("保留的旧稿")
    assert not errors and not replies, errors
    print("PASS · 大纲确认、按集保存、限流恢复、两种暂停、连贯资料、资产复用、原稿隔离与自动及手动 ZIP")

    # Fail after episode 1 is written in memory. A quota error must prevent episode 2 from starting.
    page.click("#generateSeries")
    panel.locator('[data-field="简介"]').fill("第二份测试故事")
    page.fill("#seriesCount", "3")
    replies.append(outline())
    act("plan")
    page.uncheck("#seriesAutoZip")
    page.evaluate("""() => {
      window.originalSetItem=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key==='lmd-author.books.2'){
          const b=JSON.parse(value).list.at(-1).content
          if(b.series?.approved && b.work.draft.剧集[0].剧本)throw new DOMException('quota','QuotaExceededError')
        }
        return window.originalSetItem.call(this,key,value)
      }
    }""")
    replies.append(episode(1))
    act("confirm")
    expect(panel.locator('[data-action="series-backup"]')).to_be_visible()
    expect(page.locator("#seriesNotice")).to_contain_text("保存失败")
    assert not state()[0]["剧本"] and len(calls) == 8
    with page.expect_download() as backup:
        act("backup")
    backup_text = backup.value.path().read_text(encoding="utf-8")
    assert json.loads(backup_text)["work"]["draft"]["剧集"][0]["剧本"] and TOKEN not in backup_text
    page.evaluate("() => {Storage.prototype.setItem=window.originalSetItem}")
    act("save")
    expect(retry).to_have_text("继续生成第二集")
    assert state()[0]["剧本"] and not state()[1]["剧本"] and len(calls) == 8
    act("close")
    page.locator('[data-action="menu"]').click()
    page.locator('[data-action="import"]').click()
    page.fill("#importContent", backup_text)
    page.locator('[data-action="do-import"]').click()
    page.click("#generateSeries")
    expect(retry).to_have_text("继续生成第二集")
    expect(page.locator("#seriesAutoZip")).not_to_be_checked()
    before = len(downloads)
    replies.extend([episode(2), episode(3)])
    act("resume")
    expect(page.locator("#seriesProgress")).to_have_text("整剧已完成")
    assert [c["本集"]["集号"] for c in calls[8:]] == [2, 3] and len(downloads) == before
    assert not errors and not replies, errors
    print("PASS · 写入失败停止调用、即时备份、保存重试、换稿导入续写与关闭自动下载")

    # Incomplete outline batches must survive re-opening and may never start writing on their own.
    act("new")
    page.fill("#seriesCount", "17")
    rows = [{"集号": i, "标题": f"标题{i}", "梗概": f"梗概{i}"} for i in range(1, 18)]
    replies.extend([{"分集大纲": rows[:16], "主线": "主线不变"}, {"分集大纲": []}])
    act("plan")
    expect(panel.locator('[data-action="series-continue-plan"]')).to_be_visible()
    assert len(book()["series"]["outline"]) == 16 and not book()["series"]["approved"]
    assert calls[-1]["本批起止集号"] == [17, 17] and len(calls) == 12
    act("close")
    page.click("#generateSeries")
    replies.append({"分集大纲": rows[16:]})
    act("continue-plan")
    expect(panel.locator("[data-plan]")).to_have_count(17)
    assert calls[-1] == calls[-2] and len(calls) == 13
    assert not book()["series"]["approved"] and not state()[0]["剧本"]
    assert not errors and not replies, errors
    print("PASS · 大纲分批保存、异常批次单独重试、确认前正文留空")

    # An individual outline field uses the existing AI dialog and only the relevant story context.
    panel.locator('[data-plan="5"] > summary').click()
    panel.locator('[data-plan="5"] [data-generate]').first.click()
    page.click('[data-action="ai-context"]')
    expect(page.locator("#sendPreview")).to_contain_text("梗概4")
    expect(page.locator("#sendPreview")).to_contain_text("梗概6")
    expect(page.locator("#sendPreview")).not_to_contain_text("梗概17")
    page.click('[data-action="ai-close"]')
    act("new")
    panel.locator('[data-field="简介"]').fill("自定义服务刷新后保留这段文字")
    page.fill("#seriesCount", "11")
    page.fill("#seriesDuration", "105")
    panel.locator('[data-action="ot-config"]').click()
    page.click('[data-provider="custom"]')
    page.fill("#apiBase", "http://127.0.0.1:11434/v1")
    with page.expect_navigation(wait_until="load"):
        page.click('[data-action="approve-custom"]')
    expect(page.locator("#apiBase")).to_have_value("http://127.0.0.1:11434/v1")
    page.click('[data-action="ot-close-config"]')
    expect(panel.locator('[data-field="简介"]')).to_have_value("自定义服务刷新后保留这段文字")
    expect(page.locator("#seriesCount")).to_have_value("11")
    expect(page.locator("#seriesDuration")).to_have_value("105")
    assert not errors and len(calls) == 13, errors
    print("PASS · 大纲局部改写的相邻集资料与自定义接口刷新后的故事设定")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            check(browser.new_page(accept_downloads=True, viewport={"width": 1280, "height": 800}))
        finally:
            browser.close()
