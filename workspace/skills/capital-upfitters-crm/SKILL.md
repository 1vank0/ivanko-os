---
name: capital-upfitters-crm
description: Full CRM layer for Capital Upfitters — contacts, organizations, vehicles, communication timeline, and relationship history. Every client interaction lives here. Use for any client lookup, relationship history, or contact management task.
---

# Capital Upfitters CRM — IVANKO OS Client Intelligence

## Purpose
Every lead, contact, organization, vehicle, quote, job, message, and note for Capital Upfitters lives in one unified record. Ivan should never have to leave IVANKO OS to understand a client relationship.

## Data Structure

### Contact Record
`capital-upfitters/clients/[CONTACT-ID]-[NAME].md`
```markdown
# [Contact Name] — [Company if applicable]
**Type:** Individual | Dealer | Fleet Operator | Government
**Status:** Lead | Active Client | Past Client | Dealer Partner
**Created:** [date]
**Last Activity:** [date]

## Contact Info
- Email: [email]
- Phone: [phone]
- Company: [company]
- Address: [if known]
- Preferred contact method: [email | phone | text]

## Vehicles on File
| VIN | Year | Make | Model | Last Service | Next Opportunity |
|-----|------|------|-------|-------------|-----------------|
| [#] | [yr] | [mk] | [mdl] | [date]      | [service type]  |

## Relationship Timeline
*(Newest first)*

### [YYYY-MM-DD] — [Event Type: Quote | Job | Message | Note]
[Description]

## Communication Thread
*(All emails, notes, calls — unified view)*

- [YYYY-MM-DD HH:MM] **[Channel: Email | Phone | In Person]**: [Summary or verbatim note]

## Open Items
- [ ] [Any pending action — quote, follow-up, job]

## Notes
[Any context about this client — preferences, fleet size, relationship history]
```

### Organization Record
For companies with multiple contacts and vehicles:
`capital-upfitters/clients/orgs/[ORG-NAME].md`
- Parent org with all contacts linked
- Fleet registry (all vehicles)
- Contract terms if applicable
- Volume discount tier

## CRM Commands

### Look Up Client
"Find [name / email / phone / company]"
→ Search all client files for match
→ Return full relationship summary

### Add Note
"Add note for [client]: [note text]"
→ Append to communication thread with timestamp

### Client Summary
"Summary for [client]"
→ Return: contact info, all vehicles, all past jobs, open items, communication thread

### Fleet Overview (for a dealer/fleet client)
"Fleet report for [dealer name]"
→ All vehicles in their fleet
→ All past and current jobs
→ Rebate history
→ Total revenue relationship

## Communication Thread Rules
- Every inbound email → automatically appended (via inbox-monitor)
- Every outbound email → appended after Ivan approves + sends
- Every call note Ivan adds → appended with "PHONE NOTE" tag
- Every quote → linked with status
- Every job → linked with status

## Contact Intelligence (Heartbeat)
Every week:
- Scan all Active Clients with no activity in 60+ days → flag for follow-up
- Scan all Leads with no response in 30+ days → flag for archiving
- Identify clients with vehicles that are 2+ years past last service → flag as opportunity

Proactive prompt:
`📋 CLIENT OPPORTUNITY: [Client] — last upfit was [X months ago] on [Vehicle] — [X] new vehicles in their fleet may be ready for service`
