# Privacy Policy

**Last Updated:** February 2026

## Summary

Medical Bill Auditor is **privacy-first** by design. Your medical data stays on your machine. We don't collect, store, or transmit any personal information. Period.

---

## What Data We Collect

**None (Really!)**

We don't collect:
- IP addresses
- Browser fingerprints
- Usage analytics
- Crash reports
- Location data
- Device information

---

## What Data Your Application Stores

When you use Medical Bill Auditor, a **local SQLite database** stores:

### Medical Information
- **Bill metadata:** Filename, upload date, file type
- **Line items:** Medical codes (CPT/HCPCS), descriptions, service dates, charge amounts, units
- **Findings:** Detection results and explanations

### Optional Data
- **Rate tables:** If you upload reference pricing data (e.g., CMS rates, insurance contracts)
- **Rules:** Your customized bundling and upcoding rules

### What We DON'T Store
- Your name, address, SSN, insurance information, or medical records
- File contents (PDFs/images are parsed and discarded; only extracted line items are saved)
- Any personally identifiable information (PII)

---

## Where Your Data Lives

### Local Installation (Default)
```
your-machine/
└── medical-bill-auditor/
    └── prisma/
        └── dev.db  ← All your data here (SQLite file)
```

- **Location:** Your hard drive, secured by your OS permissions
- **Ownership:** 100% yours
- **Access:** Only you (via the local app)
- **Backup:** Your responsibility

### Self-Hosted Installation
If you deploy this to your own server:
- Same database model, now accessible over your network/internet
- **Security is YOUR responsibility** - use HTTPS, strong passwords, firewalls
- We provide no cloud hosting. You control the infrastructure.

### Never Sent Anywhere
Your data is **never** sent to:
- Our servers (we have none)
- AWS, Google Cloud, Azure
- OpenAI, Anthropic, or any AI vendor
- Third-party analytics services
- Insurance companies
- Government servers

---

## Deletion & Data Ownership

### Delete Your Data
- One-click delete (in app): Removes a single bill and all findings
- Bulk delete: Delete your entire database by removing `/prisma/dev.db`
- **Once deleted, it's gone** - no recovery (no cloud backup to worry about)

### Own Your Data
- The SQLite database file is yours to back up, move, or delete
- Export all your data as JSON anytime for archiving
- Use a privacy-centric backup tool if needed

---

## No Third-Party Integrations

Medical Bill Auditor has **zero** integrations with:
- Insurance companies
- Healthcare providers
- Billing systems
- Analytics tools
- Marketing platforms

The app works entirely offline (except for optional file upload, which is local).

---

## Open Source & Auditable

The entire codebase is **open source under MIT license**. You can:
- Review every line of code on GitHub
- Verify we don't send data anywhere
- Fork and modify for your own use
- Deploy to your own server

No proprietary data collection. No hidden APIs. Everything is transparent.

---

## Security Best Practices (For You)

While we don't collect data, you should protect it:

### Local Installation
```bash
# Keep your database file secure:
# - Don't share it with untrusted people
# - Don't commit to public git repos (it's in .gitignore)
# - Back up encrypted copies if needed
chmod 600 prisma/dev.db  # Linux/Mac: only you can read it
```

### Self-Hosted Installation
- Use **HTTPS only** (get a free SSL cert from Let's Encrypt)
- Set a **strong password** if you add authentication
- Run behind a **firewall** with restricted IP access
- **Keep updates current** (fix security issues)
- **Don't expose** your database directly to the internet

---

## Data Retention

### Local Installation
- Data persists indefinitely until you delete it
- No automatic expiration or purging
- You control when deletions happen

### Server Logs (If Self-Hosted)
- HTTP logs may contain request data (vary by deployment)
- You should configure logging per your privacy needs
- Medical data should never be logged

---

## HIPAA Considerations

🚨 **Important for HIPAA-Covered Entities (Hospitals, etc.)**

If you're a HIPAA-covered healthcare provider:
- This app is **not** HIPAA-compliant out of the box
- You need a **Business Associate Agreement (BAA)** if using with patient data
- This tool is designed for **patients auditing their own bills**, not for providers/insurance
- Self-host with HTTPS + access controls if handling PHI

👤 **For Patients (Personal Use)**
- Patients can use this freely to audit their own medical bills
- HIPAA does require insurers to release your own data to you
- Using this tool to review your own bill is **not** a HIPAA violation

---

## Regional Compliance

### GDPR (European Users)
- This app doesn't collect personal data, so many GDPR requirements don't apply
- If you upload data with PII, you're responsible for compliance
- Data stays under your control

### CCPA (California Users)
- You have the right to know what data is collected: None (by us)
- You have the right to delete: You own the database, so yes
- You have the right to portability: Export data as JSON

### State Medical Record Laws
- Varies by jurisdiction, but generally patients own their data
- This app helps you manage your own bill data
- Consult local law if publishing findings

---

## Questions?

Since this is a local app with no centralized servers:
- We don't have a support email for data requests
- You control your data entirely
- Read the source code on GitHub if you have concerns
- File an issue on GitHub for security concerns

---

## Changes to This Policy

We may update this policy as features change. But the core principle stays: **Your data stays on your machine.**

---

## License

Medical Bill Auditor is released under the **MIT License** - free to use, modify, and deploy as you see fit.

---

**Bottom Line:**
Medical Bill Auditor is a tool *you* run on *your* hardware to audit *your* bills. We don't collect, store, or process your data. You own everything. Use it wisely, and don't share your database with untrusted people.
