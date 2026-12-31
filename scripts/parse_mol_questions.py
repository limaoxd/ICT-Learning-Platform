#!/usr/bin/env python3
"""Parse extracted Ministry of Labor (11800) PDF text into questions.json schema.

Supports:
  - Single-file conversion (--txt + --level)
  - Full dual-level build (--level-c + --level-b) with optional merge of existing
    curated bilingual entries (--merge-curated).
"""

import argparse
import json
import re
from pathlib import Path

OPTION_MAP = {"1": "A", "2": "B", "3": "C", "4": "D"}

CJK_SPACE_RE = re.compile(
    r"(?<=[\u4e00-\u9fff，。、；：？！「」『』（）《》])\s+(?=[\u4e00-\u9fff，。、；：？！「」『』（）《》])"
)
DIAGRAM_RE = re.compile(r"(?:下圖|如圖|上圖|左圖|右圖|附圖)")


def clean_cjk_wraps(text: str) -> str:
    text = " ".join(text.split())
    return CJK_SPACE_RE.sub("", text).strip()


def normalize_for_match(text: str) -> str:
    return re.sub(r"[\s，。、；：？！「」『』（）\(\)\[\]【】\"'“”‘’]+", "", text).lower()


def parse_mol_text(raw_text: str, level: str, domain_filter: str | None = None) -> list[dict]:
    lines = []
    started = False
    for line in raw_text.splitlines():
        s = line.strip()
        if re.match(r"^Page \d+ of \d+$", s):
            continue
        if not started:
            if "工作項目" in s:
                started = True
            else:
                continue
        lines.append(line)

    cleaned = "\n".join(lines)
    # Handle PDF stream order where leading question numbers precede the section title
    cleaned = re.sub(
        r"((?:\d+\.\s*\([1-4]+\)\s*)+)(11800\s+電腦軟體應用\s+[乙丙]級\s+工作項目\s+\d+：[^\n]+)",
        r"\2\n\1",
        cleaned,
    )

    sections = re.split(r"(11800\s+電腦軟體應用\s+[乙丙]級\s+工作項目\s+(\d+)：[^\n]+)", cleaned)
    tag_pat = re.compile(r"(?:^|\s)(\d+)\.\s*\(([1-4]+)\)(?=\s)")
    items: list[dict] = []

    for i in range(1, len(sections), 3):
        domain = sections[i + 1].zfill(2)
        if domain_filter and domain != domain_filter:
            continue

        body_flat = " ".join(sections[i + 2].split())
        tags = [(int(m.group(1)), m.group(2)) for m in tag_pat.finditer(body_flat)]
        text_only = " ".join(tag_pat.sub(" ", body_flat).split())
        bodies = re.findall(r".+?①.+?②.+?③.+?④.+?(?:。|$)", text_only)

        if len(tags) != len(bodies):
            raise ValueError(f"Tag/body count mismatch in {level}-{domain}: {len(tags)} vs {len(bodies)}")

        for (q_num, ans_digits), body in zip(tags, bodies):
            b_clean = body[:-1].strip() if body.endswith("。") else body.strip()
            opt_m = re.search(r"^(.*?)①(.*?)②(.*?)③(.*?)④(.*)$", b_clean)
            if not opt_m:
                raise ValueError(f"Failed to split options in {level}-{domain} Q{q_num}: {b_clean}")

            stem_zh = clean_cjk_wraps(opt_m.group(1))
            raw_opts = [clean_cjk_wraps(opt_m.group(k)) for k in range(2, 6)]
            letters = ["A", "B", "C", "D"]
            options = [{"id": letters[idx], "zh": raw_opts[idx], "en": ""} for idx in range(4)]

            correct_ids = [OPTION_MAP[d] for d in ans_digits if d in OPTION_MAP]
            q_type = "multiple" if len(correct_ids) > 1 else "single"
            correct_str = "、".join(correct_ids)
            correct_en_str = ", ".join(correct_ids)

            opt_explanations = {}
            for opt in options:
                oid = opt["id"]
                if oid in correct_ids:
                    opt_explanations[oid] = {
                        "zh": f"【官方正解】本題標準答案包含選項 {oid}（{opt['zh']}）。",
                        "en": f"[Official Answer Key] Option {oid} is part of the official answer ({correct_en_str}).",
                    }
                else:
                    opt_explanations[oid] = {
                        "zh": f"非標準答案：勞動部公告本題正確答案為 {correct_str}。",
                        "en": f"Not the official key: the official answer for this question is {correct_en_str}.",
                    }

            has_diagram = bool(DIAGRAM_RE.search(stem_zh))
            items.append(
                {
                    "id": f"11800-{level}-{domain}-{str(q_num).zfill(3)}",
                    "level": level,
                    "domain": domain,
                    "type": q_type,
                    "bilingualReady": False,
                    "hasDiagram": has_diagram,
                    "stem": {"zh": stem_zh, "en": ""},
                    "options": options,
                    "correctOptionIds": correct_ids,
                    "summaryExplanation": {
                        "zh": f"勞動部 11800 {'丙級' if level == 'C' else '乙級'} 工作項目 {domain} 第 {q_num} 題，官方標準答案為 {correct_str}。",
                        "en": f"MOL 11800 Level {level} (Work Item {domain}, Q{q_num}). Official answer key: {correct_en_str}.",
                    },
                    "optionExplanations": opt_explanations,
                }
            )

    return items


def merge_curated(parsed: list[dict], curated_path: Path) -> tuple[list[dict], int]:
    curated = json.loads(curated_path.read_text(encoding="utf-8"))
    by_stem = {}
    for c in curated:
        if c.get("stem", {}).get("en"):
            by_stem[normalize_for_match(c["stem"]["zh"])] = c

    matched_count = 0
    for item in parsed:
        key = normalize_for_match(item["stem"]["zh"])
        match = by_stem.get(key)
        if not match:
            continue
        # Only merge if answer key aligns
        if set(item["correctOptionIds"]) == set(match["correctOptionIds"]):
            item["bilingualReady"] = True
            item["stem"]["en"] = match["stem"]["en"]
            for i_opt, m_opt in zip(item["options"], match["options"]):
                i_opt["en"] = m_opt["en"]
            item["summaryExplanation"] = match["summaryExplanation"]
            item["optionExplanations"] = match["optionExplanations"]
            matched_count += 1
    return parsed, matched_count


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--level-c", type=Path, help="Extracted text file for Level C (丙級)")
    parser.add_argument("--level-b", type=Path, help="Extracted text file for Level B (乙級)")
    parser.add_argument("--txt", type=Path, help="Single extracted text file")
    parser.add_argument("--level", choices=["C", "B"], help="Level for --txt")
    parser.add_argument("--domain", help="Optional domain filter for --txt (01..04)")
    parser.add_argument("--merge-curated", type=Path, help="Existing bilingual curated JSON to preserve")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    items: list[dict] = []
    if args.level_c:
        items.extend(parse_mol_text(args.level_c.read_text(encoding="utf-8"), "C"))
    if args.level_b:
        items.extend(parse_mol_text(args.level_b.read_text(encoding="utf-8"), "B"))
    if args.txt:
        if not args.level:
            raise SystemExit("--level is required when using --txt")
        items.extend(parse_mol_text(args.txt.read_text(encoding="utf-8"), args.level, args.domain))

    merged = 0
    if args.merge_curated and args.merge_curated.is_file():
        items, merged = merge_curated(items, args.merge_curated)

    args.out.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Exported {len(items)} questions (merged bilingual={merged}) -> {args.out}")


if __name__ == "__main__":
    main()
