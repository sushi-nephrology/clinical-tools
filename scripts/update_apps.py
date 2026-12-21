import datetime
import json
import re
from html.parser import HTMLParser
from pathlib import Path

INDEX_PATH = Path("index.html")
APPS_DIR = Path("apps")
START_MARKER = "// APPS_START"
END_MARKER = "// APPS_END"


class AppMetaParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_title = False
        self.title_parts = []
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        tag_l = tag.lower()
        if tag_l == "title":
            self.in_title = True
        elif tag_l == "meta":
            attr_dict = {k.lower(): (v or "") for k, v in attrs}
            name = attr_dict.get("name", "").strip().lower()
            if name.startswith("app-"):
                self.meta[name] = attr_dict.get("content", "").strip()

    def handle_endtag(self, tag):
        if tag.lower() == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)

    @property
    def title(self):
        return " ".join("".join(self.title_parts).split())


def parse_html_meta(path: Path) -> dict:
    text = path.read_text(encoding="utf-8", errors="ignore")
    parser = AppMetaParser()
    parser.feed(text)

    title = parser.meta.get("app-title") or parser.title or path.stem

    raw_cats = parser.meta.get("app-categories", "")
    categories = [c.strip() for c in re.split(r"[,、]", raw_cats) if c.strip()] if raw_cats else []
    if not categories:
        categories = ["未分類"]

    description = parser.meta.get("app-description", "")
    keywords = parser.meta.get("app-keywords", "") or f"{title} {path.stem}"
    jst = datetime.timezone(datetime.timedelta(hours=9))
    today = datetime.datetime.now(jst).strftime("%Y-%m-%d")
    updated = parser.meta.get("app-updated") or today

    return {
        "title": title,
        "categories": categories,
        "description": description,
        "url": f"./apps/{path.name}",
        "keywords": keywords,
        "updated": updated,
    }


def norm_url(url: str) -> str:
    return url.removeprefix("./").lstrip("/")


def main():
    index_text = INDEX_PATH.read_text(encoding="utf-8")

    pattern = re.compile(
        r"(" + re.escape(START_MARKER) + r"\s*const\s+APPS\s*=\s*)(\[.*?\])(\s*;\s*" + re.escape(END_MARKER) + r")",
        re.DOTALL,
    )
    match = pattern.search(index_text)
    if not match:
        raise SystemExit(
            f"エラー: index.html に {START_MARKER} と {END_MARKER} で囲まれた const APPS = [...]; が見つかりません。"
        )

    raw_json = re.sub(r",\s*([}\]])", r"\1", match.group(2))
    existing_apps = json.loads(raw_json)
    existing_by_url = {norm_url(app.get("url", "")): app for app in existing_apps}

    html_files = sorted(APPS_DIR.glob("*.html"), key=lambda p: p.name.lower()) if APPS_DIR.exists() else []
    valid_urls = {f"apps/{p.name}" for p in html_files}

    updated_apps = [app for app in existing_apps if norm_url(app.get("url", "")) in valid_urls]
    changed = len(updated_apps) != len(existing_apps)

    for path in html_files:
        key = f"apps/{path.name}"
        if key not in existing_by_url:
            updated_apps.append(parse_html_meta(path))
            changed = True

    if not changed:
        print("APPS 配列に変更はありません。")
        return

    formatted = json.dumps(updated_apps, ensure_ascii=False, indent=2)
    lines = formatted.splitlines()
    formatted_js = "\n".join([lines[0]] + ["    " + line for line in lines[1:]])

    new_block = f"{match.group(1)}{formatted_js}{match.group(3)}"
    INDEX_PATH.write_text(
        index_text[:match.start()] + new_block + index_text[match.end():],
        encoding="utf-8",
    )
    print(f"index.html を更新しました（アプリ数: {len(updated_apps)}）。")


if __name__ == "__main__":
    main()
