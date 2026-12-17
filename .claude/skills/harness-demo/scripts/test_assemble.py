import json
import re
import tempfile
import unittest
from pathlib import Path

from assemble import assemble


class ComparisonTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory(dir="/private/tmp" if Path("/private/tmp").is_dir() else "/tmp")
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.first, self.second = self.root / "a", self.root / "b"
        self.output = self.root / "demo" / "comparison.html"
        for folder in (self.root, self.first, self.second):
            folder.mkdir(exist_ok=True)
            (folder / "brief.md").write_text("依頼 <b>{{title}}</b>")
            (folder / "data.json").write_text("[]")
        (self.root / "title.txt").write_text("題材")
        (self.root / "conditions.txt").write_text("A & B")
        (self.first / "app.html").write_text("<html><head></head><script>1</script></html>")
        (self.second / "app.html").write_text('<a href="#detail">詳細</a>')

    def build(self):
        assemble(self.root, self.first, self.second, self.output)

    def test_preserves_independent_apps_and_literal_brief(self):
        self.build()
        page = self.output.read_text()
        self.assertIn("依頼 &lt;b&gt;{{title}}&lt;/b&gt;", page)
        self.assertIn("A &amp; B", page)
        payload = re.search(r"const sources=(.*)", page)[1]
        self.assertNotIn("</script>", payload)
        sources = json.loads(payload)
        self.assertEqual(len(sources), 2)
        for source, folder in zip(sources, (self.first, self.second)):
            self.assertIn('<base href="about:srcdoc">', source)
            self.assertEqual(source.replace('<base href="about:srcdoc">', ''), (folder / "app.html").read_text())

    def test_rejects_different_inputs(self):
        for folder, name in ((self.first, "brief.md"), (self.second, "data.json")):
            with self.subTest(name=name):
                (folder / name).write_text("{}")
                with self.assertRaises(ValueError):
                    self.build()
                self.assertFalse(self.output.exists())
                (folder / name).write_bytes((self.root / name).read_bytes())

    def test_keeps_existing_demo(self):
        self.output.parent.mkdir()
        self.output.write_text("既存デモ")
        with self.assertRaises(FileExistsError):
            self.build()
        self.assertEqual(self.output.read_text(), "既存デモ")
