# Medical Bill Auditor - AI Coding Agent Instructions

You are assisting with development of **Medical Bill Auditor**, a deterministic medical bill audit tool with privacy-first architecture. This document ensures you understand the codebase structure and design principles.

## Core Principles

1. **Deterministic, Never AI APIs** - This app uses only rules-based logic, no LLMs, embeddings, or external "smart" services. All processing is local and reproducible.
2. **Privacy-First** - Medical data stays on users' machines. No cloud storage, no tracking, no external API calls.
3. **Configurable Rules** - Detection rules (bundles, families, rate tables) are data-driven from JSON files in `/data/rules/`.
4. **Clear Transparency** - Every detection has an explanation and a "Magic Words" script. Users understand *why* something is flagged.

## Architecture at a Glance

```
Frontend (Next.js/React) → API Routes (/app/api) → Database (Prisma/SQLite)
                              ↓
                       Detection Engine (lib/detection.ts)
                              ↓
                       Configurable Rules (data/rules/)
```

- **Frontend:** `/app` - Next.js pages for upload, bills list, detail view, settings
- **Backend:** `/app/api` - Serverless functions for upload, audit, rate table CRUD
- **Detection:** `/lib/detection.ts` - Duplicate, unbundling, upcoding, price outlier logic
- **Database:** `/prisma/schema.prisma` - Bill, LineItem, RateTable, RateEntry, Finding models
- **Config:** `/data/rules/` - Bundling and family rules (JSON); `/data/samples/` - Example data

## Key Files to Know

### Core Logic
- **`lib/parser.ts`** - CSV parsing, code normalization, date handling
- **`lib/detection.ts`** - Detection engine functions (all pure, testable)
- **`lib/rules-loader.ts`** - Load JSON rule files; extend to support user uploads
- **`lib/db.ts`** - Prisma client singleton

### API Routes
- **`app/api/bills/upload/route.ts`** - Handle file upload, parse, store in DB
- **`app/api/bills/route.ts`** - GET list/single, DELETE bill
- **`app/api/audit/route.ts`** - POST to run detection engine, save findings
- **`app/api/rate-tables/route.ts`** - CRUD rate tables (future: extend for CSV import)

### Database
- **`prisma/schema.prisma`** - Data model: Bill, LineItem, RateTable, RateEntry, Finding
- **`prisma/migrations/`** - Auto-generated; run `npm run db:push` to sync

### Pages
- **`app/page.tsx`** - Upload/home page with instructions
- **`app/bills/page.tsx`** - List all bills
- **`app/bills/[id]/page.tsx`** - Detail view: line items, findings, audit button
- **`app/settings/page.tsx`** - Privacy, FAQs, data delete

### Tests
- **`lib/parser.test.ts`** - CSV parsing, code detection, date parsing
- **`lib/detection.test.ts`** - Duplicate, unbundling, upcoding, price detection

### Docs
- **`docs/architecture.md`** - Full system design (read before major changes)
- **`docs/detection-rules.md`** - How detection works + how users customize
- **`docs/privacy.md`** - Privacy guarantees and data handling

## Data Models

**Bill** → stores upload metadata
**LineItem** → individual charges/services
**RateTable/RateEntry** → reference pricing
**Finding** → detection result (issue flagged)

```typescript
// Example: Bill with line items and findings
const bill = {
  id: 'xyz',
  filename: 'hospital-bill.csv',
  lineItems: [
    { id: '1', code: '99214', chargeCents: 18500 },
    { id: '2', code: '99214', chargeCents: 18500 },  // DUPLICATE!
  ],
  findings: [
    { lineItemId: '2', type: 'duplicate', severity: 'high', score: 95 }
  ]
}
```

## Detection Algorithms (Pure Functions)

All in `lib/detection.ts`. Each returns `DetectionFinding[]`.

### detectDuplicates(items)
- Groups by (code, date, units, charge)
- Flags groups with >1 item

### detectUnbundling(items, bundles)
- Loads bundles from rules
- If >1 code from same bundle, flags all

### detectUpcoding(items, families)
- Loads families from rules
- If highest-level code is used, flags

### detectPriceOutliers(items, rateEntries)
- Compares item charge vs. reference median/max
- Flags if >2x median or >max

## Common Tasks

### Add a New Detection Type

