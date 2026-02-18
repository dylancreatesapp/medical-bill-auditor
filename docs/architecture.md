# Architecture

## Overview

Medical Bill Auditor is a **deterministic, privacy-first** bill analysis tool built with Next.js, Prisma, and SQLite. The application runs entirely locally, with no external API calls or cloud storage.

## Tech Stack

- **Frontend:** Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS
- **Backend:** Next.js API Routes (serverless functions)
- **Database:** SQLite via Prisma ORM
- **File Handling:** Local filesystem storage
- **Testing:** Jest + React Testing Library

## Folder Structure

```
medical-bill-auditor/
├── app/                           # Next.js App Router
│   ├── layout.tsx                # Root layout with header/footer
│   ├── page.tsx                  # Home page (upload)
│   ├── globals.css               # Global styles
│   ├── bills/
│   │   ├── page.tsx              # Bills list view
│   │   └── [id]/
│   │       └── page.tsx          # Bill detail + findings
│   ├── settings/
│   │   └── page.tsx              # Settings & privacy
│   └── api/
│       ├── bills/
│       │   ├── route.ts          # GET (list/single), DELETE
│       │   └── upload/
│       │       └── route.ts      # POST (upload & parse)
│       ├── rate-tables/
│       │   └── route.ts          # CRUD rate tables
│       └── audit/
│           └── route.ts          # POST (run detection)
├── lib/
│   ├── db.ts                     # Prisma client singleton
│   ├── parser.ts                 # CSV/PDF parsing, normalization
│   ├── detection.ts              # Detection engine (duplicates, unbundling, etc.)
│   ├── rules-loader.ts           # Load bundle/family rules
│   ├── parser.test.ts            # Unit tests
│   └── detection.test.ts         # Unit tests
├── prisma/
│   ├── schema.prisma             # Prisma data model
│   └── migrations/               # Database migrations (auto-generated)
├── data/
│   ├── rules/
│   │   ├── unbundling.json       # Configurable bundle rules
│   │   └── families.json         # Code family definitions
│   └── samples/
│       └── sample-rates.csv      # Example rate table
├── public/
│   └── sample-bill.csv           # Example bill for testing
├── jest.config.js                # Test configuration
├── next.config.js                # Next.js configuration
├── tailwind.config.js            # Tailwind configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Dependencies

```

## Data Model

### Core Entities

**Bill**
- Represents an uploaded medical bill
- Fields: id, createdAt, filename, fileType, encounterDate, notes
- Relations: 1-to-many with LineItem, 1-to-many with Finding

**LineItem**
- Single charge/service on a bill
- Fields: id, billId, serviceDate, code, codeType, modifier, description, units, chargeCents
- Relations: many-to-1 with Bill, 1-to-many with Finding

**RateTable**
- Reference pricing data for code comparisons
- Fields: id, name, region, source, createdAt
- Relations: 1-to-many with RateEntry

**RateEntry**
- Single rate (code + pricing) in a rate table
- Fields: id, rateTableId, code, description, minCents, medianCents, maxCents, source
- Relations: many-to-1 with RateTable

**Finding**
- Detection result (issue flagged on a bill)
- Fields: id, billId, lineItemId, type, severity, score, title, explanation, suggestedScript, estimatedSavingsMin/Max, createdAt
- Relations: many-to-1 with Bill, many-to-1 with LineItem

## Workflows

### 1. Upload & Parse

```
User uploads bill (CSV/PDF)
  ↓
app/api/bills/upload/route.ts receives FormData
  ↓
parseCSV() or parsePDF() extracts line items
  ↓
validateLineItem() checks each item
  ↓
prisma.bill.create() stores bill + lineItems
  ↓
Redirect to /bills/[id]
```

### 2. Run Audit

```
User clicks "Run Audit"
  ↓
POST /api/audit with billId + optional rateTableId
  ↓
runDetectionEngine() calls:
  - detectDuplicates()
  - detectUnbundling()
  - detectUpcoding()
  - detectPriceOutliers()
  ↓
Creates Finding records for each issue
  ↓
Returns summary (findings count, est. savings, etc.)
  ↓
UI displays findings on /bills/[id]
```

