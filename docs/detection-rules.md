# Detection Rules Guide

This document explains how the Medical Bill Auditor detects issues and how you can customize detection rules.

## Detection Types

### 1. Duplicate Charges

**What it detects:** The same medical service billed multiple times with identical attributes.

**How it works:**
- Compares each line item's code, service date, units, and charge amount
- If multiple items match on all four attributes, flags all but the first as duplicates
- Severity: **HIGH**
- Confidence: **95%**

**Example:**
```
Code: 99214, Date: 2024-01-15, Units: 1, Charge: $185.00
Code: 99214, Date: 2024-01-15, Units: 1, Charge: $185.00  ← Duplicate!
```

**Customization:** None. This rule is hard-coded because duplicates are always errors.

---

### 2. Unbundling

**What it detects:** Services that should be billed together are instead billed separately.

**How it works:**
- Loads bundle groups from `/data/rules/unbundling.json`
- Each bundle defines a set of codes that are often billed together (e.g., E&M + surgery)
- If >1 code from the same bundle appears on a bill, flags all as unbundled
- Severity: **MEDIUM**
- Confidence: **65%**

**Example:**
```json
{
  "id": "surgery-bundle",
  "name": "Surgical Services",
  "codes": ["99214", "20610", "99215"],  // Office visit + Arthrocentesis
  "description": "E&M codes often included in surgical fee",
  "rationale": "Pre-operative evaluation is bundled with the procedure"
}
```

If a bill has both `99214` (office visit) and `20610` (arthrocentesis), both are flagged:
```
99214 - Office visit → UNBUNDLING FLAG
20610 - Arthrocentesis → UNBUNDLING FLAG (should use surgical bundle rate)
```

**Customization:**

Edit `/data/rules/unbundling.json`:
```json
{
  "groups": [
    {
      "id": "my-bundle",
      "name": "My Custom Bundle",
      "codes": ["CODE1", "CODE2", "CODE3"],
      "description": "Services often billed together",
      "rationale": "These should be on one fee schedule"
    }
  ]
}
```

Rules are loaded when you run an audit. Changes to the JSON take effect immediately on the next audit.

---

### 3. Upcoding

**What it detects:** Using a higher-level CPT code than what the service warrants.

**How it works:**
- Loads code families from `/data/rules/families.json`
- Each family defines an ordered list of codes (low complexity → high complexity)
- If the highest-level code is used without supporting context, flags as potential upcoding
- Severity: **MEDIUM**
- Confidence: **60%**

**Example:**
```json
{
  "id": "em-family",
  "name": "Evaluation & Management",
  "orderedCodes": ["99211", "99212", "99213", "99214", "99215"],
  "notes": "Ordered from low to high complexity"
}
```

If code `99215` (highest level, high complexity) is used alone, it's flagged:
```
99215 - Office visit (HIGH complexity) → UPCODING FLAG (verify complexity is documented)
```

But code `99213` (mid-level) is not flagged.

**Customization:**

Edit `/data/rules/families.json`:
```json
{
  "families": [
    {
      "id": "my-family",
      "name": "My Code Family",
      "orderedCodes": ["CODE1", "CODE2", "CODE3", "CODE4"],
      "notes": "Ordered from lowest to highest complexity"
    }
  ]
}
```

Add any codes your healthcare provider commonly uses. The order matters: the last code is considered the "highest level".

---

### 4. Price Outliers

**What it detects:** Services charged at significantly higher rates than fair market benchmarks.

**How it works:**
- Loads reference rates from an uploaded **rate table** (CSV)
- Compares each line item's charge per unit vs. reference median and max
- If charge exceeds max or is >2x median, flags as outlier
- Severity: **HIGH**
- Confidence: **85%**

**Example:**
```
Reference rate for 99214: min=$110, median=$180, max = $250

Your bill charges: $500 for 99214
→ PRICE OUTLIER FLAG (exceeds max by 2x)
→ Est. savings: $320 (difference to median)
```

**Customization:**

Upload a **Rate Table (CSV)** with your own benchmarks:

```csv
code,description,region,minCents,medianCents,maxCents,source
99214,Office visit,National,11000,18000,25000,CMS 2024
70450,Head CT,National,25000,35000,50000,CMS 2024
20610,Arthrocentesis,National,20000,30000,45000,CMS 2024
```

- `code` - CPT or HCPCS code (required)
- `description` - Service name (optional, for reference)
- `region` - Geographic region (optional, not used in matching yet)
- `minCents` - Floor price (in cents)
- `medianCents` - Fair market median (used for comparison)
- `maxCents` - Ceiling price (in cents)
- `source` - Data source (e.g., "CMS 2024", "Workers Comp Board")

