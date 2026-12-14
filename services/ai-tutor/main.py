from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import hashlib

app = FastAPI(title="Edvoura Synchronous AI Group Tutor", version="1.0.0")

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


@app.get("/health")
def health():
    return {"ok": True, "service": "edvoura-ai-group-tutor"}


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


@app.get("/tts")
def tts_script(text: str = "Welcome to your Edvoura group lesson."):
    return {
        "text": text[:500],
        "voice": "en-GB-Tutor",
        "proxyUrl": "/api/tts",
    }
