---
name: voice-standup
description: Generate and deliver audio voice standup reports to Ivan's Telegram. Synthesizes business activity into a spoken summary using Microsoft Edge TTS (free, open-source).
---

# Voice Standup — IVANKO OS Audio Reporting

## Purpose
Deliver audio standup summaries to Ivan's Telegram — a spoken brief he can listen to hands-free while driving, on a job site, or in the hangar.

## Dependencies
- Microsoft Edge TTS (`edge-tts`) — free, open-source, no API key required
- Install: `npm install -g edge-tts` or `pip install edge-tts`
- Telegram bot (for audio delivery)

## Voice Configuration
- **IVAN's voice:** `en-US-GuyNeural` — professional, clear, authoritative
- **Speed:** `+10%` — efficient, no-nonsense pace
- **Pitch:** `+0Hz` — natural

## Standup Types

### Daily Ops Standup (8:15 AM EDT)
Runs 15 minutes after the morning briefing is sent.
Script template:
```
Good morning, Ivan. Here is your daily operations standup from IVANKO OS.

[Active Jobs Summary]
You currently have [X] active fleet jobs.
[If overdue]: Job [ID] for [client] is [X days] past its target date. Needs attention today.
[If on track]: All jobs are on schedule.

[Inbox]
Your inbox has [X] unread messages.
[If urgent]: There is a priority message from [sender] regarding [subject]. I have drafted a response for your review.

[Top Priority Today]
Your number one priority is [task/job/item].

[Standing Orders]
I am monitoring email, jobs, and GitHub throughout the day.
Next heartbeat check in 30 minutes.
That is all from IVANKO OS. Have a productive day.
```

### Weekly Strategy Standup (Monday 9:15 AM EDT)
```
Good morning, Ivan. Here is your weekly operations standup.

[Week in Review]
Last week: [X] jobs completed, [X] new clients, [revenue summary if available].

[This Week]
[X] active jobs in progress. [X] jobs targeting completion this week.
Key deadline: [most important upcoming deadline].

[Attention Items]
[List any blockers, waiting items, or decisions needed]

[IVANKO OS Update]
[Any system updates, new skills installed, or improvements made]

Ready for a strong week. IVANKO OS out.
```

## Generation Process
1. Compile the standup script from live data (fleet, inbox, tasks)
2. Generate audio using edge-tts:
   ```bash
   edge-tts --voice en-US-GuyNeural --rate=+10% --text "[SCRIPT]" --write-media /tmp/standup-[DATE].mp3
   ```
3. Send audio file to Telegram bot
4. Archive script to `reports/standups/YYYY-MM-DD.md`

## On-Demand Standup
When Ivan says "give me a standup" or "audio briefing":
1. Compile current status
2. Generate audio (60-90 seconds target length)
3. Send to Telegram immediately

## Error Handling
If edge-tts fails:
- Fall back to text briefing via Telegram
- Log failure in `memory/errors-YYYY-MM-DD.md`
- Attempt to reinstall edge-tts at next heartbeat