Sources:
- **CMS Physician Fee Schedule** - Medicare rates by region
- **Workers' Comp Benchmark** - Medical bill review services publish rates
- **Your Provider Network** - Ask your insurance for contracted rates
- **Patient Records** - Compare across your family's bills

---

## How to Modify Rules

### 1. Edit Unbundling Rules

File: `/data/rules/unbundling.json`

```bash
# Local development
cat /data/rules/unbundling.json
# Edit in your text editor
# Restart the app (changes auto-load on next audit)
```

**Example: Add a custom bundle for orthopedic surgery**
```json
{
  "id": "ortho-surgery",
  "name": "Orthopedic Surgery Bundle",
  "codes": ["99214", "20610", "99291", "99292"],
  "description": "E&M + Joint injection + post-op evaluation",
  "rationale": "These codes are typically included in comprehensive orthopedic surgical packages"
}
```

### 2. Edit Family Rules

File: `/data/rules/families.json`

**Example: Add a custom family for your favorite codes**
```json
{
  "id": "imaging-mri",
  "name": "MRI Imaging Services",
  "orderedCodes": ["70450", "70451", "70452", "70553"],
  "notes": "Ordered by body part complexity"
}
```

### 3. Upload a Custom Rate Table

1. Create a CSV file with your rates (see format above)
2. In the app, go to **Settings** (future: upload UI)
3. Upload the CSV
4. When you audit a bill, select the rate table to use
5. Detection will flag prices against your table

---

## When to Trust Detections

### High Confidence (Act On These)

- **Duplicates (95%)** - Almost certainly an error. Call billing immediately.
- **Price Outliers (85%)** - If you have reliable rate data, these are usually legitimate overcharges.

### Medium Confidence (Verify First)

- **Unbundling (65%)** - Depends on payer and contract. Possible but not certain.
  - Call billing: *"Can you explain why codes X and Y are unbundled?"*
- **Upcoding (60%)** - May be justified by complexity or multiple components.
  - Ask provider: *"Can you clarify the complexity factors supporting code X?"*

---

## Tips for Effective Audits

1. **Gather Rate Data**
   - Request from your insurance: "What are your contracted rates for CPT codes X, Y, Z?"
   - Search CMS Physician Fee Schedule (free, by region)
   - Ask for Explanation of Benefits (EOB) from recent bills

2. **Document Your Rules**
   - When you customize unbundling/family rules, note the source
   - Keep comments in JSON: `"rationale": "Based on CMS guidance and our experience"`

3. **Use Multiple Rate Tables**
   - Different payers have different rates
   - Create separate tables for Medicare, commercial, workers' comp, etc.
   - Run audit multiple times with different tables to compare

4. **Review False Positives**
   - Not all unbundlings are errors
   - Not all "highest-level" codes are upcoding
   - Medical coding is complex; detection rules are heuristics, not gospel

5. **Build a Dispute Script**
   - For each flagged item, the app suggests a "Magic Words" script
   - Use these as templates, not final word-for-word scripts
   - Personalize with your situation

---

## Common Rule Scenarios

### Scenario 1: Your Surgery Bill Has E&M + Procedure

**Issue:** Billed separately when they should be bundled.

**Fix:** Add to `unbundling.json`:
```json
{
  "id": "surgery-bundle",
  "name": "Surgical Services",
  "codes": ["99213", "99214", "20610"],
  "description": "E&M + Procedure unbundled",
  "rationale": "Pre-operative evaluation included in global period"
}
```

**Magic Words:** *"I see E/M code 99214 and procedure code 20610 on the same date. These should be included in the global surgical fee. Can you provide the surgical package rate?"*

---

### Scenario 2: Highest CT Scan Code Ordered Without Support

**Issue:** Most complex CT code billed without documentation of need.

**Fix:** Add to `families.json`:
```json
{
  "id": "head-ct",
  "name": "Head CT Imaging",
  "orderedCodes": ["70450", "70460", "70470"],
  "notes": "Ordered by protocol: basic → with contrast → more detailed"
}
```

**Magic Words:** *"Code 70470 is the most detailed head CT. Can you provide the clinical documentation justifying this level over 70450?"*

---

### Scenario 3: Laboratory Panel Unbundling

**Issue:** Individual tests billed when a panel code should be used.

**Fix:** Add to `unbundling.json`:
```json
{
  "id": "lab-cmp",
  "name": "Comprehensive Metabolic Panel",
  "codes": ["80053", "82000", "82310", "84155"],
  "description": "CMP panel components billed separately",
  "rationale": "Individual components should use panel code 80053"
}
```

---

## Getting Help

- Review `/docs/architecture.md` for technical details
- Check example rules in `/data/rules/` for format
- Consult CMS CPT descriptor for code definitions
- Ask your insurance for their bundling policies
