"""Verify the distribution using only Python's standard library and Node.js."""
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = "localminidrama-writer"


def node(*args, ok=True):
    run = subprocess.run(
        ["node", *map(str, args)], cwd=ROOT, encoding="utf-8",
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    if (run.returncode == 0) != ok:
        raise AssertionError(run.stdout + run.stderr)
    if ok:
        print(run.stdout.strip())


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    node("tools/build.cjs", "--check")
    node("tests/model.cjs")
    for name in ["README.md", "skills/" + SKILL + "/SKILL.md"]:
        doc = ROOT / name
        for target in re.findall(r"\]\(([^)]+)\)", doc.read_text(encoding="utf-8")):
            if target.startswith(("https://", "#")):
                continue
            file = re.split("[#?]", target)[0]
            assert (doc.parent / file).is_file(), target
    files = ROOT / "downloads"
    assert {x.name for x in files.iterdir() if x.is_file()} == {
        "writing-desk.zip", SKILL + ".zip", "handbook.md"
    }
    assert len(re.findall(r"^### [WSP]\d\d · ", (files / "handbook.md").read_text(encoding="utf-8"), re.M)) == 64
    with zipfile.ZipFile(files / "writing-desk.zip") as book:
        assert book.testzip() is None and book.namelist() == ["index.html"]
        assert book.read("index.html") == (ROOT / "index.html").read_bytes()
        html = book.read("index.html").decode()
        assert "connect-src 'none'" in html
        assert html.count("<script>") == html.count("</script>") == 1
        assert not re.search(r"<(?:script|img|link|iframe)\b[^>]*\b(?:src|href)\s*=", html, re.I)
    with tempfile.TemporaryDirectory() as directory:
        tmp = Path(directory)
        expected = {
            SKILL + "/" + f for f in (
                "SKILL.md", "references/draft.md", "references/writing.md",
                "references/screenwriting.md", "references/prompts.md", "scripts/pack.cjs"
            )
        }
        with zipfile.ZipFile(files / (SKILL + ".zip")) as package:
            assert set(package.namelist()) == expected and package.testzip() is None
            for name in expected:
                assert package.read(name) == (ROOT / "skills" / name).read_bytes()
            package.extractall(tmp)
        tool = tmp / SKILL / "scripts/pack.cjs"
        data = {"剧名": "字段校验", "画幅": "9:16", "剧集": [{"集号": 1, "剧本": "占位\n换行"}]}
        first = tmp / "first.json"
        first.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        second = tmp / "second.json"
        second.write_text(json.dumps({"剧集": [{"集号": 2, "剧本": "字段校验"}]}), encoding="utf-8")
        combined = tmp / "combined.json"
        archive = tmp / "package.zip"
        node(tool, "--check", first)
        node(tool, "--merge", first, second, combined)
        assert len(read_json(combined)["剧集"]) == 2
        node(tool, combined, archive)
        old = archive.read_bytes()
        node(tool, combined, archive, ok=False)
        assert archive.read_bytes() == old
        with zipfile.ZipFile(archive) as z:
            assert z.namelist() == ["project.json"] and z.testzip() is None
            project = json.loads(z.read("project.json"))
            assert project["version"] == "1.4"
            assert project["drama"]["metadata"]["aspect_ratio"] == "9:16"
            assert project["episodes"][0]["script_content"] == "占位\n换行"
            assert project["episodes"][1]["episode_number"] == 2
    print("PASS · 文档链接、独立页面、Skill 内容与命令行导出")


if __name__ == "__main__":
    main()
