import type { DebateRequest, DebateResponse } from '../types/council';

/**
 * DEMO MODE DATA — 100% simulated.
 *
 * This scripted scenario exists so the full experience can be demonstrated
 * without a backend. It is never sent to the API and is always rendered with
 * a "Demo · Simulated" label so it can never be mistaken for a live result.
 */

export const DEMO_DECISION = 'Should I launch a startup with ₹50,000?';

export const DEMO_CONTEXT =
  'I am a final-year college student in India. I can build websites and simple apps, ' +
  'I have about 10 hours a week, and I have no customers yet.';

export const DEMO_CONSTRAINTS: string[] = [
  '₹50,000 is all the savings I can risk',
  'No team yet',
  'Final-year exams in three months',
];

export const DEMO_REQUEST: DebateRequest = {
  decision: DEMO_DECISION,
  context: DEMO_CONTEXT,
  constraints: DEMO_CONSTRAINTS,
};

export function buildDemoResponse(): DebateResponse {
  return {
    session_id: 'session-demo-simulated',
    status: 'completed',
    decision: DEMO_DECISION,
    created_at: new Date().toISOString(),
    agents: [
      {
        name: 'The Optimist',
        role: 'optimist',
        stance: 'support',
        confidence: 0.82,
        argument:
          'Launch — but launch small. ₹50,000 is enough to package one concrete service for a narrow group of customers, put up a landing page and try to win your first paying client. The budget is an advantage here: it forces you to sell before you build, and a service-first startup can earn its first revenue without inventory or a team. The real upside is not the idea; it is the proof that someone will pay you.',
        key_points: [
          'A service-first launch can earn before it costs',
          '₹50,000 is enough for a focused first experiment',
          '10 hours a week is workable for one narrow offer',
        ],
      },
      {
        name: 'The Critic',
        role: 'critic',
        stance: 'oppose',
        confidence: 0.78,
        argument:
          'Launching a startup with your entire savings is the wrong risk to take right now. You have no customers, no team and exams in three months, and the plan quietly assumes that customers will appear as soon as the website does. Customer acquisition, revisions and the tools you will need are all unpriced. Do not spend ₹50,000 proving you are busy — decide what would prove you wrong before you spend a rupee.',
        key_points: [
          'No evidence yet that anyone will pay',
          'The full cost of winning customers is unpriced',
          'Exams leave very little slack for a failing launch',
        ],
      },
      {
        name: 'The Scientist',
        role: 'scientist',
        stance: 'mixed',
        confidence: 0.64,
        argument:
          "The question is testable, so treat it as an experiment rather than a leap. Write one hypothesis — for example, 'ten strangers will pay a deposit for this service within thirty days' — and run the smallest test that can prove it wrong. A landing page with a payment link gives you a real signal; friends saying the idea is nice does not. If the test fails, you have lost very little; if it succeeds, you have evidence to justify the next step.",
        key_points: [
          'Turn the launch into one falsifiable hypothesis',
          'Test with strangers, not with friends',
          'A pre-order measures demand better than a compliment',
        ],
      },
      {
        name: 'The Economist',
        role: 'economist',
        stance: 'mixed',
        confidence: 0.74,
        argument:
          '₹50,000 is your entire risk capital, so the first job is to protect it, not spend it. Price the full cost of the pilot — design, domain, outreach and your own time — and cap it at a fraction of the savings. Keep at least ₹40,000 untouched as a reserve for exams, emergencies and a second attempt. Money spent on a launch that cannot reach customers is gone; money held back is optionality.',
        key_points: [
          'Cap the first experiment at a small share of savings',
          'Keep a reserve for a second attempt',
          'Count your time as a real cost, not a free resource',
        ],
      },
      {
        name: 'The Strategist',
        role: 'strategist',
        stance: 'mixed',
        confidence: 0.8,
        argument:
          'Zoom out: this is not a bet-the-savings decision, it is a question of sequencing. A staged commitment — validate, pre-sell, then build — keeps every option open while evidence is thin. Launching the full startup now would lock your money and your attention just as exams demand both. Set a review gate before you start, and let the evidence decide whether you scale, pivot or stop.',
        key_points: [
          'Sequence commitment with evidence',
          'Prefer reversible moves while information is thin',
          'Set a review date before spending anything',
        ],
      },
    ],
    debate: [
      // ROUND 1 — OPENING STATEMENTS
      {
        round: 1,
        speaker: 'The Optimist',
        target: null,
        kind: 'opening',
        message:
          'Launch — but launch small. ₹50,000 is enough to package one concrete service for a narrow group of customers, put up a landing page and try to win your first paying client. The budget forces you to sell before you build, and a service-first startup can earn its first revenue without inventory or a team. The upside is not the idea; it is the proof that someone will pay you.',
      },
      {
        round: 1,
        speaker: 'The Critic',
        target: null,
        kind: 'opening',
        message:
          'Launching a startup with your entire savings is the wrong risk to take right now. You have no customers, no team and exams in three months, and the plan quietly assumes customers will appear as soon as the website does. Customer acquisition, revisions and tools are all unpriced. Decide what would prove you wrong before you spend a rupee.',
      },
      {
        round: 1,
        speaker: 'The Scientist',
        target: null,
        kind: 'opening',
        message:
          "This is testable, so treat it as an experiment rather than a leap. Write one hypothesis — for example, 'ten strangers will pay a deposit within thirty days' — and run the smallest test that can prove it wrong. A payment link gives you a real signal; friends saying the idea is nice does not. If the test fails, you have lost very little.",
      },
      {
        round: 1,
        speaker: 'The Economist',
        target: null,
        kind: 'opening',
        message:
          '₹50,000 is your entire risk capital, so the first job is to protect it, not spend it. Price the full cost of the pilot — design, domain, outreach and your own time — and cap it at a fraction of the savings. Keep at least ₹40,000 untouched as a reserve for exams, emergencies and a second attempt.',
      },
      {
        round: 1,
        speaker: 'The Strategist',
        target: null,
        kind: 'opening',
        message:
          'Zoom out: this is not a bet-the-savings decision, it is a question of sequencing. A staged commitment — validate, pre-sell, then build — keeps every option open while evidence is thin. Launching the full startup now would lock your money and your attention just as exams demand both. Set a review gate before you start.',
      },

      // ROUND 2 — CHALLENGES
      {
        round: 2,
        speaker: 'The Optimist',
        target: 'The Critic',
        kind: 'challenge',
        message:
          'You are pricing the risk as if the only alternative is spending everything. A landing page and twenty conversations with potential clients can cost less than a weekend out and give us the first real signal. How much evidence would convince you that a test is worth running?',
      },
      {
        round: 2,
        speaker: 'The Critic',
        target: 'The Optimist',
        kind: 'challenge',
        message:
          'You are assuming customers want what you can build in ten hours a week. Your ten hours are already spoken for by exams, and a service business lives on response time. What happens to your first client when you cannot answer for two days?',
      },
      {
        round: 2,
        speaker: 'The Scientist',
        target: 'The Economist',
        kind: 'challenge',
        message:
          'You call ₹40,000 a reserve, but reserves are a decision too. If we never define what result justifies the next tranche, we will neither commit nor learn. Will you accept a pre-agreed signal — say, five paying strangers — as the trigger?',
      },
      {
        round: 2,
        speaker: 'The Economist',
        target: 'The Strategist',
        kind: 'challenge',
        message:
          'Staging sounds prudent, but every stage costs time and attention, and exams make that cost steep. What is the smallest stage that is actually worth running — and when do we stop?',
      },
      {
        round: 2,
        speaker: 'The Strategist',
        target: 'The Scientist',
        kind: 'challenge',
        message:
          'A pre-order test is a good experiment, but one metric can flatter us. If five people pay because they know you personally, is that demand or friendship? What would make the test credible to a stranger?',
      },

      // ROUND 3 — REBUTTALS
      {
        round: 3,
        speaker: 'The Optimist',
        target: 'The Critic',
        kind: 'rebuttal',
        message:
          'Fair point on response time. I am not defending a full launch; I am defending a smaller step than waiting. A paid pilot capped at a few thousand rupees, with a stated response window, would answer your concern while leaving the rest of the savings untouched.',
      },
      {
        round: 3,
        speaker: 'The Critic',
        target: 'The Optimist',
        kind: 'rebuttal',
        message:
          'I accept the smaller step, but only with a stop rule written down. If the pilot cannot attract ten serious conversations and a paying stranger in thirty days, stop — do not top up the budget because the first try felt close.',
      },
      {
        round: 3,
        speaker: 'The Scientist',
        target: 'The Strategist',
        kind: 'rebuttal',
        message:
          'Agreed that a signal must survive scrutiny. Recruit people outside your network, ask for a small real payment rather than a promise, and commit to publishing the result, good or bad. I will accept five paying strangers as the trigger, with the number fixed in advance.',
      },
      {
        round: 3,
        speaker: 'The Economist',
        target: 'The Scientist',
        kind: 'rebuttal',
        message:
          'Then let us define the trigger in money terms. The smallest stage worth running is a thirty-day pre-sale pilot capped at 15 percent of savings — about ₹7,500. A second tranche is released only if five paying strangers commit, and the remaining ₹42,500 stays untouched.',
      },
      {
        round: 3,
        speaker: 'The Strategist',
        target: 'The Economist',
        kind: 'rebuttal',
        message:
          'I agree the stage must be small, and ₹7,500 for thirty days is a fair ceiling. What makes it strategic is the gate: if the signal arrives, we scale; if the pilot costs more than one exam week, we pause. The stop rule is part of the plan, not an afterthought.',
      },
    ],
    verdict: {
      recommendation:
        'Do not spend the full ₹50,000 on a launch. Run a 30-day pre-sale pilot capped at ₹7,500 and keep the remaining ₹42,500 untouched unless five paying strangers commit.',
      confidence: 0.71,
      summary:
        'The council supports testing the startup, not funding it outright. The Optimist showed that a service-first offer can earn before it costs, while the Critic and the Economist flagged that customer acquisition, exam pressure and an unpriced downside make a full launch reckless. The Scientist and the Strategist converged on a time-boxed, pre-sold experiment with a pre-agreed stop rule, which captures most of the learning at a fraction of the risk.',
      key_reasons: [
        'A staged pilot caps the downside at 15% of savings while still testing real demand.',
        'No evidence yet shows that strangers will pay, and a pre-sale measures that directly.',
        'Final-year exams make time and attention the scarcest resources, not just money.',
        'Holding back a reserve preserves the option to try again or walk away.',
      ],
      dissent:
        'The Critic would not spend on a pilot at all, arguing that exams and the absence of a team make even a small launch a distraction until there is more evidence.',
      next_steps: [
        "Write one hypothesis: 'At least five strangers will pay a deposit within 30 days.'",
        'Build a single landing page with a payment link and cap total pilot spend at ₹7,500.',
        'Talk to ten people outside your network and record who pays and who declines.',
        'Review on day 30: continue only if the signal is met; otherwise stop and keep the reserve.',
      ],
    },
  };
}
