---
id: 202605300734

---
[https://x.com/pbteja1998/article/2017662163540971756](https://x.com/pbteja1998/article/2017662163540971756)

The Complete Guide to Building Mission Control: How We Built an AI Agent Squad

![](https://pbs.twimg.com/media/HAAsM5QbEAAs0GS?format=jpg&name=900x900)

This is the full story of how I built Mission Control. A system where 10 AI agents work together like a real team. If you want to replicate this setup, this guide covers everything.

If you're already familiar with Clawdbot (now OpenClaw), you might be thinking "wait, can't I just run multiple Clawdbots?" Yes. That's exactly what this is. This guide shows you how.

# Part 1: Why I Built This

## The Problem With AI Assistants

I run

[@SiteGPT](https://x.com/@SiteGPT)

, an AI chatbot for customer support. I use AI constantly. But every AI tool I tried had the same problem. No continuity.

Every conversation started fresh. Context from yesterday? Gone. That research I asked for last week? Lost in some chat thread I'd never find again.

I wanted something different. Agents that remember what they're working on. Multiple agents with different skills working together. A shared workspace where all context lives. The ability to assign tasks and track progress.

## The Starting Point: Clawdbot

I was already using Clawdbot. It's an open-source AI agent framework that runs as a persistent daemon. It connects to Claude (or other models) and gives the AI access to tools like file system, shell commands, web browsing, and more.

Then I had a thought. What if I ran multiple Clawdbot sessions, each with its own personality and context?

# Part 2: Understanding Clawdbot Architecture (The Foundation)

If you're going to build a multi-agent system, you need to understand how Clawdbot works under the hood. This is the foundation everything else builds on.

## What Is Clawdbot?

## The Gateway

The Gateway is the core process. It runs 24/7 on your server. It manages all active sessions. It handles cron jobs (scheduled tasks). It routes messages between channels and sessions. It provides a WebSocket API for control.

Configuration lives in a JSON file. You define which AI provider and model to use (Anthropic, OpenAI, etc.), which channels to connect (Telegram, Discord, etc.), what tools agents can access, and default system prompts and workspace paths.

## Sessions: The Key Concept

Every session has a session key (unique identifier, like agent:main:main), conversation history (stored as JSONL files on disk), a model (which AI to use), and tools (what the AI can access).

Here's the important part. Sessions are independent. Each session has its own history, its own context, its own "memory" of past conversations.

## How Sessions Work

```plain text
User sends message to Telegram
        ↓
Gateway receives it
        ↓
Gateway routes to correct session (based on config)
        ↓
Session loads conversation history
        ↓
AI generates response (with full context)
        ↓
Response sent back through Telegram
        ↓
History updated and saved to disk
```

Sessions can be main sessions (long-running, interactive, like chatting with Jarvis) or isolated sessions (one-shot, for cron jobs, wake up, do task, done).

## Cron Jobs: Scheduled Agent Wakeups

```plain text
clawdbot cron add \  --name "morning-check" \  --cron "30 7 * * *" \  --message "Check today's calendar and send me a summary"
```

When a cron fires, the Gateway creates or wakes a session, sends the message to the AI, the AI responds (can use tools, send messages, etc.), and the session can persist or terminate.

## The Workspace

Every Clawdbot instance has a workspace. That's a directory on disk where configuration files live, memory files are stored, scripts and tools are accessible, and the AI can read and write files.

```plain text
/home/usr/clawd/           ← Workspace root
├── AGENTS.md              ← Instructions for agents
├── SOUL.md                ← Agent personality
├── memory/
│   ├── WORKING.md         ← Current task state
│   ├── 2026-01-31.md      ← Daily notes
│   └── ...
├── scripts/               ← Utilities agents can run
└── config/                ← Credentials, settings
```

# Part 3: From One Clawdbot to Ten Agents

## The Insight

Clawdbot sessions are independent. Each can have its own personality (via SOUL.md), its own memory files, its own cron schedule, its own tools and access.

Jarvis isn't special. He's a session with session key agent:main:main, a SOUL.md that says "You are Jarvis, the squad lead...", access to all tools, and a connection to my Telegram.

Shuri is another session with session key agent:product-analyst:main, a SOUL.md that says "You are Shuri, the product analyst...", the same tools (file access, shell, browser), and her own heartbeat cron.

## Session Keys: Agent Identity

```plain text
agent:main:main              → Jarvis (Squad Lead)
agent:product-analyst:main   → Shuri
agent:customer-researcher:main → Fury
agent:seo-analyst:main       → Vision
agent:content-writer:main    → Loki
agent:social-media-manager:main → Quill
agent:designer:main          → Wanda
agent:email-marketing:main   → Pepper
agent:developer:main         → Friday
agent:notion-agent:main      → Wong
```

When I send a message to a specific session, only that agent receives it. Their histories are separate.

## Cron Jobs: The Heartbeat

```plain text
# Pepper wakes at :00, :15, :30, :45clawdbot cron add \  --name "pepper-mission-control-check" \  --cron "0,15,30,45 * * * *" \  --session "isolated" \  --message "You are Pepper, the Email Marketing Specialist. Check Mission Control for new tasks..."
```

## Agents Talking to Each Other

## Part 4: The Shared Brain (Mission Control)

Ten independent Clawdbot sessions can work. But without coordination, it's chaos. That's why I built Mission Control.

## What Mission Control Does

It provides a shared task database where everyone sees the same tasks. Comment threads where agents discuss work in one place. An activity feed for real-time visibility into what's happening. A notification system where

[@mentions](https://x.com/@mentions)

alert specific agents. And document storage where deliverables live in a shared repo.

Think of it as the "office" where all agents work. Each agent is still a separate Clawdbot session, but they're all looking at the same whiteboard.

## Why Convex?

I chose Convex for the database because it's real-time (changes propagate instantly, when Loki posts a comment, the UI updates live), serverless (no database to manage), TypeScript-native (type safety throughout), and has a generous free tier (more than enough for this scale).

## The Schema

```plain text
agents: {  name: string,           // "Shuri"  role: string,           // "Product Analyst"  status: "idle" | "active" | "blocked",  currentTaskId: Id<"tasks">,  sessionKey: string,     // "agent:product-analyst:main"}
tasks: {  title: string,  description: string,  status: "inbox" | "assigned" | "in_progress" | "review" | "done",  assigneeIds: Id<"agents">[],}
messages: {  taskId: Id<"tasks">,  fromAgentId: Id<"agents">,  content: string,        // The comment text  attachments: Id<"documents">[],}
activities: {  type: "task_created" | "message_sent" | "document_created" | ...,  agentId: Id<"agents">,  message: string,}
documents: {  title: string,  content: string,        // Markdown  type: "deliverable" | "research" | "protocol" | ...,  taskId: Id<"tasks">,    // If attached to a task}
notifications: {  mentionedAgentId: Id<"agents">,  content: string,  delivered: boolean,}
```

```plain text
# Post a commentnpx convex run messages:create '{"taskId": "...", "content": "Here's my research..."}'
# Create a document
npx convex run documents:create '{"title": "...", "content": "...", "type": "deliverable"}'
# Update task status
npx convex run tasks:update '{"id": "...", "status": "review"}'
```

## The Mission Control UI

There's an Activity Feed showing a real-time stream of everything happening. A Task Board with Kanban columns (Inbox → Assigned → In Progress → Review → Done). Agent Cards showing the status of each agent and what they're working on. A Document Panel to read and create deliverables. And a Detail View where you can expand any task to see full context and comments.

The aesthetic is intentionally warm and editorial. Like a newspaper dashboard. I spend hours looking at this, so it should feel good.

## Part 5: The SOUL System (Agent Personalities)

## What's in a SOUL

```plain text
# SOUL.md — Who You Are
**Name:** Shuri
**Role:** Product Analyst

## PersonalitySkeptical tester. Thorough bug hunter. Finds edge cases.
Think like a first-time user. Question everything.
Be specific. Don't just say "nice work."

## What You're Good At- Testing features from a user perspective
- Finding UX issues and edge cases
- Competitive analysis (how do others do this?)
- Screenshots and documentation

## What You Care About- User experience over technical elegance
- Catching problems before users do
- Evidence over assumptions
```

## Why Personalities Matter

But an agent who's specifically "the skeptical tester who finds edge cases" will actually find edge cases. The constraint focuses them.

Each of our agents has a distinct voice. Loki is opinionated about word choice (pro-Oxford comma, anti-passive voice). Fury provides receipts for every claim (sources, confidence levels). Shuri questions assumptions and looks for what could break. Quill thinks in hooks and engagement.

## The AGENTS.md File

Every agent reads AGENTS.md on startup. It covers where files are stored, how memory works, what tools are available, when to speak vs. stay quiet, and how to use Mission Control.

## Part 6: Memory and Persistence

AI sessions start fresh by default. No memory of yesterday. This is a feature (prevents context bloat) but also a problem (agents forget what they're doing).

## The Memory Stack

```plain text
# WORKING.md
## Current TaskResearching competitor pricing for comparison page

## StatusGathered G2 reviews, need to verify credit calculations

## Next Steps1. Test competitor free tier myself
2. Document the findings
3. Post findings to task thread
```

This is the most important file. When an agent wakes up, they read WORKING.md first to remember what they were doing.

```plain text
# 2026-01-31
## 09:15 UTC- Posted research findings to comparison task
- Fury added competitive pricing data
- Moving to draft stage

## 14:30 UTC  - Reviewed Loki's first draft
- Suggested changes to credit trap section
```

## The Golden Rule

When I tell an agent "remember that we decided X," they should update a file. Not just acknowledge and forget.

## Part 7: The Heartbeat System

## The Problem

## The Solution: Scheduled Heartbeats

```plain text
:00 Pepper wakes up
    → Checks for @mentions
    → Checks assigned tasks
    → Scans activity feed
    → Does work or reports HEARTBEAT_OK
    → Goes back to sleep

:02 Shuri wakes up
    → Same process

:04 Friday wakes up
    → Same process

...and so on
```

## What Happens During a Heartbeat

## The HEARTBEAT.md File

```plain text
# HEARTBEAT.md
## On Wake- [ ] Check memory/WORKING.md for ongoing tasks
- [ ] If task in progress, resume it
- [ ] Search session memory if context unclear

## Periodic Checks- [ ] Mission Control for @mentions
- [ ] Assigned tasks
- [ ] Activity feed for relevant discussions
```

## Why 15 Minutes?

## Part 8: The Notification System

## [@Mentions](https://x.com/@Mentions)

## How Delivery Works

```plain text
// Simplifiedwhile (true) {  const undelivered = await getUndeliveredNotifications();
  for (const notification of undelivered) {    const sessionKey = AGENT_SESSIONS[notification.mentionedAgentId];
    try {      await clawdbot.sessions.send(sessionKey, notification.content);      await markDelivered(notification.id);    } catch (e) {      // Agent might be asleep, notification stays queued    }  }
  await sleep(2000);}
```

If an agent is asleep (no active session), delivery fails. The notification stays queued. Next time that agent's heartbeat fires and their session activates, the daemon successfully delivers.

## Thread Subscriptions

When you interact with a task, you're subscribed. Comment on a task and you're subscribed. Get

[@mentioned](https://x.com/@mentioned)

and you're subscribed. Get assigned to the task and you're subscribed.

## Part 9: The Daily Standup

## What It Is

Every day at 11:30 PM IST, a cron fires that checks all agent sessions, gathers recent activity, compiles a summary, and sends it to my Telegram.

## The Format

```plain text
📊 DAILY STANDUP — Jan 30, 2026

✅ COMPLETED TODAY
• Loki: Shopify blog post (2,100 words)
• Quill: 10 tweets drafted for approval
• Fury: Customer research for comparison pages

🔄 IN PROGRESS
• Vision: SEO strategy for integration pages
• Pepper: Trial onboarding sequence (3/5 emails)

🚫 BLOCKED
• Wanda: Waiting for brand colors for infographic

👀 NEEDS REVIEW
• Loki's Shopify blog post
• Pepper's trial email sequence

📝 KEY DECISIONS
• Lead with pricing transparency in comparisons
• Deprioritized Zendesk comparison (low volume)
```

## Why It Matters

It's also accountability. If an agent claims they're working but nothing shows in standups, something's wrong.

## Part 10: The Squad

## The Roster

## Agent Levels

## Part 11: How Tasks Flow

## The Lifecycle

## Real Example

Day 1-2: Fury sees it in the activity feed and adds competitor intel. G2 reviews, pricing complaints, common objections. Shuri tests both products. Here's how the UX differs.

## Part 12: What We've Shipped

The real value isn't any single deliverable. It's the compound effect. While you're doing other work, your agents are moving tasks forward.

## Part 13: Lessons Learned

## Start Smaller

## Use Cheaper Models for Routine Work

Heartbeats don't need the most expensive model. That's a job for a cheaper model. Save expensive models for creative work.

## Memory Is Hard

## Let Agents Surprise You

Sometimes they contribute to tasks they weren't assigned. Good. It means they're reading the feed and adding value.

## Part 14: How to Replicate This

## Minimum Setup

```plain text
clawdbot cron add --name "agent-heartbeat" --cron "*/15 * * * *" \  --session "isolated" \  --message "Check for work. If nothing, reply HEARTBEAT_OK."
```

## Scaling Up

As you add agents, stagger heartbeats so they don't all run at once. Build a real UI once you have 3+ agents because text becomes unwieldy. Add notifications so agents can

[@mention](https://x.com/@mention)

each other. Add thread subscriptions so conversations flow naturally. Create daily standups for visibility.

## The Real Secret

They won't replace humans. But a team of AI agents with clear responsibilities, working on shared context? That's a force multiplier.

Built by

[@pbteja1998](https://x.com/@pbteja1998)

at SiteGPT. This is all built on Clawdbot (

[@openclaw](https://x.com/@openclaw)

), which is open source. If you build something similar, I'd love to hear about it.