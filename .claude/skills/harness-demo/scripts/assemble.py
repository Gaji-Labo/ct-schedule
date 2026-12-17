import html
import json
import re
from argparse import ArgumentParser
from pathlib import Path


def frame(path):
    source = path.read_text(encoding="utf-8")
    if re.search(r"<base\b", source, re.I):
        raise ValueError(f"既存の base 要素を確認してください: {path}")
    head = re.match(r"\s*(?:<!doctype[^>]*>\s*)?(?:<html\b[^>]*>\s*)?(?:<head\b[^>]*>)?", source, re.I)
    return source[:head.end()] + '<base href="about:srcdoc">' + source[head.end():]


def assemble(parent, first, second, output):
    for name in ("brief.md", "data.json"):
        approved = (parent / name).read_bytes()
        if any((folder / name).read_bytes() != approved for folder in (first, second)):
            raise ValueError(f"共通入力が一致しません: {name}")
    json.loads((parent / "data.json").read_bytes())
    apps = [frame(folder / "app.html") for folder in (first, second)]
    values = {
        "sources": json.dumps(apps, ensure_ascii=False).replace("<", r"\u003c"),
        "title": html.escape((parent / "title.txt").read_text().strip()),
        "brief": html.escape((parent / "brief.md").read_text()),
        "conditions": "".join(f"<p>{html.escape(p)}</p>" for p in
                              (parent / "conditions.txt").read_text().strip().split("\n\n")),
    }
    template = Path(__file__).resolve().parents[1] / "assets" / "comparison.html"
    page = re.sub(r"{{(\w+)}}", lambda match: values[match[1]], template.read_text())
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("x", encoding="utf-8") as dest:
        dest.write(page)


if __name__ == "__main__":
    parser = ArgumentParser()
    for arg in ("parent", "first", "second", "output"):
        parser.add_argument(arg, type=Path)
    assemble(**vars(parser.parse_args()))
