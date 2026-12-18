import concurrent.futures
import json
import os
import re
from pathlib import Path
import pypdf

ROOT = Path(__file__).resolve().parent.parent
CURRICULUM_DIR = ROOT / "apps" / "web" / "public" / "curriculum"
NOTES_TS = ROOT / "apps" / "web" / "src" / "lib" / "curriculumNotes.ts"
OUT_DIR = ROOT / "apps" / "web" / "src" / "data" / "curriculum"

WORD_NUMS = {
    "ONE": 1, "TWO": 2, "THREE": 3, "FOUR": 4,
    "FIVE": 5, "SIX": 6, "SEVEN": 7, "EIGHT": 8,
    "NINE": 9, "TEN": 10, "ELEVEN": 11, "TWELVE": 12,
    "THIRTEEN": 13,
}

FOLDER_TO_GRADE = {
    "primary_1": ("grade_1", "Primary 1 (Grade 1)"),
    "primary_2": ("grade_2", "Primary 2 (Grade 2)"),
    "primary_3": ("grade_3", "Primary 3 (Grade 3)"),
    "primary_4": ("grade_4", "Primary 4 (Grade 4)"),
    "primary_5": ("grade_5", "Primary 5 (Grade 5)"),
    "primary_6": ("grade_6", "Primary 6 (Grade 6)"),
    "jss_1": ("grade_7", "JSS 1 (Grade 7)"),
    "jss_2": ("grade_8", "JSS 2 (Grade 8)"),
    "jss_3": ("grade_9", "JSS 3 (Grade 9)"),
    "ss_1": ("grade_10", "SS 1 (Grade 10)"),
    "ss_2": ("grade_11", "SS 2 (Grade 11)"),
    "ss_3": ("grade_12", "SS 3 (Grade 12)"),
}


def parse_curriculum_notes_ts():
    """Map relative fileUrl -> metadata from curriculumNotes.ts."""
    text = NOTES_TS.read_text(encoding="utf-8", errors="ignore")
    entries = {}
    blocks = re.findall(r"\{\s*id:\s*'([^']+)'(.*?)\}", text, re.S)
    for note_id, body in blocks:
        def pick(field: str) -> str:
            m = re.search(rf"{field}:\s*'((?:\\'|[^'])*)'", body)
            return m.group(1).replace("\\'", "'") if m else ""
        file_url = pick("fileUrl")
        if not file_url:
            continue
        entries[file_url.lower()] = {
            "id": note_id,
            "gradeCode": pick("gradeCode"),
            "gradeName": pick("gradeName"),
            "subjectName": pick("subjectName"),
            "title": pick("title"),
            "fileUrl": file_url,
            "description": pick("description"),
        }
    return entries


def clean_line(s: str) -> str:
    # Strip any malformed UTF-16 lone surrogates from PDF font encodings before UTF-8 JSON write
    s = s.encode("utf-8", "ignore").decode("utf-8", "ignore")
    s = s.replace("\u2022", "•").replace("\uf0b7", "•").replace("", "•").replace("●", "•")
    s = re.sub(r"[ \t]+", " ", s).strip()
    # Fix small OCR/font-joined camelCase tokens without breaking normal words
    s = re.sub(r"([a-z])([A-Z])", r"\1 \2", s)
    return s


def fix_glued_heading_text(s: str) -> str:
    """Restore readable spaces in glued PDF ALL-CAPS headings."""
    if " " in s or len(s) < 12:
        return s
    # Insert space between common glued prepositions/conjunctions in uppercase headings
    for word in ("AND", "OF", "THE", "IN", "TO", "FOR", "WITH", "ON", "PART", "INTRODUCTION", "MEANING", "TYPES", "SYSTEM", "LIVING", "THINGS", "SCHOOL", "TERM", "WEEK"):
        s = re.sub(rf"([A-Z])({word})([A-Z])", r"\1 \2 \3", s)
        s = re.sub(rf"([A-Z])({word})$", r"\1 \2", s)
        s = re.sub(rf"^({word})([A-Z])", r"\1 \2", s)
    return re.sub(r"\s{2,}", " ", s).strip()
