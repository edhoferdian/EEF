# Choosing a research method

Pick by the **kind of question**, then by what you can afford.

| Question | Method | Needs | Gives you |
|---|---|---|---|
| Why do people behave this way? | in-depth interviews | 5 to 8 people, 30 to 45 minutes | motives, language, context |
| Can people use this? | moderated usability test | 5 people per user type, a prototype or build | where they get stuck and why |
| What do people do in real life? | field or contextual observation | access to the setting | workarounds, environment, interruptions |
| How many people feel or do X? | survey | a defined population, 100+ responses | frequencies; weak on "why" |
| What is happening at scale? | product analytics (`product-tracking-edho-ferdian`) | instrumented events | behaviour counts, funnels |
| Which of two designs works better? | A/B test | enough traffic, one clear metric | a causal answer for one change |
| How is the information organised in people's heads? | card sort or tree test | 15 or more participants | navigation structure |
| What do customers say after they left? | exit or win/loss interviews | recent churned or lost customers | the real reasons |

## Rules of thumb

- Qualitative methods find problems and reasons; quantitative methods measure
  how common they are. Use qualitative first, quantify what matters.
- Five participants per distinct user type usually reveal most of the usability
  problems in one round; run several small rounds instead of one big one.
- If you cannot recruit, choose a **guerrilla alternative** and label its bias:
  hallway test (colleagues outside the team), five-second test, remote
  unmoderated test, support-ticket mining, sales-call recordings.
- Never ask people to predict their future behaviour ("would you use this?").
  Ask what they did last time.

## Usage

| You say | Parameters |
|---|---|
| "metode riset apa yang cocok?" | `question` (required), `budget_days` (default 5), `access_to_users` (`yes`, `limited`, `none`; asked once) |

Example: question "kenapa trial tidak jadi berbayar?", access limited. Choose
exit interviews with five lapsed trial users plus a support-ticket review;
skip the survey (no population yet) and the A/B test (no traffic).
