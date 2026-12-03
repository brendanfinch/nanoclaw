---
name: daily-briefing
description: How to build the daily news/social briefing — checking that each source lane (Reddit, X/Xpoz, web) is up, falling back when one is down, and formatting every item with a concrete next step and the teammate or team to send it to. Use whenever you run or edit a daily briefing, digest, or roundup task.
---

# Daily Briefing

The briefing pulls from several *lanes* (Reddit, X via the Xpoz server, web news). A lane that silently returns nothing looks exactly like "no news today", so lane health is checked and reported every run.

## Step 1 — Check lane health first

1. Read `/workspace/group/logs/lane-status.json`. It's written at the start of every run and lists each MCP server and its status:
   - `connected` — lane is up
   - `needs-auth` — the login/API key expired. The lane will not come back until Brendan re-authenticates it on the Mac mini.
   - `failed` — the server could not start or could not be reached
   - `pending` — still starting; try one of its tools before treating it as down
2. Cross-check against your own tool list: if no `mcp__reddit__*` (or `mcp__xpoz__*`) tools exist, that lane is down whatever the file says.
3. If a lane's tool calls error out (401, 403, 429, timeout), treat it as down for this run. Retry once at most.

## Step 2 — Use the fallback for any lane that is down

Never skip a lane quietly. Use its fallback, and keep going even if the fallback also fails.

*Reddit fallback* — Reddit's public JSON needs no login. Always send a User-Agent:

```bash
curl -s -A "finchbot-briefing/1.0" "https://www.reddit.com/r/ScienceTeachers/top.json?t=day&limit=10" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const {data:p} of JSON.parse(s).data.children)console.log(p.score+"\t"+p.title+"\thttps://reddit.com"+p.permalink)})'
```

Check the same subreddits the briefing normally covers (r/ScienceTeachers, r/Teachers, r/edtech, r/education unless the task says otherwise). If JSON is blocked, try the RSS feed: `https://www.reddit.com/r/<sub>/top/.rss?t=day`.

*X fallback* — X has no free API and blocks logged-out browsing, so use web search: `WebSearch` with queries like `site:x.com "science teachers" <topic>` restricted to the last day, plus searches for the accounts or keywords the briefing normally tracks. Results will be thinner. Say so.

*Web/news fallback* — `WebSearch` then `WebFetch` the best 2–3 results.

## Step 3 — Format every item with a next step and an owner

Each item in the briefing follows this shape (Slack formatting: single *asterisks* for bold, _underscores_ for italic, • bullets, plain URLs, no markdown headings or [text](url) links):

```
*<Headline in plain words>* — <source lane>
<One or two sentences: what happened and why it matters to Inner Orbit / K-12 science teachers.>
• *Try this:* <one concrete action someone could take this week — reply to the thread, test the idea in the product, add it to a newsletter, reach out to the author, etc.>
• *Send to:* <team or person> — <half a sentence on why them>
<URL>
```

Rules for the action and owner:
- The action must be specific and doable in under an hour to start. Bad: "Keep an eye on this." Good: "Reply to the thread asking which simulations they use for phase changes."
- If nothing worth doing comes out of an item, write `*Try this:* Nothing for now — FYI only` and leave out *Send to*. Don't invent busywork.
- Pick the owner from `/workspace/group/team-routing.md`. Name a person when the file lists one for that topic, otherwise name the team. If the file is missing, use the default teams below and add one line at the end of the briefing: "Tip: add a team-routing.md to name specific people."

Default teams when no routing file exists:
- *Product* — feature ideas, bugs, UX complaints, competitor launches
- *Curriculum & Content* — science standards (NGSS), lesson ideas, misconceptions, lab activities
- *Sales & Partnerships* — districts, admins, procurement, funding/grants, RFPs
- *Marketing & Community* — viral teacher posts, trends worth a post or newsletter, influencers
- *Customer Success* — teacher pain points with tools like ours, onboarding or support questions
- *Leadership* — policy, funding, AI-in-schools regulation, big market moves

## Step 4 — Report lane health at the end

End the briefing with one short status line, e.g.:

```
_Lanes: Reddit ✅ · X ⚠️ (Xpoz needs re-login — used web search instead) · Web ✅_
```

If any lane was `needs-auth` or `failed`, say plainly what's needed ("Xpoz login expired — re-authenticate on the Mac mini") so Brendan knows to act.
