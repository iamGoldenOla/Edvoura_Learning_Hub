from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import hashlib
import re

app = FastAPI(title="Edvoura Tutor Edina Teaching Service", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GroupTutorTurnRequest(BaseModel):
    pod_id: str = Field(..., min_length=1)
    pod_name: str = "Edvoura Pod"
    grade_label: str = "Grade 6"
    topic: str = "Problem Solving"
    question_seed: int = 0


class QuizGradeRequest(BaseModel):
    question_id: str
    selected_index: int
    correct_index: int


class EdinaTeachRequest(BaseModel):
    question: str = Field(..., min_length=1)
    subject: str = "General Studies"
    grade_label: str = "Grade 5"
    learner_track: str = "k12_ward"
    mode: str = "explain"  # explain | phonics | lesson_note


CURRICULUM_TURNS = [
    {
        "explanation": "When solving two-step fraction and percentage problems, convert percentages into simple fractions first (25% = 1/4, 50% = 1/2) so mental arithmetic stays fast.",
        "question": "A school book costs ₦1,200. With a 25% Scholar discount, how much do you save?",
        "choices": ["₦200", "₦300", "₦400"],
        "correctIndex": 1,
    },
    {
        "explanation": "Every clear paragraph opens with one main idea sentence, followed by a real example and a quick conclusion that connects back to the prompt.",
        "question": "Which sentence works best as an opening topic sentence for an essay about teamwork?",
        "choices": [
            "Yesterday was sunny and bright.",
            "Working together in small study pods helps every learner solve harder challenges.",
            "Then we closed our notebooks at three o'clock.",
        ],
        "correctIndex": 1,
    },
    {
        "explanation": "In electricity and circuits, a complete closed loop is required for current to flow from the battery through the lamp and back again.",
        "question": "What happens if one switch in a single-loop series circuit is left open?",
        "choices": [
            "The bulb shines twice as brightly.",
            "Electrical current stops flowing and the bulb turns off.",
            "Only half the wire carries electricity.",
        ],
        "correctIndex": 1,
    },
]

PHONICS_SOUNDS = {
    "a": "ah", "b": "buh", "c": "kuh", "d": "duh", "e": "eh", "f": "fff",
    "g": "guh", "h": "huh", "i": "ih", "j": "juh", "k": "kuh", "l": "lll",
    "m": "mmm", "n": "nnn", "o": "aw", "p": "puh", "q": "kwuh", "r": "rrr",
    "s": "sss", "t": "tuh", "u": "uh", "v": "vvv", "w": "wuh", "x": "ks",
    "y": "yuh", "z": "zzz",
}


def analyze_word_phonics(word: str):
    clean = re.sub(r"[^a-zA-Z]", "", word).lower() or "cat"
    letters = list(clean)
    sounds = [f"{ch.upper()} ({PHONICS_SOUNDS.get(ch, ch)})" for ch in letters]
    syllables = re.findall(r"[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]|$))?", clean)
    if not syllables:
        syllables = [clean]
    return {
        "word": clean.upper(),
        "letters": letters,
        "letterSounds": sounds,
        "syllables": [s.upper() for s in syllables],
        "spokenGuide": f"Let us read {clean}. Sound each letter: {', '.join(sounds)}. Put it together smoothly: {' . '.join(syllables)}. The whole word is {clean}.",
    }


@app.get("/health")
def health():
    return {"ok": True, "service": "edvoura-tutor-edina"}


@app.post("/group-tutor/turn")
def generate_group_turn(req: GroupTutorTurnRequest):
    digest = int(hashlib.sha256(f"{req.pod_id}:{req.topic}".encode("utf-8")).hexdigest(), 16)
    item = CURRICULUM_TURNS[(digest + req.question_seed) % len(CURRICULUM_TURNS)]
    return {
        "pod_id": req.pod_id,
        "pod_name": req.pod_name,
        "grade_label": req.grade_label,
        "explanation": item["explanation"],
        "question": item["question"],
        "choices": item["choices"],
        "correctIndex": item["correctIndex"],
        "spReward": 15,
    }


@app.post("/group-tutor/quiz-grade")
def grade_group_quiz(req: QuizGradeRequest):
    correct = req.selected_index == req.correct_index
    return {
        "question_id": req.question_id,
        "correct": correct,
        "spAwarded": 15 if correct else 0,
    }


@app.post("/edina/phonics")
def phonics_breakdown(word: str = "market"):
    return analyze_word_phonics(word)


@app.post("/edina/teach")
def edina_teach(req: EdinaTeachRequest):
    if req.mode == "phonics":
        tokens = [w for w in req.question.strip().split() if w.isalpha()]
        target = tokens[-1] if tokens else "market"
        info = analyze_word_phonics(target)
        return {
            "answer": (
                f"Let us break down **{info['word']}** slowly together:\n\n"
                f"1. **Sound by Letter:** {' + '.join(info['letterSounds'])}\n"
                f"2. **Blend Parts:** {' · '.join(info['syllables'])}\n"
                f"3. **Word Formation Practice:** Try changing the first sound — just like changing `a-t` (`at`) into `m-at` (`mat`) or `c-at` (`cat`)."
            ),
            "spokenSummary": info["spokenGuide"],
            "phonics": info,
        }

    grade_lower = req.grade_label.lower()
    is_early = any(k in grade_lower for k in ("grade 1", "grade 2", "grade 3", "primary 1", "primary 2", "primary 3"))
    pedagogy = (
        "Concrete-Pictorial-Abstract (Singapore Math & Montessori concrete anchors, warm encouraging child-psychology scaffolding)"
        if is_early
        else "21st-Century Socratic Inquiry, Bloom's Synthesis, Cognitive Retrieval Practice, and Global Exam Calibration"
    )
    return {
        "answer": (
            f"**Tutor Edina · {req.grade_label} ({req.subject})**\n"
            f"_Pedagogy Mode: {pedagogy}_\n\n"
            f"1. **Core Concept First:** Start from the exact meaning of **{req.question.strip()}** in plain everyday language.\n"
            f"2. **Global Real-World Picture:** Connect it to concrete objects, daily life, and systems across continents so you see why it works.\n"
            f"3. **Guided Board Method & Check:** Write one clean line per step, test a mini check question, and summarize in your own words."
        ),
        "spokenSummary": (
            f"Welcome to class for {req.grade_label} {req.subject}. "
            f"Today we are mastering {req.question}. "
            f"Let us build the core idea clearly, trace step-by-step examples on the board, and check your understanding together."
        ),
        "pedagogy": pedagogy,
    }


import html as html_lib
import json as json_lib
import urllib.parse
import urllib.request


class IllustrateRequest(BaseModel):
    topic: str = "Core Concept"
    concept: str = "Core Concept"
    slide_title: str = ""
    core_point: str = ""
    examples: list[str] = []


class YoutubeSearchRequest(BaseModel):
    topic: str = "Nouns"
    subject: str = "General Studies"


@app.post("/edina/illustrate")
def edina_illustrate(req: IllustrateRequest):
    title = html_lib.escape((req.slide_title or req.topic)[:48])
    core = html_lib.escape((req.core_point or req.concept)[:96])
    ex1 = html_lib.escape((req.examples[0] if len(req.examples) > 0 else f"Example of {req.concept}")[:56])
    ex2 = html_lib.escape((req.examples[1] if len(req.examples) > 1 else f"Key takeaway for {req.topic}")[:56])

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <rect width="760" height="400" rx="24" fill="#F8FAFC"/>
  <rect x="28" y="24" width="704" height="352" rx="18" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>
  <text x="56" y="64" font-family="Arial, sans-serif" font-size="22" font-weight="900" fill="#1D4ED8">{title}</text>
  <rect x="56" y="96" width="648" height="84" rx="14" fill="#FEF08A" stroke="#0F172A" stroke-width="2"/>
  <text x="76" y="142" font-family="Arial, sans-serif" font-size="15" font-weight="800" fill="#0F172A">{core}</text>
  <rect x="56" y="204" width="312" height="140" rx="14" fill="#DBEAFE" stroke="#0F172A" stroke-width="2"/>
  <text x="76" y="240" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#1E40AF">WORKED EXAMPLE</text>
  <text x="76" y="276" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">{ex1}</text>
  <rect x="392" y="204" width="312" height="140" rx="14" fill="#DCFCE7" stroke="#0F172A" stroke-width="2"/>
  <text x="412" y="240" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#166534">CLASS TAKEAWAY</text>
  <text x="412" y="276" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">{ex2}</text>
</svg>'''
    return {"svg": svg, "source": "python-svg"}


@app.post("/edina/youtube-search")
def edina_youtube_search(req: YoutubeSearchRequest):
    q = urllib.parse.quote_plus(f"{req.topic} {req.subject} educational lesson")
    url = f"https://www.youtube.com/results?search_query={q}"
    videos = []
    try:
        request_obj = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0"},
        )
        with urllib.request.urlopen(request_obj, timeout=3.5) as resp:
            raw_html = resp.read().decode("utf-8", errors="ignore")
        marker = "var ytInitialData = "
        idx = raw_html.find(marker)
        if idx >= 0:
            end_idx = raw_html.find(";</script>", idx)
            payload = json_lib.loads(raw_html[idx + len(marker) : end_idx])
            sections = (
                payload.get("contents", {})
                .get("twoColumnSearchResultsRenderer", {})
                .get("primaryContents", {})
                .get("sectionListRenderer", {})
                .get("contents", [])
            )
            for sec in sections:
                for item in sec.get("itemSectionRenderer", {}).get("contents", []):
                    vr = item.get("videoRenderer")
                    if not vr or not vr.get("videoId"):
                        continue
                    runs = vr.get("title", {}).get("runs", [])
                    v_title = "".join(r.get("text", "") for r in runs).strip()
                    if not v_title:
                        continue
                    channel_runs = vr.get("ownerText", {}).get("runs", [])
                    channel = channel_runs[0].get("text", "YouTube Lesson") if channel_runs else "YouTube Lesson"
                    duration = vr.get("lengthText", {}).get("simpleText", "Lesson")
                    videos.append({
                        "videoId": vr["videoId"],
                        "title": v_title,
                        "channel": channel,
                        "durationLabel": duration,
                    })
                    if len(videos) >= 4:
                        return {"videos": videos}
    except Exception:
        pass
    return {"videos": videos}


class VideoQuizRequest(BaseModel):
    video_id: str = ""
    video_title: str = "Concept Lesson"
    topic: str = "Core Concept"
    subject: str = "General Studies"


class ResearchRequest(BaseModel):
    term: str
    subject: str = "General Studies"


class MathSolveRequest(BaseModel):
    topic: str = "Subtraction"
    expression: str = ""


class SpellingBreakdownRequest(BaseModel):
    word: str = "education"


@app.post("/edina/math-solve")
def edina_math_solve(req: MathSolveRequest):
    raw = f"{req.expression} {req.topic}".strip()
    sub_match = re.search(r"(\d+)\s*[-−]\s*(\d+)", raw)
    add_match = re.search(r"(\d+)\s*\+\s*(\d+)", raw)
    mul_match = re.search(r"(\d+)\s*[×x*]\s*(\d+)", raw, re.I)
    div_match = re.search(r"(\d+)\s*[÷/]\s*(\d+)", raw)

    if sub_match or re.search(r"\b(subtract|subtraction|minus|take away|borrowing|regrouping)\b", raw, re.I):
        a = int(sub_match.group(1)) if sub_match else 54
        b = int(sub_match.group(2)) if sub_match else 27
        big, small = max(a, b), min(a, b)
        diff = big - small
        big_o, big_t = big % 10, big // 10
        small_o, small_t = small % 10, small // 10
        borrow = big_o < small_o
        steps = [
            f"Align Tens & Ones vertically: {big} on top, - {small} below.",
            (f"Ones: {big_o} < {small_o}, borrow 1 Ten (10 Ones) -> Tens: {big_t - 1}, Ones: {10 + big_o}."
             if borrow else f"Ones: {big_o} - {small_o} = {big_o - small_o}."),
            f"Ones answer digit: {(10 + big_o - small_o) if borrow else (big_o - small_o)}.",
            f"Tens: {(big_t - 1) if borrow else big_t} - {small_t} = {diff // 10}. Final Answer = {diff}.",
        ]
        return {
            "operation": "subtraction",
            "expression": f"{big} - {small} = {diff}",
            "answer": str(diff),
            "steps": steps,
            "verification": f"{diff} + {small} = {big}",
        }

    if add_match or re.search(r"\b(addition|add|plus|sum|carrying)\b", raw, re.I):
        a = int(add_match.group(1)) if add_match else 48
        b = int(add_match.group(2)) if add_match else 37
        total = a + b
        ones_sum = (a % 10) + (b % 10)
        carry = 1 if ones_sum >= 10 else 0
        return {
            "operation": "addition",
            "expression": f"{a} + {b} = {total}",
            "answer": str(total),
            "steps": [
                f"Align Tens & Ones vertically: {a} + {b}.",
                f"Ones: {a % 10} + {b % 10} = {ones_sum} (write {ones_sum % 10}, carry {carry}).",
                f"Tens: {a // 10} + {b // 10} + {carry} = {total // 10}. Final Answer = {total}.",
            ],
            "verification": f"{total} - {b} = {a}",
        }

    if mul_match or re.search(r"\b(multiply|multiplication|times|product)\b", raw, re.I):
        a = max(1, int(mul_match.group(1))) if mul_match else 24
        b = max(1, int(mul_match.group(2))) if mul_match else 6
        prod = a * b
        return {
            "operation": "multiplication",
            "expression": f"{a} x {b} = {prod}",
            "answer": str(prod),
            "steps": [
                f"Split {a} into Tens ({(a // 10) * 10}) + Ones ({a % 10}).",
                f"{a % 10} x {b} = {(a % 10) * b}; {(a // 10) * 10} x {b} = {((a // 10) * 10) * b}.",
                f"Add partial products: {((a // 10) * 10) * b} + {(a % 10) * b} = {prod}.",
            ],
            "verification": f"{prod} / {b} = {a}",
        }

    if div_match or re.search(r"\b(divide|division|quotient|remainder)\b", raw, re.I):
        a = max(1, int(div_match.group(1))) if div_match else 84
        b = max(1, int(div_match.group(2))) if div_match else 4
        q, rem = divmod(a, b)
        return {
            "operation": "division",
            "expression": f"{a} / {b} = {q}" + (f" R {rem}" if rem else ""),
            "answer": f"{q}" + (f" remainder {rem}" if rem else ""),
            "steps": [
                f"Count equal groups of {b} inside {a}.",
                f"{b} x {q} = {b * q}.",
                f"Remainder = {a} - {b * q} = {rem}.",
            ],
            "verification": f"({q} x {b}) + {rem} = {a}",
        }

    return {
        "operation": "general",
        "expression": req.topic,
        "answer": "Worked formula and steps ready",
        "steps": ["Identify the rule", "Substitute known values step by step", "Verify your answer"],
        "verification": "Double-check units and inverse operation",
    }


@app.post("/edina/spelling-breakdown")
def edina_spelling_breakdown(req: SpellingBreakdownRequest):
    clean = re.sub(r"[^a-zA-Z]", "", req.word or "education").lower() or "education"
    syllables = re.findall(r"[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?", clean) or [clean]
    vowels = len(re.findall(r"[aeiou]", clean))
    return {
        "word": clean,
        "letters": list(clean.upper()),
        "syllables": syllables,
        "syllableCount": len(syllables),
        "vowelCount": vowels,
    }


@app.post("/edina/research")
def edina_research(req: ResearchRequest):
    clean = re.sub(r"[^a-zA-Z0-9\s-]", " ", req.term).strip()
    wiki_extract = ""
    dict_def = ""
    try:
        slug = urllib.parse.quote(clean.replace(" ", "_"))
        r = urllib.request.Request(
            f"https://en.wikipedia.org/api/rest_v1/page/summary/{slug}",
            headers={"Accept": "application/json", "User-Agent": "EdvouraTutor/2.0"},
        )
        with urllib.request.urlopen(r, timeout=2.5) as resp:
            data = json_lib.loads(resp.read().decode("utf-8", errors="ignore"))
            if data.get("type") != "disambiguation":
                wiki_extract = (data.get("extract") or "").strip()
    except Exception:
        pass
    try:
        r2 = urllib.request.Request(
            f"https://api.dictionaryapi.dev/api/v2/entries/en/{urllib.parse.quote(clean.lower())}",
            headers={"Accept": "application/json"},
        )
        with urllib.request.urlopen(r2, timeout=2.0) as resp2:
            d2 = json_lib.loads(resp2.read().decode("utf-8", errors="ignore"))
            if isinstance(d2, list) and d2 and d2[0].get("meanings"):
                dict_def = d2[0]["meanings"][0]["definitions"][0].get("definition", "")
    except Exception:
        pass
    return {
        "term": clean,
        "wikiExtract": wiki_extract,
        "dictionaryDefinition": dict_def,
    }


@app.post("/edina/video-quiz")
def edina_video_quiz(req: VideoQuizRequest):
    transcript_text = ""
    if req.video_id and re.match(r"^[a-zA-Z0-9_-]{6,20}$", req.video_id):
        try:
            payload_bytes = json_lib.dumps({
                "videoId": req.video_id,
                "context": {"client": {"clientName": "ANDROID", "clientVersion": "20.10.38"}},
            }).encode("utf-8")
            player_req = urllib.request.Request(
                "https://www.youtube.com/youtubei/v1/player",
                data=payload_bytes,
                headers={
                    "Content-Type": "application/json",
                    "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip",
                },
            )
            with urllib.request.urlopen(player_req, timeout=3.5) as resp:
                player_data = json_lib.loads(resp.read().decode("utf-8", errors="ignore"))
            tracks = (
                player_data.get("captions", {})
                .get("playerCaptionsTracklistRenderer", {})
                .get("captionTracks", [])
            )
            chosen = next((t for t in tracks if str(t.get("languageCode", "")).lower().startswith("en")), tracks[0] if tracks else None)
            base_url = chosen.get("baseUrl") if chosen else None
            if base_url:
                cap_req = urllib.request.Request(
                    base_url,
                    headers={"User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip"},
                )
                with urllib.request.urlopen(cap_req, timeout=3.0) as cap_resp:
                    xml = cap_resp.read().decode("utf-8", errors="ignore")
                stripped = re.sub(r"<head>.*?</head>", " ", xml, flags=re.S | re.I)
                stripped = re.sub(r"<[^>]+>", " ", stripped)
                transcript_text = re.sub(r"\s+", " ", html_lib.unescape(stripped)).strip()[:3600]
        except Exception:
            pass
    return {
        "hasTranscript": bool(transcript_text),
        "transcriptExcerpt": transcript_text,
        "videoTitle": req.video_title,
        "questions": [],
    }


@app.get("/tts")
def tts_script(text: str = "Welcome to your Edvoura lesson."):
    return {
        "text": text[:500],
        "voice": "en-GB-Tutor",
        "proxyUrl": "/api/tts",
    }