### 3. Detection Engine

**detectDuplicates()** 
- Groups items by (code, date, units, charge)
- Flags groups with >1 item as duplicates
- Severity: HIGH, Confidence: 95%

**detectUnbundling()**
- Loads bundle rules from `/data/rules/unbundling.json`
- If >1 code from same bundle appears, flags all as unbundled
- Severity: MEDIUM, Confidence: 65%, Est. savings: 10-30% of bundle total

**detectUpcoding()**
- Loads family rules from `/data/rules/families.json`
- If highest-level code used, flags as upcoding concern
- Severity: MEDIUM, Confidence: 60%, Est. savings: 15-40% of charge

**detectPriceOutliers()**
- Compares item charge per unit vs. rate table median/max
- If exceeds max or >2x median, flags as outlier
- Severity: HIGH, Confidence: 85%, Est. savings: difference to median/min

### 4. Export & Reporting

- Findings table shows title, explanation, script
- User can copy "Magic Words" script to clipboard
- Future: PDF/HTML export + JSON export

## Configuration & Extensibility

### Bundle Rules (`/data/rules/unbundling.json`)

```json
{
  "groups": [
    {
      "id": "surgery-bundle",
      "name": "Surgical Services",
      "codes": ["99214", "20610", "99215"],
      "description": "E&M + surgical procedure",
      "rationale": "Pre-op E&M should not be separately billed"
    }
  ]
}
```

Users can:
- Edit JSON directly in the file
- Upload custom bundles via API (future)

### Family Rules (`/data/rules/families.json`)

```json
{
  "families": [
    {
      "id": "em-family",
      "name": "Evaluation & Management",
      "orderedCodes": ["99211", "99212", "99213", "99214", "99215"],
      "notes": "Ordered from low to high complexity"
    }
  ]
}
```

Users can:
- Edit JSON directly
- Add new families for custom code hierarchies

### Rate Tables

Upload CSV format:
```
code,description,region,minCents,medianCents,maxCents,source
99214,Office visit,National,11000,18000,25000,CMS
```

Tables are stored in Prisma and queried by billId during audit.

## Security & Privacy Considerations

### No External APIs
- All processing is deterministic and local
- No calls to OpenAI, AWS, Google, etc.
- No internet required (except for initial deployment)

### Data Storage
- SQLite database lives locally at `prisma/dev.db`
- No cloud backup, no sync
- User is responsible for backups

### File Upload Safety
- File size limit: 20MB
- Allowed types: CSV, PDF
- Files are parsed and discarded; not stored on disk (only metadata in DB)

### Input Validation
- All line items validated before storage
- Codes normalized and validated
- Amounts validated as positive numbers

## Testing

Run tests with:
```bash
npm test
```

Test files:
- `lib/parser.test.ts` - CSV parsing, date handling, code detection
- `lib/detection.test.ts` - Duplicate, unbundling, upcoding, price detection

## Deployment

### Local Development
```bash
npm install
npm run db:push
npm run dev
```

### Docker
```bash
docker build -t medical-bill-auditor .
docker run -p 3000:3000 medical-bill-auditor
```

### Production (Node.js Hosting)
```bash
npm run build
npm run start
```

Database will be created at `prisma/dev.db` (or path in `DATABASE_URL` env var).

## Performance

- **Parsing:** O(n) where n = CSV lines
- **Detection:** O(n²) worst-case (comparing all items), acceptable for typical bills (<500 items)
- **Database queries:** Indexed on billId, code, type for O(log n) lookups

## Future Enhancements

1. **OCR for Images** - Tesseract.js integration for image uploads
2. **Multi-bill Analysis** - Compare patterns across bills
3. **Community Rules** - Share/import detection rules from community
4. **Dispute Letter Generator** - More detailed templates
5. **Authentication** - Multi-user support if self-hosted
6. **Advanced Exports** - PDF with charts, letter templates
