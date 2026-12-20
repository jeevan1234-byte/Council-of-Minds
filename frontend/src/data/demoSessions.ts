import type { CouncilSession, DebateRequest, DemoScenario } from '../types/council';

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'startup-50k',
    title: 'Launch a Startup with ₹50,000',
    category: 'Entrepreneurship',
    shortLabel: '₹50K Startup',
    request: {
      decision: 'Should I launch a startup with ₹50,000?',
      context:
        'I am a final-year engineering student with strong web development skills, 10–12 hours a week available outside classes, and no external funding yet. I want to build a B2B workflow tool or niche service product for local SMEs.',
      constraints: [
        'Total capital: ₹50,000',
        'No debt or investors',
        '10–12 hrs/week initially',
        'Need first signal within 60 days',
      ],
    },
    response: {
      session_id: 'demo-startup-50k-001',
      status: 'demo',
      agents: [
        {
          id: 'optimist',
          name: 'The Optimist',
          role: 'Upside Architect',
          personality:
            'Focuses on compounding skill equity, founder velocity, and asymmetric upside when downside is strictly capped.',
          position: 'Support',
          confidence: 84,
          main_argument:
            'With ₹50,000 and technical skills, your downside is capped and recoverable while your upside — customer learning, product ownership, and compounding network effects — is uncapped.',
          reasoning:
            'You already possess the single most expensive early-stage input: engineering execution. Cloud free tiers, open-source tooling, and direct WhatsApp/LinkedIn outreach let you reach your first 20 paying SME customers without burning capital on office rent or paid ads. Even a modest micro-SaaS or productized service generating ₹40,000/month transforms your trajectory before graduation.',
          risks: [
            'Scope creep into building polished features nobody asked for',
            'Losing momentum during university exam cycles',
          ],
          opportunities: [
            'Real-world customer distribution beats portfolio side projects 10:1',
            'Low fixed overhead enables rapid weekly pivots',
            'Potential to turn a single local SME pain point into a repeatable vertical product',
          ],
        },
        {
          id: 'critic',
          name: 'The Critic',
          role: 'Red-Team Sentinel',
          personality:
            'Interrogates unspoken assumptions, distribution bottlenecks, and hidden time-cost traps.',
          position: 'Oppose',
          confidence: 68,
          main_argument:
            'Launching a full "startup" right now spreads ₹50,000 and 10 hours a week too thinly; without pre-validated buyer demand, you are likely building a low-revenue hobby disguised as a company.',
          reasoning:
            'Indian SMEs are famously price-sensitive and high-touch during onboarding. At 10–12 hours per week, a single broken deployment, GST/compliance distraction, or demanding client can stall the entire venture. Most ₹50K launches fail not from product quality, but from spending ₹35K on branding, domains, and tools before a single stranger agrees to pay.',
          risks: [
            'Silent capital drain on subscriptions, registrations, and premature tooling',
            'Slow B2B sales cycles eroding founder morale inside 60 days',
            'High support overhead relative to small ticket sizes',
          ],
          opportunities: [
            'Flipping the script into paid discovery interviews exposes real urgency early',
            'Intentionally limiting yourself to one customer segment prevents feature bloat',
          ],
        },
        {
          id: 'scientist',
          name: 'The Scientist',
          role: 'Empirical Analyst',
          personality:
            'Insists on falsifiable hypotheses, baseline metrics, and cheap controlled validation loops.',
          position: 'Neutral',
          confidence: 77,
          main_argument:
            'Do not decide between "all-in launch" and "wait" — run a 21-day falsification sprint spending under ₹5,000 to measure willingness to pay before committing the remaining capital.',
          reasoning:
            'Right now, zero empirical data exists on which SME workflow hurts enough to trigger payment. Treat the decision as two sequential gates: Gate 1 tests problem severity via 15 structured interviews and 3 manual concierge pilots. Gate 2 unlocks product engineering and legal setup only if at least 2 businesses pay or sign a clear paid-pilot commitment.',
          risks: [
            'False positives from polite verbal encouragement ("looks cool") instead of paid commitments',
            'Testing too many industries simultaneously invalidates sample comparisons',
          ],
          opportunities: [
            'Separates hypothesis failure from execution failure at <10% of budget',
            'Produces quantitative conversion data (outreach → call → pilot → paid)',
          ],
        },
        {
          id: 'economist',
          name: 'The Economist',
          role: 'Capital Allocator',
          personality:
            'Optimizes capital efficiency, cash payback speed, and opportunity cost under hard budget ceilings.',
          position: 'Support',
          confidence: 71,
          main_argument:
            'Allocate ₹50,000 strictly as working runway with a zero-incorporation start: pair a fast cash-flow service offer with reusable software rather than chasing speculative SaaS margins from day one.',
          reasoning:
            'With a ₹50,000 ceiling, burning ₹15K–₹25K upfront on private limited incorporation, logos, and paid ads leaves almost no margin for iteration. Treat your capital in tranches: keep ₹30,000 untouched in reserve, spend ₹5,000 on bare-minimum infra and outreach, and unlock ₹15,000 only against confirmed revenue. Productized automation services return cash in weeks and directly fund R&D.',
          risks: [
            'Over-investing in fixed legal and accounting costs before revenue exists',
            'Underpricing early offers below true support and opportunity cost',
          ],
          opportunities: [
            'High capital efficiency creates a self-funding flywheel with zero dilution',
            'Service-first revenue clarifies exact willingness-to-pay tiers for software',
          ],
        },
        {
          id: 'strategist',
          name: 'The Strategist',
          role: 'Systems Tactician',
          personality:
            'Designs phased sequences that preserve optionality while building durable positioning.',
          position: 'Support',
          confidence: 80,
          main_argument:
            'Launch as a sharply constrained micro-venture, not a premature company: win one narrow local vertical manually, protect your cash reserve, and earn the right to build software.',
          reasoning:
            'Your biggest strategic advantage is zero burn rate and student optionality — incumbents cannot profitably chase ₹3,000–₹8,000/month niche workflows with high-touch founders. Sequence the rollout: Week 1–3 problem discovery & manual pilot, Week 4–6 repeatable paid delivery, Week 7–8 automate the bottleneck you hit twice. This protects both your ₹50,000 and your final-year degree.',
          risks: [
            'Drifting into custom agency work with no reusable core IP',
            'Competing head-on with horizontal tools instead of dominating a micro-niche',
          ],
          opportunities: [
            'Strong optionality: succeed as a profitable niche business or leverage traction into placements/grants',
            'Manual-first delivery creates proprietary workflow insight competitors lack',
          ],
        },
      ],
      debate: [
        {
          id: 't1',
          order: 1,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'optimist',
          agent_name: 'The Optimist',
          relation: 'opening',
          argument:
            'This is one of the highest-asymmetry bets a technical student can make. With ₹50,000 and engineering skills, you cannot lose your house — you risk a small, recoverable sum for firsthand experience in selling, shipping, and capturing real market demand.',
          key_point: 'Capped downside, uncapped learning and revenue upside.',
        },
        {
          id: 't2',
          order: 2,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'critic',
          agent_name: 'The Critic',
          relation: 'disagree',
          target_turn_id: 't1',
          target_agent_id: 'optimist',
          target_excerpt: 'highest-asymmetry bets a technical student can make',
          argument:
            'Asymmetry only looks flattering if you ignore the time trap. Ten hours a week leaves almost no slack for B2B sales, customer support, and product bugs. Most ₹50K startups quietly vanish after spending ₹30K on setup before proving a single buyer will open their wallet.',
          key_point: 'Premature company setup eats budget before demand is proven.',
        },
        {
          id: 't3',
          order: 3,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'scientist',
          agent_name: 'The Scientist',
          relation: 'opening',
          argument:
            'Both extremes assume too much without evidence. We do not know the conversion rate, willingness to pay, or support burden yet. The rational move is designing a 21-day falsification test under ₹5,000 with one clear pass metric: two paid commitments from real SMEs.',
          key_point: 'Replace opinions with a ₹5K, 21-day paid-commitment gate.',
        },
        {
          id: 't4',
          order: 4,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'economist',
          agent_name: 'The Economist',
          relation: 'opening',
          argument:
            'Think in tranches, not a lump sum. Hold ₹30,000 in strict reserve. Avoid company incorporation or paid ads until revenue demands it. A productized workflow service solves the cash-conversion lag that kills bootstrapped student SaaS products.',
          key_point: 'Tranche capital: ₹5K test, ₹15K execution, ₹30K untouchable reserve.',
        },
        {
          id: 't5',
          order: 5,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'strategist',
          agent_name: 'The Strategist',
          relation: 'build_on',
          target_turn_id: 't4',
          target_agent_id: 'economist',
          target_excerpt: 'productized workflow service solves the cash-conversion lag',
          argument:
            'Agreed on cash-conversion speed — that is the exact bridge between Optimist upside and Critic discipline. By delivering a repeatable service manually to one local niche first, you collect cash early and discover which 20% of the workflow actually deserves software.',
          key_point: 'Sequence service → insight → repeatable software.',
        },
        {
          id: 't6',
          order: 6,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'critic',
          agent_name: 'The Critic',
          relation: 'challenge',
          target_turn_id: 't5',
          target_agent_id: 'strategist',
          target_excerpt: 'delivering a repeatable service manually to one local niche',
          argument:
            'Careful — "service first" routinely becomes a custom freelancing trap where every SME requests bespoke exceptions. Without a strict scope boundary, you trade product failure for low-margin consulting burnout during final-year exams.',
          key_point: 'Guard against drifting into bespoke consulting.',
        },
        {
          id: 't7',
          order: 7,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'scientist',
          agent_name: 'The Scientist',
          relation: 'agree',
          target_turn_id: 't6',
          target_agent_id: 'critic',
          target_excerpt: 'every SME requests bespoke exceptions',
          argument:
            'That risk is measurable. Track percentage of repeatable steps per customer: if more than 30% of delivery requires one-off custom work after customer #3, stop expanding features and tighten the segment definition instead.',
          key_point: 'Use a 70% repeatability threshold to prevent agency drift.',
        },
        {
          id: 't8',
          order: 8,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'optimist',
          agent_name: 'The Optimist',
          relation: 'nuance',
          target_turn_id: 't2',
          target_agent_id: 'critic',
          target_excerpt: 'spending ₹30K on setup before proving a single buyer',
          argument:
            'I concede that premature incorporation and shiny branding waste precious runway. I still back launching now — just redefined as launching a paid pilot offer to real customers, not launching a letterhead and an over-engineered dashboard.',
          shift_note: 'Shifted from broad launch framing to paid-pilot-first launch.',
          key_point: 'Redefine "launch" as first paid customer, not first deployment.',
        },
        {
          id: 't9',
          order: 9,
          round: 3,
          round_title: 'Convergence & Final Caveats',
          agent_id: 'economist',
          agent_name: 'The Economist',
          relation: 'agree',
          target_turn_id: 't8',
          target_agent_id: 'optimist',
          target_excerpt: 'launching a paid pilot offer to real customers',
          argument:
            'Once launch means first paid customer instead of fixed overhead, the math turns strongly positive. Your break-even on a ₹5,000 test tranche can be recovered from a single ₹5,000–₹7,500 pilot invoice.',
          key_point: 'Single pilot invoice breaks even on the initial test tranche.',
        },
        {
          id: 't10',
          order: 10,
          round: 3,
          round_title: 'Convergence & Final Caveats',
          agent_id: 'strategist',
          agent_name: 'The Strategist',
          relation: 'build_on',
          target_turn_id: 't7',
          target_agent_id: 'scientist',
          target_excerpt: '70% repeatability threshold',
          argument:
            'Combine the three guardrails into one 60-day contract with yourself: (1) Cap initial spend at ₹5,000, (2) Hit 2 paid pilots by Day 30 with at least 70% standardized delivery, and (3) Only unlock product automation and the next ₹15,000 after those two gates pass.',
          key_point: 'Unify into a disciplined 60-day, two-gate launch charter.',
        },
      ],
      verdict: {
        recommendation:
          'Launch now — but as a gated, revenue-first micro-venture using at most ₹5,000 in Phase 1, keeping ₹30,000 untouched until paying customers validate the workflow.',
        decision_label: 'Proceed Conditionally',
        overall_confidence: 78,
        summary:
          'Four of five council lenses agree that launching under a strict ₹50,000 budget is strongly worthwhile once "launching" is redefined as winning paid pilots rather than burning cash on incorporation, ads, or unvalidated code. The sole objection centers on bandwidth and agency drift — both manageable with hard weekly scope boundaries.',
        rationale:
          'Tranched capital allocation, a 21-day falsification sprint, and a 70% repeatability rule preserve downside safety while capturing the asymmetric learning and revenue upside of early founder execution.',
        risks: [
          {
            title: 'Premature Fixed Overhead',
            description:
              'Spending ₹15K–₹25K on registration, branding, or paid SaaS tools before collecting revenue destroys runway.',
            severity: 'high',
            owner_agent: 'economist',
          },
          {
            title: 'Custom Agency Drift',
            description:
              'Accepting bespoke client requests turns a scalable product attempt into low-margin, time-consuming freelancing.',
            severity: 'high',
            owner_agent: 'critic',
          },
          {
            title: 'Exam-Cycle Bandwidth Drop',
            description:
              'Limited 10–12 hrs/week can cause broken SLAs or stalled momentum during academic peaks.',
            severity: 'medium',
            owner_agent: 'critic',
          },
          {
            title: 'Polite False Positives',
            description:
              'Mistaking encouraging interviews for actual purchase intent leads to wasted build time.',
            severity: 'medium',
            owner_agent: 'scientist',
          },
        ],
        opportunities: [
          {
            title: 'Zero-Burn Asymmetric Upside',
            description:
              'Personal technical skills plus free cloud tiers let you validate with <10% of capital at risk.',
            severity: 'high',
            owner_agent: 'optimist',
          },
          {
            title: 'Fast Cash-Flow Validation',
            description:
              'A single ₹5,000–₹7,500 pilot invoice breaks even on the entire Phase 1 test budget.',
            severity: 'high',
            owner_agent: 'economist',
          },
          {
            title: 'Compounding Career Optionality',
            description:
              'Proven customer acquisition and shipped software dramatically outperform generic side projects.',
            severity: 'medium',
            owner_agent: 'strategist',
          },
        ],
        next_steps: [
          {
            step: 1,
            title: 'Lock Capital Tranches',
            detail:
              'Ring-fence ₹30,000 in a separate reserve, cap Phase 1 validation spend at ₹5,000, and earmark ₹15,000 strictly for post-validation expansion.',
            timeframe: 'Day 1',
            priority: 'high',
          },
          {
            step: 2,
            title: 'Pick One Narrow SME Segment',
            detail:
              'Choose a single local business vertical (e.g., clinics, coaching centers, logistics brokers) and draft one sharp workflow offer.',
            timeframe: 'Days 2–4',
            priority: 'high',
          },
          {
            step: 3,
            title: 'Run 15 Structured Discovery Calls',
            detail:
              'Document the single task costing them time or missed revenue every week. Do not pitch software — pitch solving that bottleneck manually for a pilot fee.',
            timeframe: 'Days 5–21',
            priority: 'high',
          },
          {
            step: 4,
            title: 'Secure 2 Paid Pilots Before Coding',
            detail:
              'Deliver a standardized workflow using no-code/scripts first. Track whether ≥70% of delivery repeats identically across both clients.',
            timeframe: 'Days 22–40',
            priority: 'medium',
          },
          {
            step: 5,
            title: 'Automate Only the Repeated Bottleneck',
            detail:
              'Unlock the next ₹15,000 tranche and write production software only for steps you have already delivered twice for cash.',
            timeframe: 'Days 41–60',
            priority: 'medium',
          },
        ],
        disagreements: [
          {
            topic: 'Is a 10–12 hr/week startup realistic right now?',
            agents: ['optimist', 'critic'],
            summary:
              'The Optimist sees constrained time as healthy focus forcing simplicity; The Critic warns B2B SME sales and support routinely break part-time founders.',
            resolution_note:
              'Resolved by capping pilot clients to 2–3 standardized accounts and scheduling explicit maintenance windows.',
          },
          {
            topic: 'Service-first vs. Product-first entry',
            agents: ['economist', 'strategist'],
            summary:
              'Economist favors immediate manual service revenue; Strategist emphasizes strictly limiting customization so reusable product IP emerges.',
            resolution_note:
              'Adopted the Scientist’s 70% repeatability metric as the kill/pivot rule.',
          },
        ],
      },
    },
  },
  {
    id: 'monolith-microservices',
    title: 'Migrate Monolith to Microservices',
    category: 'Engineering',
    shortLabel: 'Microservices Migration',
    request: {
      decision: 'Should we migrate our monolith to microservices before our next 3x traffic push?',
      context:
        'Our 9-engineer product team runs a healthy Django + Postgres monolith serving 80k monthly active users. Deployments are slowing slightly, and one PDF/analytics reporting module causes occasional CPU spikes during peak hours.',
      constraints: [
        'Team size: 9 engineers total',
        '3x marketing campaign in 14 weeks',
        'Cannot pause product roadmap',
        'No dedicated SRE/platform team',
      ],
    },
    response: {
      session_id: 'demo-microservices-002',
      status: 'demo',
      agents: [
        {
          id: 'optimist',
          name: 'The Optimist',
          role: 'Upside Architect',
          personality: 'Values architectural headroom and independent deploy velocity.',
          position: 'Neutral',
          confidence: 62,
          main_argument:
            'Decoupling high-load modules unlocks independent scaling and cleaner team boundaries — just isolate the noisy bottleneck rather than rewriting everything at once.',
          reasoning:
            'A targeted extraction of the CPU-heavy reporting worker gives teams immediate relief and clean scalability without halting feature delivery.',
          risks: ['Full rewrite jeopardizes the 14-week campaign launch window'],
          opportunities: [
            'Clean service seam creates an optional future path to broader decomposition',
            'Independent scaling protects core user traffic from spike contagion',
          ],
        },
        {
          id: 'critic',
          name: 'The Critic',
          role: 'Red-Team Sentinel',
          personality: 'Flags distributed-systems complexity taxes on small teams.',
          position: 'Oppose',
          confidence: 91,
          main_argument:
            'A full microservices migration with 9 engineers, zero SREs, and a 14-week deadline swaps manageable CPU spikes for catastrophic distributed failure modes.',
          reasoning:
            'You will instantly inherit distributed tracing, partial network failures, schema drift, duplicated CI/CD pipelines, and cross-service debugging — while still shipping roadmap features. That is classic premature scaling.',
          risks: [
            'Missing the 14-week traffic campaign entirely',
            'Debugging latency and outage blasts across 5+ services with no SRE team',
          ],
          opportunities: [
            'Staying on a modular monolith keeps operational cognitive load near zero',
          ],
        },
        {
          id: 'scientist',
          name: 'The Scientist',
          role: 'Empirical Analyst',
          personality: 'Demands profiling evidence before structural rewrites.',
          position: 'Oppose',
          confidence: 86,
          main_argument:
            'Load-test the current monolith at 3x–5x target concurrency first; you have not yet proven that architecture — rather than one unindexed query or sync worker — is the bottleneck.',
          reasoning:
            'One week of profiling (pg_stat_statements, APM traces, synthetic load testing) isolates exact choke points. Extracting only the proven async job queue typically resolves 90% of CPU spikes for 10% of the effort.',
          risks: ['Fixing the wrong bottleneck if teams optimize without baseline telemetry'],
          opportunities: ['Load-test numbers turn architectural debates into objective capacity math'],
        },
        {
          id: 'economist',
          name: 'The Economist',
          role: 'Capital Allocator',
          personality: 'Balances engineering payroll cost against vertical scaling cost.',
          position: 'Oppose',
          confidence: 83,
          main_argument:
            'Paying 2x–3x cloud vertical scaling and offloading PDF jobs to a queue costs pennies compared to burning 6 months of a 9-engineer payroll on migration overhead.',
          reasoning:
            'At 80k MAU (even at 240k MAU after 3x growth), modern Postgres instances and horizontal app replicas handle traffic effortlessly. Every engineer-month spent maintaining Kubernetes and RPC contracts is a month not compounding revenue.',
          risks: ['Massive hidden opportunity cost in stalled product velocity'],
          opportunities: ['Vertical/replica headroom buys 12–18 months of runway cheaply'],
        },
        {
          id: 'strategist',
          name: 'The Strategist',
          role: 'Systems Tactician',
          personality: 'Sequences changes to eliminate the acute risk while preserving future options.',
          position: 'Oppose',
          confidence: 82,
          main_argument:
            'Enforce a modular monolith today and peel off only the single async reporting worker — defer full microservices until team size exceeds 30+ engineers.',
          reasoning:
            'This directly protects the 14-week launch, keeps delivery fast, and establishes clean internal module interfaces so future extraction remains easy if organizational scale ever justifies it.',
          risks: ['Allowing tight database coupling to worsen across teams if boundaries stay informal'],
          opportunities: ['Maximum uptime reliability going into the highest-visibility campaign yet'],
        },
      ],
      debate: [
        {
          id: 'm1',
          order: 1,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'critic',
          agent_name: 'The Critic',
          relation: 'opening',
          argument:
            'With 9 engineers and zero SREs, moving to microservices 14 weeks before a major traffic push is textbook self-sabotage. You will trade one predictable CPU spike for ten unpredictable network outages.',
          key_point: 'Distributed complexity breaks small teams under launch deadlines.',
        },
        {
          id: 'm2',
          order: 2,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'scientist',
          agent_name: 'The Scientist',
          relation: 'agree',
          target_turn_id: 'm1',
          target_agent_id: 'critic',
          target_excerpt: 'one predictable CPU spike',
          argument:
            'Before carving up repositories, benchmark the actual monolith at 5x traffic. Nine times out of ten, slow queries, synchronous PDF generation, or missing read replicas explain the entire pain curve.',
          key_point: 'Benchmark 5x traffic before modifying architecture.',
        },
        {
          id: 'm3',
          order: 3,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'optimist',
          agent_name: 'The Optimist',
          relation: 'nuance',
          target_turn_id: 'm1',
          target_agent_id: 'critic',
          target_excerpt: 'moving to microservices 14 weeks before a major traffic push',
          argument:
            'Nobody should rewrite the whole app now. Still, extracting just the noisy reporting/PDF worker into an isolated async service gives the team real scaling independence without blowing up the roadmap.',
          key_point: 'Extract only the noisy async worker, not the entire monolith.',
        },
        {
          id: 'm4',
          order: 4,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'economist',
          agent_name: 'The Economist',
          relation: 'build_on',
          target_turn_id: 'm3',
          target_agent_id: 'optimist',
          target_excerpt: 'extracting just the noisy reporting/PDF worker',
          argument:
            'That hybrid clears the ROI bar. Running a separate worker pool on the same codebase costs almost nothing in developer ergonomics while saving months of payroll versus multi-repo microservices.',
          key_point: 'Shared codebase + separate worker pool delivers 90% of the benefit.',
        },
        {
          id: 'm5',
          order: 5,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'strategist',
          agent_name: 'The Strategist',
          relation: 'agree',
          target_turn_id: 'm4',
          target_agent_id: 'economist',
          target_excerpt: 'Shared codebase + separate worker pool',
          argument:
            'That is the winning sequence: Week 1–2 load test & tune Postgres; Week 3–5 isolate reporting onto a dedicated async worker queue; defer true microservices until Conway’s Law forces independent team ownership.',
          shift_note: 'Council converged on Modular Monolith + Async Worker Pool.',
          key_point: 'Defer microservices until organizational scale demands it.',
        },
      ],
      verdict: {
        recommendation:
          'Do NOT migrate to microservices. Load-test the monolith, optimize bottlenecks, and isolate only the PDF/analytics module as an async worker pool sharing your existing codebase.',
        decision_label: 'Do Not Migrate',
        overall_confidence: 86,
        summary:
          'The Council strongly advises against a full microservices migration before the 14-week traffic push. A 9-engineer team with no SRE capacity can achieve 3x–5x reliability far faster and cheaper through profiling, database tuning, and isolating the heavy reporting module onto separate worker infrastructure.',
        risks: [
          {
            title: 'Missed Campaign Window',
            description: 'Migration overhead almost certainly derails roadmap delivery inside 14 weeks.',
            severity: 'high',
            owner_agent: 'critic',
          },
          {
            title: 'Operational Tax Without SREs',
            description: 'Distributed debugging, retries, and CI/CD sprawl slow every single engineer.',
            severity: 'high',
            owner_agent: 'economist',
          },
        ],
        opportunities: [
          {
            title: '10x Cheaper Headroom via Worker Isolation',
            description: 'Moving PDF/analytics jobs to a dedicated queue removes spike contagion fast.',
            severity: 'high',
            owner_agent: 'optimist',
          },
          {
            title: 'Evidence-Based Capacity Plan',
            description: '5x synthetic load tests give hard confidence metrics before launch day.',
            severity: 'medium',
            owner_agent: 'scientist',
          },
        ],
        next_steps: [
          {
            step: 1,
            title: 'Run 5x Synthetic Load Tests',
            detail: 'Profile endpoints, Postgres locks, and memory saturation under simulated campaign spikes.',
            timeframe: 'Week 1–2',
            priority: 'high',
          },
          {
            step: 2,
            title: 'Extract Reporting to Dedicated Worker Pool',
            detail: 'Keep one Django repo, deploy PDF/analytics tasks onto separate autoscaled queue workers.',
            timeframe: 'Week 3–5',
            priority: 'high',
          },
          {
            step: 3,
            title: 'Add Read Replicas & Query Indexing',
            detail: 'Eliminate top 10 slow queries and offload heavy analytics reads from primary Postgres.',
            timeframe: 'Week 6–7',
            priority: 'medium',
          },
        ],
        disagreements: [
          {
            topic: 'Separate worker pool vs. standalone service boundary',
            agents: ['optimist', 'critic'],
            summary:
              'Optimist favors carving a clean separate service seam immediately; Critic warns even one extra deployable adds friction without SRE ownership.',
            resolution_note: 'Compromised on a separate worker pool deployed from the same repository.',
          },
        ],
      },
    },
  },
  {
    id: 'ai-startup-job',
    title: 'Join a Seed-Stage AI Startup',
    category: 'Career',
    shortLabel: 'Career Move',
    request: {
      decision: 'Should I leave my stable senior engineering job to join a 12-person seed-stage AI startup?',
      context:
        'Current role pays well with predictable hours and vested RSUs. The startup offers a 22% cash pay cut, 0.45% equity over 4 years, Founding Engineer scope, and 18 months of runway.',
      constraints: [
        '14 months personal emergency savings',
        '22% base salary reduction',
        '0.45% equity (4-yr vest, 1-yr cliff)',
        'High learning velocity goal',
      ],
    },
    response: {
      session_id: 'demo-career-003',
      status: 'demo',
      agents: [
        {
          id: 'optimist',
          name: 'The Optimist',
          role: 'Upside Architect',
          personality: 'Weights accelerated skill compounding and founding-level scope.',
          position: 'Support',
          confidence: 79,
          main_argument:
            'With 14 months of savings and 18 months of startup runway, this is a rare career accelerator — even if the equity goes to zero, Founding Engineer AI experience elevates your market value.',
          reasoning:
            'Small teams compress 3 years of ownership into 12 months: architecture, customer discovery, hiring, and shipping real AI systems end to end.',
          risks: ['Equity illiquidity or dilution across follow-on rounds'],
          opportunities: [
            'High-velocity AI product leadership credentials',
            'Meaningful upside if the startup hits Series A/B breakout traction',
          ],
        },
        {
          id: 'critic',
          name: 'The Critic',
          role: 'Red-Team Sentinel',
          personality: 'Audits equity math, founder quality, and hidden burnout costs.',
          position: 'Oppose',
          confidence: 66,
          main_argument:
            'Taking a 22% cash cut for 0.45% illiquid equity only pays off if retention, distribution moat, and founder execution are demonstrably top-decile — otherwise you subsidize someone else’s experiment.',
          reasoning:
            'In AI right now, wrapper startups face ruthless commoditization every quarter. Check customer churn and net revenue retention before treating equity as real compensation.',
          risks: [
            '18-month runway vanishes quickly if enterprise sales stall',
            'High stress and long hours eroding sustainability',
          ],
          opportunities: ['Negotiating stronger equity or milestone-based pay restoration protects downside'],
        },
        {
          id: 'scientist',
          name: 'The Scientist',
          role: 'Empirical Analyst',
          personality: 'Evaluates objective company traction signals before signing.',
          position: 'Neutral',
          confidence: 75,
          main_argument:
            'Treat this decision as due diligence: verify 3 falsifiable health metrics (revenue growth, customer retention, technical moat) before accepting or declining.',
          reasoning:
            'Request a candid deep-dive session with the founders covering last 6 months of MRR growth, top-3 churn reasons, and how they evaluate model defensibility.',
          risks: ['Deciding on founder charisma rather than retention data'],
          opportunities: ['A paid trial week or working session surfaces real team culture fast'],
        },
        {
          id: 'economist',
          name: 'The Economist',
          role: 'Capital Allocator',
          personality: 'Prices expected value of equity vs foregone guaranteed cash.',
          position: 'Neutral',
          confidence: 72,
          main_argument:
            'At seed-stage survival odds, a 22% guaranteed cash cut requires either a higher equity stake (0.75%–1.0%+) or a clear Series-A cash bump trigger to be risk-adjusted neutral.',
          reasoning:
            'Include the lost compounding on your annual cash delta plus vesting cliff risk. Model three scenarios (zero, modest acquisition, breakout) rather than anchoring to paper valuation.',
          risks: ['Under-compensated downside risk during the first 12-month cliff'],
          opportunities: ['Asking for 0.8% or a cash step-up at Series A materially improves EV'],
        },
        {
          id: 'strategist',
          name: 'The Strategist',
          role: 'Systems Tactician',
          personality: 'Maximizes optionality and career narrative leverage.',
          position: 'Support',
          confidence: 74,
          main_argument:
            'Join ONLY after passing due diligence and negotiating better terms — your 14-month savings cushion gives you leverage to walk away if transparency is lacking.',
          reasoning:
            'Because you already have strong seniority and savings, you hold real bargaining power. Use it to lock in technical ownership, better upside, and transparent board metrics.',
          risks: ['Accepting first offer without clarifying role scope or equity terms'],
          opportunities: ['Positions you directly at the frontier of production AI engineering'],
        },
      ],
      debate: [
        {
          id: 'c1',
          order: 1,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'optimist',
          agent_name: 'The Optimist',
          relation: 'opening',
          argument:
            'Fourteen months of savings buys rare freedom to bet on high-velocity learning. Even without a massive exit, 18 months shipping production AI systems as a Founding Engineer compounds your long-term earning power.',
          key_point: 'Career capital compounds even if equity fails.',
        },
        {
          id: 'c2',
          order: 2,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'economist',
          agent_name: 'The Economist',
          relation: 'challenge',
          target_turn_id: 'c1',
          target_agent_id: 'optimist',
          target_excerpt: '18 months shipping production AI systems',
          argument:
            'Career capital is real, yet the offer still underprices your cash sacrifice: 22% less base pay for 0.45% equity is lean for a 12-person seed team. Push for 0.75%–1.0% or a guaranteed salary reset at Series A.',
          key_point: '0.45% equity is lean against a 22% salary cut.',
        },
        {
          id: 'c3',
          order: 3,
          round: 1,
          round_title: 'Opening Positions',
          agent_id: 'scientist',
          agent_name: 'The Scientist',
          relation: 'opening',
          argument:
            'We are debating compensation before checking product reality. Ask directly for month-over-month retention, gross margins after inference costs, and runway math — transparent founders welcome serious questions.',
          key_point: 'Audit retention, inference margins, and runway before signing.',
        },
        {
          id: 'c4',
          order: 4,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'critic',
          agent_name: 'The Critic',
          relation: 'agree',
          target_turn_id: 'c3',
          target_agent_id: 'scientist',
          target_excerpt: 'transparent founders welcome serious questions',
          argument:
            'If founders dodge margin or retention questions, treat that evasiveness as an immediate red flag. In AI markets, low gross margins and novelty churn wipe out 18 months of runway faster than people expect.',
          key_point: 'Evasive founder answers on retention are a walk-away signal.',
        },
        {
          id: 'c5',
          order: 5,
          round: 2,
          round_title: 'Cross-Examination & Rebuttals',
          agent_id: 'strategist',
          agent_name: 'The Strategist',
          relation: 'build_on',
          target_turn_id: 'c2',
          target_agent_id: 'economist',
          target_excerpt: 'Push for 0.75%–1.0% or a guaranteed salary reset',
          argument:
            'Combine both checks into your negotiation move: request a technical working session + metrics review, then counter for higher equity or a Series-A cash trigger. Accept only if both transparency and upside pass.',
          key_point: 'Pair diligence gates with an equity/salary counter-offer.',
        },
      ],
      verdict: {
        recommendation:
          'Negotiate and verify before accepting: proceed if founders share healthy retention/margin metrics AND improve either equity toward 0.75%+ or add a Series-A pay restoration trigger.',
        decision_label: 'Verify & Negotiate',
        overall_confidence: 73,
        summary:
          'The upside in learning velocity and scope is compelling given your 14-month personal safety net, but the current 22% pay cut paired with 0.45% equity tilts risk unfairly toward you. Use targeted due diligence and a structured counter-offer to rebalance the bet.',
        risks: [
          {
            title: 'AI Wrapper Commoditization',
            description: 'Thin defensibility or high inference costs can crush margins before Series A.',
            severity: 'high',
            owner_agent: 'critic',
          },
          {
            title: 'Lean Equity-for-Cash Swap',
            description: 'Taking a 22% salary cut for 0.45% equity underprices first-year cliff risk.',
            severity: 'medium',
            owner_agent: 'economist',
          },
        ],
        opportunities: [
          {
            title: 'Accelerated Career Capital',
            description: 'Founding Engineer ownership compounds AI system design and leadership credibility.',
            severity: 'high',
            owner_agent: 'optimist',
          },
          {
            title: 'Strong Negotiation Leverage',
            description: 'Savings runway and a stable senior role let you walk away from weak terms.',
            severity: 'medium',
            owner_agent: 'strategist',
          },
        ],
        next_steps: [
          {
            step: 1,
            title: 'Request Metrics Diligence Call',
            detail: 'Review 6-month retention, gross margins after LLM inference, and burn rate.',
            timeframe: 'Days 1–3',
            priority: 'high',
          },
          {
            step: 2,
            title: 'Run a Working Session with Engineers',
            detail: 'Assess code quality, customer obsession, and decision clarity firsthand.',
            timeframe: 'Days 4–7',
            priority: 'high',
          },
          {
            step: 3,
            title: 'Counter on Equity or Cash Step-Up',
            detail: 'Ask for 0.75%–0.90% equity or a written compensation reset trigger upon Series A.',
            timeframe: 'Day 8–10',
            priority: 'medium',
          },
        ],
        disagreements: [
          {
            topic: 'How heavily to price intangible "learning equity"',
            agents: ['optimist', 'economist'],
            summary:
              'Optimist treats Founding Engineer experience as nearly priceless upside; Economist insists cash discounts must still be justified with fair contractual equity.',
            resolution_note: 'Accepted that learning matters, yet still worth negotiating better terms.',
          },
        ],
      },
    },
  },
];

