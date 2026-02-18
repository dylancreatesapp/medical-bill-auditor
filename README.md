# Medical Bill Auditor

A **deterministic, privacy-first web application** for auditing hospital bills and identifying common overcharge patterns. No AI APIs. No external "smart" services. Just honest, transparent logic.

## Why This Exists

Hospital billing is complex and error-prone. Common issues include:
- **Duplicate charges** (same service billed multiple times)
- **Unbundling** (services billed separately that are normally packaged together)
- **Upcoding** (more expensive services billed than what was provided)
- **Pricing outliers** (charges wildly above fair market rates)

This tool helps you **identify and dispute** these issues with confidence, using templated "Magic Words" scripts and clear, exportable reports.

## Key Features

✅ **Upload & Parse:** CSV files, PDF bills (best-effort text extraction)  
✅ **Deterministic Detection:** Duplicates, unbundling, upcoding, price outliers  
✅ **Fair Rate Comparison:** Upload your own rate tables or use sample data  
✅ **Magic Words Generator:** Calm, specific scripts for billing disputes  
✅ **Export:** Printable reports, JSON, CSV  
✅ **Privacy First:** Delete your data anytime. No tracking, no storage of files longer than needed.  

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Run Locally

```bash
# 1. Clone and install
git clone <this-repo>
cd medical-bill-auditor
npm install

# 2. Set up database
npm run db:push

# 3. Start development server
npm run dev
```

Visit `http://localhost:3000` and upload your first bill.

### Run with Docker

```bash
docker build -t medical-bill-auditor .
docker run -p 3000:3000 medical-bill-auditor
```

## How It Works

1. **Upload** a CSV, PDF, or manually enter line items
2. **Normalize** codes (CPT/HCPCS) and extract amounts
3. **Run Detection:** Compares against rule sets and optional rate tables
4. **Review Findings:** View flagged items with explanations
5. **Generate Report:** Export printable summary + Magic Words scripts
6. **Delete Anytime:** One-click privacy cleanup

## Architecture

```
medical-bill-auditor/
├── app/                    # Next.js App Router (pages + API routes)
│   ├── page.tsx           # Home/upload page
│   ├── bills/[id]/        # Bill detail page
│   └── api/
│       ├── bills/         # Bill CRUD
│       ├── upload/        # File upload handler
│       ├── parse/         # PDF/CSV parsing
│       ├── audit/         # Detection engine
│       └── reports/       # Export generation
├── lib/
│   ├── parser/            # PDF/CSV parsing logic
│   ├── detection/         # Detection rules & engines
│   ├── rules/             # Rule loaders (unbundling, families)
│   └── templates/         # Magic Words templates
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── migrations/        # DB migrations
├── data/
│   ├── rules/             # Configurable rules JSON
│   └── samples/           # Sample rate tables
├── public/
│   └── sample-bill.csv    # Example for testing
└── docs/
    ├── architecture.md
    ├── detection-rules.md
    └── privacy.md
```

## Data Models

**Bill**
- id, createdAt, filename, fileType, encounterDate, notes

**LineItem**
- id, billId, serviceDate, code, codeType, modifier, description, units, chargeCents

**RateTable**
- id, name, region, createdAt

**RateEntry**
- id, rateTableId, code, description, minCents, medianCents, maxCents, source

**Finding**
- id, billId, lineItemId, type, severity, score, title, explanation, suggestedScript, estimatedSavingsMinCents, estimatedSavingsMaxCents

## Limitations & Disclaimer

⚠️ **This is an audit helper, not medical or legal advice.**

- Detection is heuristic-based and may miss issues or flag false positives.
- Always verify findings with your provider before disputing.
- CPT/HCPCS codes are complex; bundling rules vary by payer.
- "Fair market rates" depend on region, payer, and contract.

## Privacy

✅ **Your data is yours.** No cloud storage. No external APIs. No tracking.
✅ **One-click delete** removes bills, items, and findings from the database.
✅ See [Privacy Policy](docs/privacy.md) for details.

## License

MIT. Use it, modify it, share it.

## Contributing

Found a bug? Have a detection rule idea? Open an issue or PR.

## Roadmap

- [ ] OCR support for image uploads (local Tesseract integration)
- [ ] Multi-bill analysis (compare across providers)
- [ ] Community rule sharing (flagged by you, verified by us)
- [ ] Dispute letter generator (more detailed than Magic Words)

---

**Questions?** See [architecture.md](docs/architecture.md) and [detection-rules.md](docs/detection-rules.md).