1. Add function to `lib/detection.ts`:
```typescript
export function detectNewIssue(items: LineItem[], ...config): DetectionFinding[] {
  const findings: DetectionFinding[] = [];
  // Logic here
  return findings;
}
```

2. Call it in `runDetectionEngine()` in same file

3. Add tests in `lib/detection.test.ts`

4. Update `docs/detection-rules.md` with explanation

### Modify Bundling Rules

Edit `/data/rules/unbundling.json`:
```json
{
  "groups": [
    {
      "id": "new-bundle",
      "name": "Bundle Name",
      "codes": ["CODE1", "CODE2"],
      "description": "Description",
      "rationale": "Why these belong together"
    }
  ]
}
```

No app restart needed; rules load on each audit.

### Modify Code Family Rules

Edit `/data/rules/families.json`:
```json
{
  "families": [
    {
      "id": "family-id",
      "name": "Family Name",
      "orderedCodes": ["LOW", "MID", "HIGH"],
      "notes": "Description"
    }
  ]
}
```

### Support User-Uploaded Rules

Current: Rules are static files. Future enhancement:
- Add `user_rules` table to Prisma schema
- Create `/api/rules/upload` endpoint to parse/store CSV
- Modify `rules-loader.ts` to merge static + user rules
- UI in `/app/settings/page.tsx` to manage rules

### Add Rate Table Support to Bill Detail

1. Extend upload form to accept rate table selection
2. Modify `/api/audit` route to accept `rateTableId` param
3. Query rate entries and pass to `detectPriceOutliers()`
4. Display matched rates next to findings

## Testing Strategy

- **Unit tests:** `lib/*.test.ts` - Test parsers, detection, validation
- **No E2E tests yet** - But could add with Playwright
- Run tests: `npm test`
- Coverage: Aim for 80%+ on detection logic

## Common Patterns

### Storing Monetary Values
Always use `BigInt` for cents to avoid float precision:
```typescript
chargeCents: BigInt(Math.round(dollars * 100))
// Good: BigInt(18500) = $185.00
// Bad: 185.50 (floats lose precision)
```

### Normalizing Codes
```typescript
import { normalizeCode } from '@/lib/parser';
const normalized = normalizeCode('99 214'); // → '99214'
```

### Dates with Timezone Safety
```typescript
import { parseDate } from '@/lib/parser';
const date = parseDate('2024-01-15'); // Safe parsing
```

### Error Handling in API Routes
```typescript
try {
  // Logic
} catch (error) {
  console.error('Context:', error);
  return NextResponse.json(
    { error: 'User-friendly message' },
    { status: statusCode }
  );
}
```

## Development Workflow

```bash
# Install dependencies
npm install

# Set up database
npm run db:push

# Start dev server
npm run dev
# Visit http://localhost:3000

# Run tests
npm test

# Type-check
npx tsc --noEmit

# Build for production
npm run build && npm run start
```

## Deployment

- **Local:** `npm run dev`
- **Docker:** `docker build -t app . && docker run -p 3000:3000 app`
- **Node.js server:** `npm run build && npm run start`

Database: SQLite at `prisma/dev.db` (or `DATABASE_URL` env var)

## Things to NEVER Do

1. ❌ Call any AI API (OpenAI, Anthropic, etc.) - defeats the purpose
2. ❌ Send user data to external services - violates privacy
3. ❌ Store medical data in cloud without user consent - security risk
4. ❌ Skip validation on file uploads - security issue
5. ❌ Use `eval()` or dynamic code execution on rule data
6. ❌ Modify detection outcomes based on external guidance (rules only)

## When You're Stuck

1. **Data model question?** Read `prisma/schema.prisma`
2. **How does detection work?** Read `lib/detection.ts` + `docs/detection-rules.md`
3. **What's the user flow?** Trace through `/app/page.tsx` → upload → `/api/bills/upload` → `/app/bills/[id]`
4. **Type errors?** Run `npx tsc --noEmit` to see all issues
5. **Test failures?** Check `lib/*.test.ts` for patterns

## Future Enhancements (Roadmap)

- OCR for images (Tesseract.js)
- User-uploaded rule files
- Multi-bill analysis
- PDF export with charts
- Dispute letter generator
- Community rule sharing
- Authentication for self-hosted multi-user

---

**Last Updated:** February 2026  
**Questions?** Check `/docs/architecture.md` for deep dives or review source code on GitHub.