export function buildDemoSession(
  request: DebateRequest,
  preferredScenarioId?: string,
): CouncilSession {
  const exactMatch =
    (preferredScenarioId
      ? DEMO_SCENARIOS.find((s) => s.id === preferredScenarioId)
      : undefined) ??
    DEMO_SCENARIOS.find(
      (s) => s.request.decision.trim().toLowerCase() === request.decision.trim().toLowerCase(),
    );

  if (exactMatch) {
    return {
      request,
      response: exactMatch.response,
      source: 'demo',
      createdAt: new Date().toISOString(),
      demoScenarioId: exactMatch.id,
      isCustomDemoFallback: false,
      elapsedMs: 1450,
    };
  }

  // Transparent simulated fallback when a user submits a custom question while in Demo Mode.
  // Explicitly marked isCustomDemoFallback: true so the UI clearly discloses it is NOT live AI.
  const base = DEMO_SCENARIOS[0].response;
  return {
    request,
    response: {
      ...base,
      session_id: `demo-custom-${Date.now().toString(36)}`,
      status: 'demo',
    },
    source: 'demo',
    createdAt: new Date().toISOString(),
    demoScenarioId: DEMO_SCENARIOS[0].id,
    isCustomDemoFallback: true,
    elapsedMs: 1450,
  };
}
