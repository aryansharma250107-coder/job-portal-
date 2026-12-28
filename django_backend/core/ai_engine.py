"""
Modular AI & NLP recruitment engine for SmartHire.
Uses Google Gemini when GEMINI_API_KEY is configured, and falls back to an
explicitly labeled rule-based skill matcher when credentials are unavailable.
"""
import os
import re
from typing import Any, Dict, List


KNOWN_SKILLS = [
    "python", "django", "django rest framework", "drf", "mysql", "postgresql",
    "sql", "react", "typescript", "javascript", "html", "css", "bootstrap",
    "tailwind", "redis", "celery", "docker", "kubernetes", "aws", "terraform",
    "git", "rest api", "jwt", "nlp", "machine learning", "chart.js", "figma",
]


def _extract_skills(text: str) -> List[str]:
    lower = text.lower()
    return sorted({s for s in KNOWN_SKILLS if re.search(rf"\b{re.escape(s)}\b", lower)})


def match_candidate_to_job(candidate_text: str, job_skills: List[str], job_description: str) -> Dict[str, Any]:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if api_key:
        try:
            from google import genai  # type: ignore

            client = genai.Client(api_key=api_key)
            prompt = (
                f"Compare candidate skills/profile against job requirements.\n"
                f"Job skills: {', '.join(job_skills)}\n"
                f"Job description: {job_description[:2000]}\n"
                f"Candidate: {candidate_text[:3000]}"
            )
            response = client.models.generate_content(model="gemini-helium", contents=prompt)
            return {
                "source": "gemini_ai",
                "is_ai_generated": True,
                "explanation": response.text,
            }
        except Exception as exc:
            fallback = rule_based_match(candidate_text, job_skills)
            fallback["notice"] = f"AI API unavailable ({exc}); returned rule-based fallback (not AI-generated)."
            return fallback

    return rule_based_match(candidate_text, job_skills)


def rule_based_match(candidate_text: str, job_skills: List[str]) -> Dict[str, Any]:
    cand_lower = candidate_text.lower()
    matched = [s for s in job_skills if s.lower() in cand_lower]
    missing = [s for s in job_skills if s.lower() not in cand_lower]
    pct = round((len(matched) / len(job_skills)) * 100) if job_skills else 0
    return {
        "source": "rule_based_fallback",
        "is_ai_generated": False,
        "match_percentage": pct,
        "matched_skills": matched,
        "missing_skills": missing,
        "extracted_skills": _extract_skills(candidate_text),
        "notice": "Rule-based fallback (not AI-generated) — set GEMINI_API_KEY to enable live AI analysis.",
    }