def parse_week_token(tok: str) -> int | None:
    t = tok.strip().upper()
    if t in WORD_NUMS:
        return WORD_NUMS[t]
    try:
        n = int(t)
        return n if 1 <= n <= 14 else None
    except ValueError:
        return None


def extract_page_text_clean(page, fast_only: bool = True) -> list[str]:
    if fast_only:
        raw = page.extract_text() or ""
    else:
        try:
            raw = page.extract_text(extraction_mode="layout") or ""
        except Exception:
            raw = page.extract_text() or ""
        if not raw.strip():
            raw = page.extract_text() or ""
    lines = []
    for ln in raw.splitlines():
        c = clean_line(ln)
        if not c:
            continue
        # Skip standalone page numbers
        if re.fullmatch(r"\d{1,3}", c):
            continue
        lines.append(c)
    return lines


def summarize_lesson_block(lines: list[str], raw_topic: str, subject_name: str, term: int, week: int) -> dict:
    objectives: list[str] = []
    vocab: list[str] = []
    examples: list[str] = []
    eval_questions: list[str] = []
    content_paras: list[str] = []

    mode = "content"
    for ln in lines:
        upper = ln.upper()
        if re.match(r"^(OBJECTIVES|PERFORMANCE OBJECTIVES|BEHAVIOURAL OBJECTIVES|LEARNING OBJECTIVES)\b", upper):
            mode = "objectives"
            rest = re.sub(r"^[^:]*[:\-]?\s*(By the end of the lesson[^:]*:)?\s*", "", ln, flags=re.I).strip()
            if len(rest) > 12:
                objectives.append(rest.lstrip("•-1234567890. "))
            continue
        if re.match(r"^(EVALUATION|ASSESSMENT|ASSIGNMENT|CLASSWORK|REVIEW QUESTIONS)\b", upper):
            mode = "eval"
            rest = re.sub(r"^(EVALUATION|ASSESSMENT|ASSIGNMENT|CLASSWORK|REVIEW QUESTIONS)\s*[:\-]?\s*", "", ln, flags=re.I).strip()
            if len(rest) > 8:
                eval_questions.append(rest.lstrip("•- "))
            continue
        if re.match(r"^(CONTENT|PRESENTATION|LESSON CONTENT|INTRODUCTION)\b", upper):
            mode = "content"
            continue

        if mode == "objectives":
            cleaned = ln.lstrip("•- ").strip()
            if len(cleaned) > 8 and not upper.startswith("CONTENT"):
                if len(objectives) < 5:
                    objectives.append(cleaned)
            continue

        if mode == "eval":
            cleaned = ln.lstrip("•- ").strip()
            if len(cleaned) > 8 and len(eval_questions) < 5:
                eval_questions.append(cleaned)
            continue

        if re.search(r"\b(example|for example|e\.g\.|worked|step \d|for instance)\b", ln, re.I) and len(examples) < 5:
            examples.append(ln.lstrip("•- "))
        elif len(ln) > 18:
            content_paras.append(ln)

    # Extract concise key terms / vocabulary candidates
    joined = " ".join(content_paras[:20])
    for m in re.findall(r"\b([A-Z][a-z]{3,16}(?:\s+[A-Z][a-z]{3,14})?)\s*[:\-]\s*", joined):
        if m not in vocab and len(vocab) < 6:
            vocab.append(m)

    # Clean up topic
    topic = re.sub(r"^(TOPIC|TITLE)\s*[:\-]?\s*", "", raw_topic, flags=re.I).strip(" .:-")
    topic = fix_glued_heading_text(topic)
    if not topic or len(topic) < 3 or re.fullmatch(r"(SCHEME OF WORK|LESSON NOTES?|FIRST TERM|SECOND TERM|THIRD TERM)", topic, re.I):
        topic = f"{subject_name} · Term {term} Week {week}"
    if len(topic) > 110:
        topic = topic[:107].rstrip() + "..."

    if not objectives:
        objectives = [
            f"Explain the core meaning and key principles of {topic}.",
            f"Work through clear {subject_name} examples on {topic} accurately.",
            f"Apply {topic} independently in class exercises and quiz checks.",
        ]

    # Build crisp, readable lesson summary + board bullets from actual PDF lines
    clean_bullets = []
    seen = set()
    for p in content_paras:
        p_clean = p.lstrip("•- ").strip()
        if len(p_clean) < 16 or p_clean.lower() in seen:
            continue
        seen.add(p_clean.lower())
        clean_bullets.append(p_clean)
        if len(clean_bullets) >= 8:
            break

    full_excerpt = "\n".join(lines[:45])[:2600]
    summary = " ".join(clean_bullets[:3])[:460] if clean_bullets else f"Study {topic} in Term {term}, Week {week} of {subject_name}."

    return {
        "topic": topic,
        "objectives": objectives[:5],
        "keyPoints": clean_bullets[:6],
        "examples": examples[:4],
        "vocabulary": vocab[:6],
        "evaluationQuestions": eval_questions[:4],
        "summary": summary,
        "noteExcerpt": full_excerpt,
    }


