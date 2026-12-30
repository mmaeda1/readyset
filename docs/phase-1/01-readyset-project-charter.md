# ReadySet | Project charter & business case

[Try ReadySet](https://readyset-maeda.pages.dev/) · [Source code](https://github.com/mmaeda1/readyset) · [Portfolio](https://mmaeda1.github.io/)

**Product owner** Masaki Maeda · **December 29, 2026** · **MVP deployed, charter awaiting review**

This retrospective records the decisions behind the first release and proposes how to evaluate it before expanding.

## The decision before a session

Imagine arriving at a volleyball court with ten minutes to spare and heavy legs. Searching for a warm-up brings up a list of videos. Which one fits the time available, prepares you for volleyball and accounts for how you feel today?

I play several sports and wanted an easier way to make that decision. ReadySet gives recreational athletes, beginners and general fitness enthusiasts one warm-up based on their activity, time and self-reported readiness. The first four activities reflect my own routine. Whether other athletes experience the same frustration is the first assumption to test.

## Why build it?

ReadySet aims to take the guesswork out of warming up. Someone who plays volleyball one day and hikes the next should be able to get a routine that fits each activity without spending part of their warm-up time comparing videos.

The first test is whether athletes can get started faster than they do today and find the plan useful enough to come back for their next session. If they do, the longer-term goal is to help them adapt their preparation as their activities and physical needs change.

**Investment and authority.** Planning began about a week before this review. The first working version took roughly one day. Total effort so far is about 30 hours, including planning and iteration. The initial deployment reported $0 in operating costs. My time is the main investment. As sole owner, I set priorities, approve releases and decide whether further work is justified. I handled requirements, design, prompting, frontend and backend development, testing, debugging and deployment with AI assistance.

## What shipped and why

| Product decision | Rationale and trade-off |
| --- | --- |
| Offer volleyball, ultimate frisbee, lacrosse and hiking in 5, 10 or 15 minutes | A limited set keeps the form short and gives us 12 activity and duration combinations to evaluate. |
| Ask how the user feels and allow a short note | The plan can reflect today's circumstances without requiring an account or stored history. Users must re-enter relevant context each time. |
| Generate one plan with timed drills, a coaching cue and a movement to skip | A single answer reduces the number of choices. The model can vary its response, so relevance needs independent review. |
| Include two instant demos, Copy Plan and New Session | Visitors can explore the format during an outage and take a plan with them. Preset demos cannot validate live personalization. |

The December deployment used vanilla JavaScript on Cloudflare Pages and a Cloudflare Worker calling Llama 3.3 70B through Workers AI. The Worker validates the plan structure before returning it. A valid response can still contain poor exercise choices.

**Boundary.** Readiness is self-reported. ReadySet does not assess medical fitness or establish that a plan prevents injury. Evidence-based exercise selection and review remain priorities for the next iteration. Physical history, age or skill profiles, recovery plans, wearables and subscriptions are outside this release.

## How we will evaluate the MVP

The owner approved these targets after launch. The measurement methods below are proposed. Earlier deployment checks covered live generation across all four activities and demo behavior. No formal benchmark or athlete trial has established the results below.

| Measure | Target | Proposed measurement |
| --- | --- | --- |
| Form completion | Under 30 seconds | Median time from first interaction to submission for first-time testers |
| Generation time | Under 15 seconds | Median time from submission to visible live plan, reporting failures separately |
| Generation reliability | At least 95% | Valid plans displayed divided by valid live requests, including timeouts in the denominator |
| Duration accuracy | 100% | Share of displayed plans whose drill times total the selected duration exactly. Flag any unverifiable total as a failure |
| Sport relevance | At least 90% | Share of reviewed plans with drills that clearly prepare for a named demand of the activity |
| Readiness adaptation | At least 90% | Share of tagged plans with a relevant change in drill choice, intensity or volume compared with a matched baseline |
| Mobile usability | All core flows pass | Test inputs, generation, both demos, error recovery, copy and reset on mobile |
| Operating cost | $0 per month | Review monthly service charges and usage |
| User satisfaction | At least 4/5 | Average post-session rating of how well the plan met the athlete's needs, reported with sample size |

## Next investment decision

One friend responded positively to the concept. I have yet to use it before a session. Demand, ease of use and training outcomes remain open questions.

1. **Test the experience.** Use ReadySet before a real session. Record time to start, confusing instructions and any drills changed or skipped.
2. **Review the output.** Define criteria from sports science sources. Run each of the 12 combinations with no tags, heavy legs and high energy for 36 live requests. Compare the 24 tagged cases with their baselines. Exclude demos and report raw counts alongside percentages.
3. **Decide what to improve.** Address safety concerns before wider testing. If the plans meet the quality targets, invite recreational athletes to compare ReadySet with their usual preparation and ask whether they would use it again. Use those findings to prioritize improvements before adding sports or storing personal history.

**Approval requested** — Confirm the MVP scope and evaluation plan. The next commitment is to test the existing product. Commercialization remains an option for later review.
