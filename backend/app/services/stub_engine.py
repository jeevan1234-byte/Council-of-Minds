"""Deterministic development stand-in for the real council engine.

This module is **not** the Council of Minds AI engine and does not call any model.
It exists so the API, frontend and tests can run end-to-end before Member 1's
engine (``app.ai_engine``) is installed. It returns the same contract shape.

Switch ``AI_ENGINE_MODULE`` to ``app.ai_engine`` (Member 1's package under
``backend/app/ai_engine/``) to use the real engine. The backend never imports
this module unless it is configured.
"""

from __future__ import annotations

from typing import Any


def _recommendation(decision: str) -> tuple[str, list[str]]:
    text = decision.lower()
    if any(word in text for word in ("hire", "hiring", "employee", "candidate")):
        return (
            "Start with a paid trial project before making a full-time hire.",
            ["Run a two-week paid trial", "Write down the must-have skills", "Decide after the trial"],
        )
    if any(word in text for word in ("invest", "investment", "stocks", "crypto", "mutual fund")):
        return (
            "Invest a small first tranche and define your exit criteria before adding more.",
            ["Define your time horizon", "Invest only what you can afford to lose", "Review after 30 days"],
        )
    if any(word in text for word in ("startup", "launch", "business", "product", "app")):
        return (
            "Run a small, reversible pilot before committing the full budget.",
            ["Write one falsifiable hypothesis", "Cap the pilot at 20-30% of the budget", "Set a review date"],
        )
    if any(word in text for word in ("buy", "purchase", "phone", "laptop")):
        return (
            "Wait 48 hours, compare alternatives, and buy only if the need survives.",
            ["List the problem the purchase solves", "Compare three alternatives", "Check the return policy"],
        )
    return (
        "Run a small, reversible experiment before committing fully.",
        ["Define what success looks like", "Limit the downside", "Review the result before scaling"],
    )


