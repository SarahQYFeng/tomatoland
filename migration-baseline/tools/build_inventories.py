#!/usr/bin/env python3
"""Build mixed-content inventories from the frozen pre-migration HTML."""

from __future__ import annotations

import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parents[1]
SITE_COPY = OUT / "site-copy"
BACKUP_COPY = Path("/Users/sarahfeng/Desktop/tomatoland-phase2-preserve-20261222/migration-baseline/site-copy")


def source_root() -> Path:
    for candidate in (SITE_COPY, BACKUP_COPY, ROOT):
        if (candidate / "index.html").exists() and (candidate / "works").exists():
            return candidate
    raise FileNotFoundError(
        "Frozen pre-migration HTML is missing. Restore it from the Phase 2 backup or commit 87fd9e1."
    )
WORKS = [
    "gaia",
    "starlight",
    "1meter",
    "knoll",
    "pyiff",
    "allcaps",
    "pingyao",
    "Ignorant",
    "vocalGroups",
    "CD",
    "interview",
    "greentopia",
    "Merry",
    "dinamo",
]


VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}


class MixedInventoryParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.items: list[dict] = []
        self.stack: list[dict] = []
        self.skip_depth = 0
        self.in_comment_block = False
        self.current_group = "document"
        self.text_buf: list[str] = []
        self.capture_text = False
        self.hidden_comment_items: list[dict] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = {k: (v if v is not None else "") for k, v in attrs}
        if tag in {"script", "style"}:
            self.skip_depth += 1
            return
        if self.skip_depth:
            return

        self._flush_text()

        if tag == "header":
            self.current_group = "header"
        elif attr.get("id") == "detail_container":
            self.current_group = "detail_container"
        elif "project-info" in attr.get("class", "").split():
            self.current_group = "project-info"
        elif "text-footer" in attr.get("class", "").split():
            self.current_group = "text-footer"
        elif attr.get("id") == "top-button":
            self.current_group = "top-button"
        elif "flipbook" in attr.get("class", "").split():
            self.current_group = "flipbook"

        if tag not in VOID_TAGS:
            self.stack.append({"tag": tag, "attrs": attr, "group": self.current_group})

        if tag == "img":
            self._add(
                {
                    "type": "image",
                    "group": self.current_group,
                    "src": attr.get("src", "") or attr.get("data-src", ""),
                    "alt": attr.get("alt", ""),
                    "class": attr.get("class", ""),
                    "style": attr.get("style", ""),
                    "link": self._enclosing_link(),
                }
            )
        elif tag == "video":
            self._add(
                {
                    "type": "video",
                    "group": self.current_group,
                    "src": attr.get("src", "") or attr.get("data-src", ""),
                    "class": attr.get("class", ""),
                    "style": attr.get("style", ""),
                    "autoplay": "autoplay" in attr,
                    "loop": "loop" in attr,
                    "muted": "muted" in attr,
                    "controls": "controls" in attr,
                    "link": self._enclosing_link(),
                }
            )
        elif tag == "iframe":
            self._add(
                {
                    "type": "iframe",
                    "group": self.current_group,
                    "src": attr.get("src", "") or attr.get("data-src", ""),
                    "title": attr.get("title", ""),
                    "allowfullscreen": "allowfullscreen" in attr,
                    "scrolling": attr.get("scrolling", ""),
                }
            )
        elif tag == "br":
            self._add({"type": "break", "group": self.current_group, "tag": "br"})
        elif tag == "a" and attr.get("id") != "top-button":
            href = attr.get("href", "")
            if href:
                self._add(
                    {
                        "type": "link-open",
                        "group": self.current_group,
                        "href": href,
                        "class": attr.get("class", ""),
                        "style": attr.get("style", ""),
                    }
                )

        if tag in {"p", "span", "a", "div"}:
            self.capture_text = True

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style"} and self.skip_depth:
            self.skip_depth -= 1
            return
        if self.skip_depth:
            return
        if tag in VOID_TAGS:
            return
        self._flush_text()
        if self.stack and self.stack[-1]["tag"] == tag:
            node = self.stack.pop()
            if tag == "a" and node["attrs"].get("id") != "top-button" and node["attrs"].get("href"):
                self._add(
                    {
                        "type": "link-close",
                        "group": node["group"],
                        "href": node["attrs"].get("href", ""),
                    }
                )
            if tag == "header":
                self.current_group = "document"
            elif node["attrs"].get("id") == "detail_container":
                self.current_group = "document"
            elif "text-footer" in node["attrs"].get("class", "").split():
                self.current_group = "document"
            elif node["attrs"].get("id") == "top-button":
                self.current_group = "document"
            elif "flipbook" in node["attrs"].get("class", "").split():
                self.current_group = "detail_container"
            elif "project-info" in node["attrs"].get("class", "").split():
                self.current_group = "detail_container"
        self.capture_text = bool(self.stack)

    def handle_data(self, data: str) -> None:
        if self.skip_depth:
            return
        if data:
            self.text_buf.append(data)

    def handle_comment(self, data: str) -> None:
        snippet = data.strip()
        if not snippet:
            return
        self.hidden_comment_items.append(
            {
                "type": "comment",
                "group": self.current_group,
                "hidden": True,
                "text": snippet,
            }
        )

    def _enclosing_link(self) -> str:
        for node in reversed(self.stack):
            if node["tag"] == "a" and node["attrs"].get("href"):
                return node["attrs"]["href"]
        return ""

    def _flush_text(self) -> None:
        if not self.text_buf:
            return
        raw = "".join(self.text_buf)
        self.text_buf = []
        text = re.sub(r"[ \t]+", " ", raw)
        stripped = text.strip()
        if not stripped:
            return
        parent = self.stack[-1] if self.stack else {"tag": "", "attrs": {}, "group": self.current_group}
        # Keep explicit line-break context from surrounding tags.
        self._add(
            {
                "type": "text",
                "group": parent.get("group", self.current_group),
                "tag": parent.get("tag", ""),
                "class": parent.get("attrs", {}).get("class", ""),
                "style": parent.get("attrs", {}).get("style", ""),
                "text": stripped,
                "link": self._enclosing_link(),
            }
        )

    def _add(self, item: dict) -> None:
        item["index"] = len(self.items) + 1
        self.items.append(item)