def extract_pdf(pdf_path: Path, meta: dict) -> dict:
    reader = pypdf.PdfReader(str(pdf_path))
    total_pages = len(reader.pages)
    subject_name = meta["subjectName"]

    current_term = 1
    in_scheme_of_work = False
    scheme_titles: dict[tuple[int, int], str] = {}

    # Detect exact week starts across pages
    lessons_map: dict[tuple[int, int], dict] = {}
    active_key: tuple[int, int] | None = None

    term_re = re.compile(r"\b(FIRST|SECOND|THIRD|1ST|2ND|3RD)\s*TERM\b", re.I)
    week_re = re.compile(
        r"^WEEK\s*(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|THIRTEEN|\d{1,2})\b\s*[:.\-–—]?\s*(.*)$",
        re.I,
    )
    scheme_row_re = re.compile(r"^(\d{1,2})[.\s]+([A-Za-z][A-Za-z0-9\s,()'\-&/]{3,80})$")

    for page_idx, page in enumerate(reader.pages):
        page_num = page_idx + 1
        # Use layout mode only on first 2 scheme-of-work pages; use fast text extraction on body pages
        lines = extract_page_text_clean(page, fast_only=(page_idx >= 2))
        for ln in lines:
            upper = ln.upper()
            if "SCHEME OF WORK" in upper:
                in_scheme_of_work = True
            if "LESSON NOTE" in upper and "SCHEME" not in upper:
                in_scheme_of_work = False

            tm = term_re.search(ln)
            if tm and len(ln) < 72:
                tok = tm.group(1).upper()
                if tok in ("FIRST", "1ST"):
                    current_term = 1
                elif tok in ("SECOND", "2ND"):
                    current_term = 2
                elif tok in ("THIRD", "3RD"):
                    current_term = 3

            wm = week_re.match(ln)
            if wm:
                w_num = parse_week_token(wm.group(1))
                if w_num and 1 <= w_num <= 12:
                    in_scheme_of_work = False
                    raw_t = wm.group(2).strip()
                    key = (current_term, w_num)
                    if key not in lessons_map:
                        lessons_map[key] = {
                            "term": current_term,
                            "week": w_num,
                            "startPage": page_num,
                            "endPage": page_num,
                            "rawTopic": raw_t or scheme_titles.get(key, ""),
                            "lines": [],
                        }
                    active_key = key
                    continue

            if in_scheme_of_work:
                sm = scheme_row_re.match(ln)
                if sm:
                    sw = int(sm.group(1))
                    if 1 <= sw <= 12:
                        stitle = re.split(r"\s{2,}|\s+(?:Understanding|Introduction|Meaning|Review of)\b", sm.group(2))[0].strip()
                        if len(stitle) >= 3 and (current_term, sw) not in scheme_titles:
                            scheme_titles[(current_term, sw)] = stitle[:90]

            if active_key is not None and active_key in lessons_map:
                lessons_map[active_key]["endPage"] = page_num
                if len(lessons_map[active_key]["lines"]) < 90:
                    lessons_map[active_key]["lines"].append(ln)

    # Ensure structured Terms 1..3 × Weeks 1..12 entries cleanly anchored to PDF pages
    terms_output = []
    for term_num in (1, 2, 3):
        term_weeks = []
        # Compute sensible page range fallback per term
        term_start_page = max(1, ((term_num - 1) * total_pages) // 3 + 1)
        term_end_page = max(term_start_page, (term_num * total_pages) // 3)
        term_span = max(1, term_end_page - term_start_page + 1)

        for week_num in range(1, 13):
            key = (term_num, week_num)
            if key in lessons_map:
                entry = lessons_map[key]
                raw_topic = entry["rawTopic"] or scheme_titles.get(key, "")
                if not raw_topic and entry["lines"]:
                    # Take first short uppercase/heading line
                    for cand in entry["lines"][:4]:
                        if 4 <= len(cand) <= 85 and not cand.upper().startswith("OBJECTIVE"):
                            raw_topic = cand
                            break
                parsed = summarize_lesson_block(entry["lines"], raw_topic, subject_name, term_num, week_num)
                start_p = entry["startPage"]
                end_p = entry["endPage"]
            else:
                # Slice proportionally from pages in that term so reading & board content still reflect real PDF pages
                slice_start = min(total_pages, term_start_page + ((week_num - 1) * term_span) // 12)
                slice_end = min(total_pages, max(slice_start, term_start_page + (week_num * term_span) // 12))
                slice_lines: list[str] = []
                for p_idx in range(slice_start - 1, min(total_pages, slice_start + 1)):
                    slice_lines.extend(extract_page_text_clean(reader.pages[p_idx], fast_only=True)[:35])
                raw_topic = scheme_titles.get(key, "")
                if not raw_topic:
                    if week_num == 11:
                        raw_topic = f"Term {term_num} Revision & Consolidation"
                    elif week_num == 12:
                        raw_topic = f"Term {term_num} Comprehensive Assessment"
                    else:
                        # Pick best heading from slice_lines
                        for cand in slice_lines[:10]:
                            if (
                                6 <= len(cand) <= 75
                                and not cand.lower().startswith(("by the end", "content", "objective", "evaluation", "•"))
                                and not re.search(r"(SCHEME OF WORK|LESSON NOTES)", cand, re.I)
                            ):
                                raw_topic = cand
                                break
                parsed = summarize_lesson_block(slice_lines, raw_topic, subject_name, term_num, week_num)
                start_p = slice_start
                end_p = slice_end

            term_weeks.append({
                "term": term_num,
                "week": week_num,
                "absoluteWeek": (term_num - 1) * 12 + week_num,
                "startPage": start_p,
                "endPage": end_p,
                **parsed,
            })

        terms_output.append({
            "termNumber": term_num,
            "termName": f"{'First' if term_num == 1 else 'Second' if term_num == 2 else 'Third'} Term",
            "weeks": term_weeks,
        })

    return {
        "noteId": meta["id"],
        "gradeCode": meta["gradeCode"],
        "gradeName": meta["gradeName"],
        "subjectName": subject_name,
        "title": meta["title"],
        "fileUrl": meta["fileUrl"],
        "description": meta["description"],
        "totalPages": total_pages,
        "terms": terms_output,
    }


def process_one_pdf(args: tuple[str, dict]) -> dict:
    pdf_str, meta = args
    return extract_pdf(Path(pdf_str), meta)


def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--grades", default="", help="Comma-separated grades e.g. grade_1,grade_2")
    parser.add_argument("--manifest-only", action="store_true")
    cli = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    notes_map = parse_curriculum_notes_ts()
    pdf_files = sorted(CURRICULUM_DIR.rglob("*.pdf"))
    target_grades = {g.strip().lower() for g in cli.grades.split(",") if g.strip()} if cli.grades else None

    if cli.manifest_only:
        manifest = {"totalSubjects": 0, "grades": {}}
        for i in range(1, 13):
            gc = f"grade_{i}"
            gf = OUT_DIR / f"{gc}.json"
            if gf.exists():
                data = json.loads(gf.read_text(encoding="utf-8"))
                items = data.get("subjects", [])
                manifest["totalSubjects"] += len(items)
                manifest["grades"][gc] = {
                    "subjectCount": len(items),
                    "subjects": [
                        {"noteId": it["noteId"], "subjectName": it["subjectName"], "totalPages": it["totalPages"]}
                        for it in items
                    ],
                }
        (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print("DONE manifest:", manifest["totalSubjects"], "subjects", flush=True)
        return

    by_grade: dict[str, list[dict]] = {}
    jobs: list[tuple[str, dict]] = []
    for pdf_path in pdf_files:
        folder = pdf_path.parent.name.lower()
        grade_code, grade_name = FOLDER_TO_GRADE.get(folder, ("grade_1", "Primary 1 (Grade 1)"))
        if target_grades and grade_code not in target_grades:
            continue
        rel_url = f"/curriculum/{folder}/{pdf_path.name}"
        meta = notes_map.get(rel_url.lower())
        if not meta:
            subj = re.sub(r"\s*(LESSON NOTES?|NOTES?)\.pdf$", "", pdf_path.name, flags=re.I)
            subj = re.sub(r"^(PRIMARY|PRY|JSS|SS)\s*\d+\s*", "", subj, flags=re.I).strip().title()
            meta = {
                "id": f"{folder}_{re.sub(r'[^a-z0-9]+', '_', subj.lower()).strip('_')}",
                "gradeCode": grade_code,
                "gradeName": grade_name,
                "subjectName": subj or "General Studies",
                "title": f"{grade_name} {subj} Lesson Notes",
                "fileUrl": rel_url,
                "description": f"Official structured Term 1–3 curriculum notes for {subj}.",
            }
        jobs.append((str(pdf_path), meta))

    print(f"Extracting {len(jobs)} PDFs for grades={sorted(target_grades) if target_grades else 'ALL'}...", flush=True)
    processed = 0
    for job in jobs:
        try:
            extracted = process_one_pdf(job)
            by_grade.setdefault(extracted["gradeCode"], []).append(extracted)
        except Exception as exc:
            print(f"WARN {job[0]}: {exc}", flush=True)
        processed += 1
        if processed % 5 == 0 or processed == len(jobs):
            print(f"Processed {processed}/{len(jobs)} PDFs...", flush=True)

    for grade_code, items in sorted(by_grade.items(), key=lambda kv: int(kv[0].split("_")[1])):
        items.sort(key=lambda x: x["subjectName"])
        out_file = OUT_DIR / f"{grade_code}.json"
        json_str = json.dumps({"gradeCode": grade_code, "subjects": items}, ensure_ascii=False, indent=2)
        json_str = json_str.encode("utf-8", "ignore").decode("utf-8", "ignore")
        out_file.write_text(json_str, encoding="utf-8")
        print(f"Wrote {out_file.name} ({len(items)} subjects)", flush=True)

    if not target_grades:
        manifest = {"totalSubjects": processed, "grades": {}}
        for grade_code, items in sorted(by_grade.items(), key=lambda kv: int(kv[0].split("_")[1])):
            manifest["grades"][grade_code] = {
                "subjectCount": len(items),
                "subjects": [{"noteId": it["noteId"], "subjectName": it["subjectName"], "totalPages": it["totalPages"]} for it in items],
            }
        (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print("DONE! Extracted", processed, "PDFs into", OUT_DIR, flush=True)


if __name__ == "__main__":
    main()