def run_council(
    decision: str,
    context: str = "",
    constraints: list[str] | None = None,
) -> dict[str, Any]:
    """Return a contract-shaped council result for development and demos."""

    decision = (decision or "").strip() or "An unspecified decision"
    context = (context or "").strip()
    constraints = [item.strip() for item in (constraints or []) if item and item.strip()]

    constraint_text = ", ".join(constraints) if constraints else "no explicit constraints"
    context_text = f" Given that {context.rstrip('.')}, " if context else " "

    recommendation, next_steps = _recommendation(decision)

    agents = [
        {
            "name": "The Optimist",
            "role": "optimist",
            "stance": "support",
            "argument": (
                f"There is a real opening in '{decision}'.{context_text}"
                f"a small budget can be an advantage because it forces a narrow first "
                f"experiment and keeps the downside survivable. The constraint "
                f"({constraint_text}) narrows the plan; it does not remove the upside."
            ),
            "confidence": 0.82,
            "key_points": ["Small bets preserve optionality", "Fast feedback beats a perfect plan"],
        },
        {
            "name": "The Critic",
            "role": "critic",
            "stance": "oppose",
            "argument": (
                f"The weakest assumption is that '{decision}' deserves money just "
                f"because it sounds appealing. {constraint_text} limits how many "
                f"mistakes you can absorb, and there is no evidence yet that anyone "
                f"will pay. Decide what would prove you wrong before spending."
            ),
            "confidence": 0.74,
            "key_points": ["The downside is not priced yet", "Enthusiasm is not evidence"],
        },
        {
            "name": "The Scientist",
            "role": "scientist",
            "stance": "neutral",
            "argument": (
                "This is currently a hypothesis, not a finding. Run a cheap test with "
                "a measurable outcome, record the result, and only then scale. "
                "Anecdotes from friends are not evidence, and a single success is not "
                "a replication."
            ),
            "confidence": 0.7,
            "key_points": ["Define a falsifiable metric", "Separate signal from noise"],
        },
        {
            "name": "The Economist",
            "role": "economist",
            "stance": "mixed",
            "argument": (
                f"Treat the budget as runway, not as a target to spend. Price the full "
                f"cost (time, tools, fees) and keep a reserve. If {constraint_text} "
                f"binds, the correct move is a smaller bet with a clear stop-loss, "
                f"not a bigger bet with a better story."
            ),
            "confidence": 0.78,
            "key_points": ["Opportunity cost is real", "Keep a reserve for the second attempt"],
        },
        {
            "name": "The Strategist",
            "role": "strategist",
            "stance": "mixed",
            "argument": (
                f"Zoom out: the goal is not this one decision but a repeatable "
                f"advantage. A reversible pilot compounds learning; an irreversible "
                f"commitment can end the journey. Choose the option that keeps "
                f"future options open while the evidence is still thin."
            ),
            "confidence": 0.8,
            "key_points": ["Prefer reversible moves", "Sequence commitment with evidence"],
        },
    ]

    debate = [
        {
            "round": 1,
            "speaker": "The Optimist",
            "message": f"The upside in '{decision}' is worth testing, and the budget is small enough to survive being wrong.",
            "kind": "opening",
        },
        {
            "round": 1,
            "speaker": "The Critic",
            "message": "You are pricing the upside but not the failure. What happens if nobody wants it?",
            "kind": "opening",
        },
        {
            "round": 1,
            "speaker": "The Scientist",
            "message": "Both of you are speculating. What observation would change your mind?",
            "kind": "opening",
        },
        {
            "round": 1,
            "speaker": "The Economist",
            "message": f"The budget is finite and {constraint_text} makes it tighter. The cost of being wrong must be capped first.",
            "kind": "opening",
        },
        {
            "round": 1,
            "speaker": "The Strategist",
            "message": "The real question is whether this decision creates options or closes them.",
            "kind": "opening",
        },
        {
            "round": 2,
            "speaker": "The Critic",
            "target": "The Optimist",
            "message": "A small budget is not automatically an advantage. It may simply be too small to reach a real signal.",
            "kind": "challenge",
        },
        {
            "round": 2,
            "speaker": "The Economist",
            "target": "The Optimist",
            "message": "Agreed. If the pilot cannot test the core assumption, it buys comfort, not evidence.",
            "kind": "challenge",
        },
        {
            "round": 2,
            "speaker": "The Optimist",
            "target": "The Critic",
            "message": "The answer to uncertainty is a cheap test, not paralysis. I am arguing for a smaller commit, not a blind one.",
            "kind": "rebuttal",
        },
        {
            "round": 2,
            "speaker": "The Scientist",
            "target": "The Critic",
            "message": "Your risk estimate is also unmeasured. Let us put a number and a review date on both the upside and the downside.",
            "kind": "challenge",
        },
        {
            "round": 2,
            "speaker": "The Strategist",
            "target": "The Economist",
            "message": "A reserve is wise, but hoarding it forever is also a decision. Stage the commitment instead of avoiding it.",
            "kind": "rebuttal",
        },
        {
            "round": 3,
            "speaker": "The Strategist",
            "message": f"The council converges on a staged commitment: {recommendation}",
            "kind": "synthesis",
        },
        {
            "round": 3,
            "speaker": "The Scientist",
            "message": "Agreed, provided the pilot has one metric, a stop-loss and a written review date.",
            "kind": "closing",
        },
    ]

    return {
        "agents": agents,
        "debate": debate,
        "verdict": {
            "recommendation": recommendation,
            "confidence": 0.64,
            "summary": (
                f"The council sees upside in '{decision}', but the constraints "
                f"({constraint_text}) and missing evidence argue for a staged "
                f"commitment rather than an all-in bet."
            ),
            "key_reasons": [
                "The downside can be capped by a pilot",
                "The budget is the binding constraint",
                "No evidence yet justifies the full commitment",
            ],
            "dissent": (
                "The Optimist would commit sooner and learn from the market; "
                "the Critic would wait for stronger proof."
            ),
            "next_steps": next_steps,
        },
    }
