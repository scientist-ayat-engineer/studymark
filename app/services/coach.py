"""Study coach: Groq LLM when a key is configured, rule-based advice otherwise."""
import json
import urllib.request

from app import config
from app.services.model_service import get_service

SYSTEM = ("You are StudyMark's friendly study coach for students. Use the student's numbers and predicted marks. "
          "Give practical, specific advice in under 80 words. Do not invent data.")


def _rule_based(question: str, f: dict, result: dict, lang: str) -> str:
    q, svc = question.lower(), get_service()

    def gain(**change):
        return round(svc.predict(**{**f, **change})["marks"] - result["marks"], 1)

    g_h, g_a = gain(hours=min(12, f["hours"] + 1)), gain(attendance=min(100, f["attendance"] + 10))
    g_s = gain(sleep=min(12, f["sleep"] + 1))
    ur = lang == "ur"
    if "attend" in q or "حاضر" in q:
        return (f"آپ کی حاضری {f['attendance']:.0f}% ہے۔ ہر 10% اضافے سے تقریباً {g_a} نمبر بڑھتے ہیں۔" if ur
                else f"Your attendance is {f['attendance']:.0f}%. Every extra 10% adds about {g_a} marks.")
    if "sleep" in q or "نیند" in q:
        return (f"آپ {f['sleep']} گھنٹے سوتے ہیں۔ 8 گھنٹے تک ہر اضافی گھنٹہ تقریباً {g_s} نمبر بڑھاتا ہے۔" if ur
                else f"You sleep {f['sleep']} hours. Up to 8 hours, each extra hour adds about {g_s} marks.")
    if "hour" in q or "study" in q or "مطالع" in q:
        return (f"ایک گھنٹہ زیادہ پڑھنے سے تقریباً {g_h} نمبر بڑھتے ہیں۔" if ur
                else f"One more study hour adds about {g_h} marks, the strongest lever in the model.")
    best = max([("study hours", g_h), ("attendance", g_a), ("sleep", g_s)], key=lambda x: x[1])
    return (f"آپ کے متوقع نمبر {result['marks']} ہیں۔ حاضری، نیند یا مطالعے کے بارے میں پوچھیں۔" if ur
            else f"Your predicted mark is {result['marks']} (grade {result['grade']}). The quickest win is {best[0]}, worth about "
                 f"{best[1]} marks. Ask me about attendance, sleep or study hours.")


def _groq(question: str, f: dict, result: dict, lang: str):
    if not config.GROQ_API_KEY:
        return None
    prompt = (f"Student data: study hours {f['hours']}/day, attendance {f['attendance']}%, sleep {f['sleep']} h, previous marks "
              f"{f['previous']}. Predicted marks: {result['marks']} (grade {result['grade']}). "
              f"Answer in {'Urdu' if lang == 'ur' else 'English'}. Question: {question}")
    body = json.dumps({"model": config.GROQ_MODEL, "temperature": 0.4, "max_tokens": 300,
                       "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": prompt}]}).encode()
    req = urllib.request.Request("https://api.groq.com/openai/v1/chat/completions", data=body, headers={
        "Content-Type": "application/json", "Authorization": f"Bearer {config.GROQ_API_KEY}"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.load(r)["choices"][0]["message"]["content"].strip()
    except Exception:
        return None


def reply(question: str, features: dict, lang: str = "en") -> dict:
    features = features or {"hours": 4, "attendance": 75, "sleep": 7, "previous": 60}
    result = get_service().predict(**features)
    text = _groq(question, features, result, lang)
    if text:
        return {"reply": text, "source": "groq"}
    return {"reply": _rule_based(question, features, result, lang), "source": "rules"}
