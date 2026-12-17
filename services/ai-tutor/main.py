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

    return {
        "answer": (
            f"**Tutor Edina · {req.grade_label} ({req.subject})**\n\n"
            f"1. **Clear Idea:** Start from the exact meaning of **{req.question.strip()}**.\n"
            f"2. **Everyday Picture:** Connect it to something real you can see or count.\n"
            f"3. **Step-by-Step Method:** Write one clean line per step and check your units."
        ),
        "spokenSummary": f"In {req.subject}, let us look at {req.question}. Break it into small clear steps and check each line.",
    }


@app.get("/tts")
def tts_script(text: str = "Welcome to your Edvoura lesson."):
    return {
        "text": text[:500],
        "voice": "en-GB-Tutor",
        "proxyUrl": "/api/tts",
    }
