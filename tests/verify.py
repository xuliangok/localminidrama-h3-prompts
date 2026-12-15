"""Offline verification. Needs Python 3.9+ and Node.js 18+; no third-party packages."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parent.parent
SKILL = "localminidrama-writer"
PACKER = ROOT / "skills" / SKILL / "scripts/pack.cjs"
RATIOS = {"9:16", "16:9", "4:3", "3:4", "1:1", "21:9"}


def load(p):
    return json.loads(p.read_text(encoding="utf-8"))


def node(*args, cwd=ROOT, expect_ok=True):
    result = subprocess.run(["node", *map(str, args)], cwd=cwd,
                            encoding="utf-8", capture_output=True, timeout=30)
    if (result.returncode == 0) != expect_ok:
        raise AssertionError(result.stdout + result.stderr)
    return result


def project(p):
    with zipfile.ZipFile(p) as f:
        if f.namelist() != ["project.json"] or f.testzip() is not None:
            raise AssertionError(f"Invalid project zip: {p.name}")
        return json.loads(f.read("project.json").decode("utf-8"))


class LibraryTest(unittest.TestCase):
    def test_build_and_links(self):
        node("tools/build.cjs", "--check")
        import re
        for file in ROOT.rglob("*.md"):
            text = file.read_text(encoding="utf-8")
            for link in re.findall(r'\]\(([^)\s]+)\)', text):
                if "://" in link or link.startswith("#"):
                    continue
                path = link.split("#")[0].split("?")[0]
                target = (file.parent / path).resolve()
                self.assertTrue(target.is_relative_to(ROOT) and target.exists(), (file, link))

    def test_catalog(self):
        metadata = load(ROOT / "library.json")
        ids = {item["id"] for item in metadata}
        self.assertEqual(len(ids), len(metadata))
        self.assertEqual(ids, {p.stem for p in (ROOT / "projects").glob("*.zip")})
        self.assertEqual(ids, {p.stem for p in (ROOT / "drafts").glob("*.json")})
        counts = dict(episodes=0, shots=0, roles=0, scenes=0, props=0)
        ratios = set()
        for slug in sorted(ids):
            with self.subTest(slug=slug):
                src = load(ROOT / "drafts" / f"{slug}.json")
                out = project(ROOT / "projects" / f"{slug}.zip")
                self.assertEqual(out["version"], "1.4")
                self.assertEqual(out["drama"]["title"], src["剧名"])
                self.assertEqual(out["drama"]["metadata"]["aspect_ratio"], src["画幅"])
                ratios.add(src["画幅"])
                maps = {}
                for ch, en, count_name in [("角色","characters","roles"),("场景","scenes","scenes"),("道具","props","props")]:
                    table = {r["编号"]:i for i,r in enumerate(src[ch])}
                    self.assertEqual(len(table), len(out[en]))
                    maps[ch] = table
                    counts[count_name] += len(table)
                    for row in out[en]:
                        self.assertIsNone(row["image_file"])
                        self.assertEqual(row["extra_image_files"], [])
                        if ch != "道具":
                            self.assertTrue(row["polished_prompt"])
                        if ch != "角色":
                            self.assertTrue(row["prompt"])
                            self.assertIn(row["episode_index"], range(len(out["episodes"])))
                counts["episodes"] += len(out["episodes"])
                self.assertEqual(len(out["episodes"]), len(src["剧集"]))
                for i, ep in enumerate(out["episodes"]):
                    source = src["剧集"][i]
                    self.assertEqual(ep["episode_number"], i+1)
                    self.assertEqual(ep["script_content"], source["剧本"])
                    self.assertEqual(len(ep["storyboards"]), len(source["分镜"]))
                    for j, sb in enumerate(ep["storyboards"]):
                        counts["shots"] += 1
                        shot = source["分镜"][j]
                        self.assertEqual(sb["storyboard_number"], j+1)
                        self.assertEqual(sb["character_indices"], [maps["角色"][k] for k in shot["角色"]])
                        self.assertEqual(sb["prop_indices"], [maps["道具"][k] for k in shot["道具"]])
                        self.assertEqual(sb["scene_index"], maps["场景"][shot["场景"]])
                        self.assertEqual(sb["image_prompt"], shot["图片提示词"])
                        self.assertEqual(sb["video_prompt"], shot["视频提示词"])
                        self.assertIn(f'–{sb["duration"]}秒', sb["video_prompt"])
                        self.assertFalse(any(sb.get(k) for k in ["video_file","image_file","audio_file","image_generations"]))
                        if shot["对白"]:
                            self.assertIn(shot["对白"], ep["script_content"])
                            self.assertIn(shot["对白"], sb["video_prompt"])
                            self.assertIn(shot["对白"].split("：")[0], [src["角色"][k]["姓名"] for k in sb["character_indices"]])
        self.assertEqual(ratios, RATIOS)
        print(counts)

    def test_standalone_skill(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with zipfile.ZipFile(ROOT / "downloads" / f"{SKILL}.zip") as f:
                self.assertIsNone(f.testzip())
                expected = [f"{SKILL}/{n}" for n in ["SKILL.md","scripts/pack.cjs","references/draft.md","references/directing.md","references/example.json"]]
                self.assertCountEqual(f.namelist(), expected)
                f.extractall(root)
            wd = root / SKILL
            tool = "scripts/pack.cjs"
            demo = "references/example.json"
            node(tool, "--check", demo, cwd=wd)
            node(tool, demo, "demo.zip", cwd=wd)
            self.assertEqual(project(wd/"demo.zip")["drama"]["title"], load(wd/demo)["剧名"])
            saved = (wd/"demo.zip").read_bytes()
            node(tool, demo, "demo.zip", cwd=wd, expect_ok=False)
            self.assertEqual((wd/"demo.zip").read_bytes(), saved)
            (wd/"next.json").write_text(json.dumps({"剧集":[{"集号":2,"剧本":"续集。"}]}),encoding="utf-8")
            node(tool, "--merge", demo, "next.json", "all.json", cwd=wd)
            node(tool, "all.json", "两集.zip", cwd=wd)
            self.assertEqual(len(project(wd/"两集.zip")["episodes"]),2)

    def test_bad_drafts(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "draft.json"
            for problem in ("episode", "ratio", "role", "location", "prop", "duplicate", "field"):
                x = load(ROOT / "drafts/two-bowls.json")
                shot = x["剧集"][0]["分镜"][0]
                if problem == "episode": x["剧集"][1]["集号"]=1
                if problem == "ratio": x["画幅"]="0:1"
                if problem == "role": shot["角色"]=["C99"]
                if problem == "location": shot["场景"]="S20"
                if problem == "prop": shot["道具"]=["P00"]
                if problem == "duplicate": x["场景"].append(dict(x["场景"][0],编号="S88"))
                if problem == "field": shot["unused"]=True
                path.write_text(json.dumps(x),encoding="utf-8")
                node(PACKER, path, path.with_suffix(".zip"), expect_ok=False)
                self.assertFalse(path.with_suffix(".zip").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
