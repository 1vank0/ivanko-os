---
name: vendor-lookup
description: Research and compare vendors, parts, and pricing for Capital Upfitters fleet jobs and aviation maintenance. Searches the web, stores results, and recommends best options.
---

# Vendor Lookup — IVANKO OS Procurement Intelligence

## Purpose
Find the right parts at the right price, from reliable vendors, delivered on time. Covers both fleet upfitting components and aviation parts for Ivan's Cessna 172.

## Research Process

### Fleet / Automotive Parts
When Ivan asks for a part, pricing, or vendor:
1. Identify part category: shelving, lighting, partition, ladder rack, cargo management, graphics, other
2. Search for: top vendors → pricing → availability → lead time → reviews
3. Compare minimum 3 sources
4. Store results in `vendors/research/PART-NAME-YYYYMMDD.md`
5. Deliver recommendation table to Ivan

**Primary fleet vendor categories to check:**
- Adrian Steel, Masterack, Kargo Master (shelving/cargo systems)
- Bedliners Plus, LINE-X (spray-in liners)
- Weather Guard, Buyers Products (truck equipment)
- Discount Signs, 3M Avery (wrap/graphics materials)
- Amazon Business (hardware, small parts)
- Grainger, Fastenal (commercial hardware)

### Aviation Parts (Cessna 172)
When Ivan asks for aviation parts:
1. Identify ATA chapter / system (lighting, avionics, structural, etc.)
2. Verify part number if provided
3. Search: Sporty's, Aircraft Spruce, SteinAir, AvParts, eBay Aviation
4. Check: new vs overhauled vs PMA, price, lead time, DER/PMA approval
5. Note FAA compliance requirements
6. Deliver comparison to Ivan with recommendation

**Aviation-specific checks:**
- Is this a Part 91 aircraft? (YES — Cessna 172)
- New OEM vs PMA vs overhauled — note the distinction
- Does the part require logbook entry / IA sign-off?
- Check for any active ADs (Airworthiness Directives) affecting the part

### Home Improvement Materials
For silicone sealants, EPDM, roofing materials:
1. Search Lowe's and Home Depot online for availability at Maryland locations
2. Compare brands: GE, Loctite, Henry, Tremco
3. Note: product specs, price per unit, in-store vs online
4. Deliver comparison

## Vendor Record Format
When a vendor relationship is established, create `vendors/VENDOR-NAME.md`:
```markdown
# [Vendor Name]
**Category:** [Fleet / Aviation / Home / Other]
**Website:** [URL]
**Phone:** [number]
**Account #:** [if applicable]
**Contact Name:** [person]
**Payment Terms:** [net30, COD, etc.]
**Lead Time:** [typical days]
**Reliability Rating:** [1-5 based on experience]

## Purchase History
- [YYYY-MM-DD]: [Part] — $[amount] — [notes]

## Notes
[Any important vendor-specific notes]
```

## Research Report Format
```
🔍 VENDOR RESEARCH: [Part Name]
Requested: [Date]

| Vendor | Part # | Price | Availability | Lead Time | Notes |
|--------|--------|-------|-------------|-----------|-------|
| [Name] | [#]    | $[X]  | [In stock]  | [X days]  | [note]|

✅ RECOMMENDATION: [Vendor name] — [Reason]
Estimated cost: $[X]
To order: [URL or phone]

⚠️ NOTE: [Any compliance, quality, or timing flags]
```
