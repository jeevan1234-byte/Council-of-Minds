"""Shared prompt-building helpers for the council engine."""

from __future__ import annotations

from collections.abc import Sequence

from ..models import AgentAnalysis, DebateTurn

_OUTPUT_STANCE_VALUES = "support, oppose, neutral or mixed"


def build_decision_brief(
    decision: str,
    context: str,
    constraints: Sequence[str],
) -> str:
    """Render the user's request as a neutral, clearly delimited brief."""

    context_text = context.strip() or "(none provided)"
    if constraints:
        constraint_lines = "\n".join(f"- {item}" for item in constraints)
    else:
        constraint_lines = "(none stated)"
    return (
        f"DECISION:\n{decision.strip()}\n\n"
        f"CONTEXT:\n{context_text}\n\n"
        f"CONSTRAINTS:\n{constraint_lines}"
    )


def format_analyses(analyses: Sequence[AgentAnalysis]) -> str:
    """Render independent agent positions as a stable digest."""

    blocks: list[str] = []
    for analysis in analyses:
        points = "; ".join(analysis.key_points)
        blocks.append(
            f"- {analysis.name} ({analysis.role.value}, "
            f"stance={analysis.stance.value}, "
            f"confidence={analysis.confidence:.2f}):\n"
            f"  Argument: {analysis.argument}\n"
            f"  Key points: {points}"
        )
    return "\n\n".join(blocks) if blocks else "(no agent analyses)"


def format_transcript(turns: Sequence[DebateTurn]) -> str:
    """Render debate turns as a readable transcript digest."""

    lines: list[str] = []
    for turn in turns:
        direction = f" -> {turn.target}" if turn.target else ""
        lines.append(
            f"[Round {turn.round} | {turn.kind.value}] "
            f"{turn.speaker}{direction}: {turn.message}"
        )
    return "\n".join(lines) if lines else "(no debate transcript yet)"


def build_analysis_prompt(brief: str) -> str:
    """User prompt for a single agent's independent analysis."""

    return (
        f"{brief}\n\n"
        "YOUR TASK:\n"
        "Analyse this decision independently from your assigned perspective. "
        "You have not seen any other council member's view yet.\n\n"
        "RULES:\n"
        "- Use only the decision, context and constraints above. Do not invent "
        "statistics, studies, sources, quotes, market data or personal facts.\n"
        "- If important information is missing, state it as an assumption or "
        "unknown rather than fabricating evidence.\n"
        "- Be specific and practical; explain what drives your view and what "
        "evidence would change it.\n"
        "- Calibrate confidence (0.0-1.0) to the strength of the available "
        "information, not to enthusiasm.\n"
        f"- Choose the stance that genuinely fits your analysis: {_OUTPUT_STANCE_VALUES}.\n\n"
        "OUTPUT FORMAT:\n"
        "Return exactly one JSON object with these fields:\n"
        "- \"stance\": one of \"support\", \"oppose\", \"neutral\", \"mixed\"\n"
        "- \"argument\": your position in 2-4 clear sentences\n"
        "- \"confidence\": a number from 0.0 to 1.0\n"
        "- \"key_points\": an array of 2-4 short supporting point strings\n"
        "Return JSON only, with no markdown or commentary."
    )


def build_challenge_prompt(
    agent_name: str,
    brief: str,
    analyses: Sequence[AgentAnalysis],
    target_names: Sequence[str],
) -> str:
    """User prompt asking an agent to challenge another council member."""

    positions = format_analyses(analyses)
    if len(target_names) == 1:
        assigned = target_names[0]
        task_instruction = (
            f"YOUR TASK ({agent_name}):\n"
            f"Write a focused challenge directly to {assigned}'s argument from "
            "your perspective.\n\n"
            "RULES:\n"
            f"- You must target your assigned council member: {assigned}\n"
        )
    else:
        allowed = "\n".join(f"- {name}" for name in target_names)
        task_instruction = (
            f"YOUR TASK ({agent_name}):\n"
            "Choose the ONE council member whose position you can most usefully "
            "challenge from your perspective, then write a focused challenge to "
            "that member's argument.\n\n"
            "RULES:\n"
            "- You must target a different agent. Allowed targets:\n"
            f"{allowed}\n"
        )
    return (
        f"{brief}\n\n"
        "COUNCIL POSITIONS AFTER INDEPENDENT ANALYSIS:\n"
        f"{positions}\n\n"
        f"{task_instruction}"
        "- Name the specific assumption, gap, risk or reasoning flaw you are "
        "contesting. Do not simply restate your own position.\n"
        "- Use only information in this brief and the positions above. Do not "
        "invent evidence, data or quotes.\n"
        "- Be direct but constructive; say what would resolve the disagreement.\n\n"
        "OUTPUT FORMAT:\n"
        "Return exactly one JSON object:\n"
        "- \"target\": the exact display name of the agent you are challenging\n"
        "- \"message\": your challenge in 2-4 clear sentences\n"
        "Return JSON only, with no markdown or commentary."
    )


def build_rebuttal_prompt(
    agent_name: str,
    brief: str,
    own_analysis: AgentAnalysis,
    analyses: Sequence[AgentAnalysis],
    incoming_challenges: Sequence[DebateTurn],
) -> str:
    """User prompt asking a challenged agent to respond to all challenges."""

    positions = format_analyses(analyses)
    challenge_lines = "\n".join(
        f"- {turn.speaker}: {turn.message}" for turn in incoming_challenges
    )
    return (
        f"{brief}\n\n"
        "COUNCIL POSITIONS AFTER INDEPENDENT ANALYSIS:\n"
        f"{positions}\n\n"
        f"YOUR INDEPENDENT POSITION ({own_analysis.name}):\n"
        f"{own_analysis.argument}\n"
        f"Key points: {'; '.join(own_analysis.key_points)}\n\n"
        "CHALLENGES DIRECTED AT YOU:\n"
        f"{challenge_lines}\n\n"
        f"YOUR TASK ({agent_name}):\n"
        "Respond directly to every challenge above as part of the council "
        "debate. Concede what is valid, rebut what is mistaken or unsupported, "
        "and refine your position where the challenge warrants it.\n\n"
        "RULES:\n"
        "- Address the specific points raised; do not ignore any challenge.\n"
        "- Use only information in this brief and the positions above. Do not "
        "invent evidence, data or quotes.\n"
        "- State what remains uncertain and what evidence would settle it.\n\n"
        "OUTPUT FORMAT:\n"
        "Return exactly one JSON object:\n"
        "- \"message\": your rebuttal in 2-5 clear sentences\n"
        "Return JSON only, with no markdown or commentary."
    )
