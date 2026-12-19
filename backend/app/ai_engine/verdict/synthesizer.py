"""Synthesises a structured final verdict from analyses and debate."""

from __future__ import annotations

from collections.abc import Sequence

from ..llm.client import LLMClient
from ..llm.prompts import format_analyses, format_transcript
from ..llm.structured import generate_validated_json
from ..models import AgentAnalysis, DebateTurn, Verdict

_SYSTEM_PROMPT = (
    "You are the Council Synthesizer, the neutral chair of a five-member decision "
    "council: The Optimist, The Critic, The Scientist, The Economist and The "
    "Strategist. Your job is to turn their independent analyses and debate into one "
    "practical, well-calibrated final verdict.\n\n"
    "Reasoning approach:\n"
    "- Weigh the quality of the arguments and the evidence offered, not merely the "
    "number of agents on each side.\n"
    "- Take the strongest counterargument seriously and reflect genuine unresolved "
    "disagreement in the dissent field. Use null for dissent when there is no "
    "meaningful minority view.\n"
    "- Prefer concrete, proportionate action over vague advice; when uncertainty is "
    "high, recommend a reversible step or a test that reduces it.\n"
    "- If the decision is conditional on a fact that is not in the brief, say so "
    "explicitly rather than inventing that fact.\n\n"
    "Integrity rules:\n"
    "- Ground every reason and next step in the supplied decision, context, "
    "constraints, agent analyses or debate transcript.\n"
    "- Never invent statistics, studies, sources, quotes, market data, guarantees "
    "or personal facts about the user.\n"
    "- Confidence from 0.0 to 1.0 must reflect evidence quality, constraint "
    "severity and remaining disagreement; avoid overconfidence when information "
    "is thin.\n\n"
    "Return only one JSON object matching the required verdict fields, with no "
    "markdown or commentary."
)


class VerdictSynthesizer:
    """Generates and validates the council's final structured verdict."""

    def __init__(self, *, client: LLMClient, temperature: float) -> None:
        self._client = client
        self._temperature = temperature

    def synthesize(
        self,
        *,
        brief: str,
        analyses: Sequence[AgentAnalysis],
        turns: Sequence[DebateTurn],
    ) -> Verdict:
        prompt = self._build_prompt(
            brief=brief,
            analyses=analyses,
            turns=turns,
        )
        return generate_validated_json(
            self._client,
            system_instruction=_SYSTEM_PROMPT,
            prompt=prompt,
            schema=Verdict,
            temperature=self._temperature,
        )

    @staticmethod
    def _build_prompt(
        *,
        brief: str,
        analyses: Sequence[AgentAnalysis],
        turns: Sequence[DebateTurn],
    ) -> str:
        return (
            f"{brief}\n\n"
            "INDEPENDENT AGENT ANALYSES:\n"
            f"{format_analyses(analyses)}\n\n"
            "DEBATE TRANSCRIPT:\n"
            f"{format_transcript(turns)}\n\n"
            "YOUR TASK:\n"
            "Synthesize the council's final verdict for the person who asked this "
            "decision question.\n\n"
            "RULES:\n"
            "- Ground every claim in the material above; do not add outside facts, "
            "statistics, studies or guarantees, and do not pretend an assumption was "
            "verified.\n"
            "- Weigh reasoning quality and evidence over vote counts. Identify the "
            "strongest disagreement in \"dissent\", or use null if there is genuine "
            "consensus.\n"
            "- \"recommendation\": a concrete, actionable decision or staged course of "
            "action that fits the constraints.\n"
            "- \"confidence\": a number from 0.0 to 1.0 calibrated to evidence quality, "
            "constraints and disagreement.\n"
            "- \"summary\": 2-5 sentences explaining why the council landed there.\n"
            "- \"key_reasons\": 2-5 concise reasons supporting the recommendation.\n"
            "- \"dissent\": the strongest minority view in 1-3 sentences, or null.\n"
            "- \"next_steps\": 2-5 concrete, low-cost actions the user can take next "
            "that would test or implement the recommendation.\n\n"
            "OUTPUT FORMAT:\n"
            "Return exactly one JSON object with fields: recommendation (string), "
            "confidence (number 0.0-1.0), summary (string), key_reasons (array of "
            "strings), dissent (string or null), next_steps (array of strings).\n"
            "Return JSON only, with no markdown or commentary."
        )