def parse_page(path: Path) -> dict:
    parser = MixedInventoryParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()
    parser._flush_text()
    visible = [item for item in parser.items if item["type"] not in {"link-open", "link-close"}]
    return {
        "source": str(path.relative_to(ROOT)),
        "visible_item_count": len(visible),
        "all_item_count": len(parser.items),
        "items": parser.items,
        "hidden_comments": parser.hidden_comment_items,
    }


def extract_cards(path: Path, page: str) -> list[dict]:
    html = re.sub(r"<!--.*?-->", "", path.read_text(encoding="utf-8"), flags=re.S)
    cards = []
    pattern = re.compile(
        r'<div class="([^"]+)"([^>]*)>(.*?)</div>',
        re.S,
    )
    index = 0
    for match in pattern.finditer(html):
        classes = match.group(1).split()
        if not any(c in {"work", "not_available_work", "tomato_work"} for c in classes):
            continue
        index += 1
        attrs = match.group(2)
        inner = match.group(3)
        desc_match = re.search(r'data-description="([^"]*)"', match.group(0))
        href_match = re.search(r'<a href="([^"]+)"', inner)
        media = re.findall(r'<(img|video)([^>]*)>', inner)
        media_items = []
        for tag, attr_text in media:
            src = re.search(r'src="([^"]+)"', attr_text)
            cls = re.search(r'class="([^"]+)"', attr_text)
            alt = re.search(r'alt="([^"]+)"', attr_text)
            media_items.append(
                {
                    "tag": tag,
                    "src": src.group(1) if src else "",
                    "class": cls.group(1) if cls else "",
                    "alt": alt.group(1) if alt else "",
                }
            )
        style_match = re.search(r'style="([^"]*)"', match.group(0)[: match.group(0).find(">") + 1] + attrs)
        cards.append(
            {
                "index": index,
                "page": page,
                "classes": classes,
                "clickable": bool(href_match) and "not_available_work" not in classes,
                "href": href_match.group(1) if href_match else "",
                "description": desc_match.group(1) if desc_match else "",
                "style": style_match.group(1) if style_match else "",
                "hover_cursor": "work--hover-cursor" in classes,
                "media": media_items,
            }
        )
    return cards


def write_markdown(name: str, inventory: dict) -> None:
    lines = [
        f"# {name} 混合内容清单",
        "",
        f"- 源文件：`{inventory['source']}`",
        f"- 可见项数（不含 link-open/close）：{inventory['visible_item_count']}",
        f"- 含链接边界的项数：{inventory['all_item_count']}",
        f"- 隐藏注释块：{len(inventory['hidden_comments'])}",
        "",
        "| # | 类型 | 分组 | 内容 / 资源 | 链接 | 属性 |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for item in inventory["items"]:
        content = item.get("text") or item.get("src") or item.get("href") or item.get("tag") or ""
        content = str(content).replace("|", "\\|").replace("\n", " ")
        attrs = []
        for key in ("alt", "class", "style", "title", "autoplay", "loop", "muted", "controls"):
            if key in item and item[key] not in ("", False, None):
                attrs.append(f"{key}={item[key]}")
        lines.append(
            f"| {item['index']} | {item['type']} | {item['group']} | {content} | {item.get('link') or item.get('href') or ''} | {'; '.join(attrs)} |"
        )
    if inventory["hidden_comments"]:
        lines += ["", "## 注释中的未展示内容", ""]
        for i, comment in enumerate(inventory["hidden_comments"], 1):
            snippet = comment["text"].replace("\n", " ")
            lines.append(f"{i}. `{comment['group']}`: {snippet}")
    (OUT / "inventories" / f"{name}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    (OUT / "inventories").mkdir(parents=True, exist_ok=True)
    (OUT / "cards").mkdir(parents=True, exist_ok=True)
    summary = []
    html_root = source_root()
    for name in WORKS:
        inventory = parse_page(html_root / "works" / name / "index.html")
        (OUT / "inventories" / f"{name}.json").write_text(
            json.dumps(inventory, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        write_markdown(name, inventory)
        summary.append(
            {
                "page": name,
                "visible_item_count": inventory["visible_item_count"],
                "all_item_count": inventory["all_item_count"],
                "hidden_comments": len(inventory["hidden_comments"]),
            }
        )

    home_cards = extract_cards(html_root / "index.html", "home")
    archive_cards = extract_cards(html_root / "archive.html", "archive")
    (OUT / "cards" / "home.json").write_text(json.dumps(home_cards, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUT / "cards" / "archive.json").write_text(
        json.dumps(archive_cards, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (OUT / "inventories" / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"works": summary, "home_cards": len(home_cards), "archive_cards": len(archive_cards)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
