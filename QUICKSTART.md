# Quick Start Guide

Get Medical Bill Auditor running in 5 minutes.

## Option 1: Local Development (Recommended for Testing)

### Prerequisites
- **Node.js 18+** ([download](https://nodejs.org))
- **npm** (comes with Node.js)

### Steps

```bash
# 1. Clone repository
git clone https://github.com/yourusername/medical-bill-auditor.git
cd medical-bill-auditor

# 2. Install dependencies
npm install

# 3. Set up database
npm run db:push

# 4. Start development server
npm run dev
```

**The app is now running at:** http://localhost:3000

To stop: Press `Ctrl+C`

---

## Option 2: Docker (Fastest for Deployment)

### Prerequisites
- **Docker** ([download](https://www.docker.com/products/docker-desktop))
- **Docker Compose** (comes with Docker Desktop)

### Steps

```bash
# 1. Clone repository
git clone https://github.com/yourusername/medical-bill-auditor.git
cd medical-bill-auditor

# 2. Start with Docker Compose
docker-compose up -d

# 3. Wait for setup (~1 minute)
docker-compose logs -f
```

**The app is now running at:** http://localhost:3000

To stop: `docker-compose down`

---

## Verify It's Working

1. Open http://localhost:3000 in your browser
2. You should see the **Medical Bill Auditor** home page
3. Click "Choose or drag a file" and upload the sample bill (see below)

---

## Try It with Sample Data

### Upload Sample Bill

1. Download sample CSV:
   - **File:** `public/sample-bill.csv` (in the repo)
   - Contains 8 line items with realistic medical charges

2. In the app:
   - Go to http://localhost:3000
   - Click "Choose or drag a file"
   - Select `public/sample-bill.csv`
   - Click "Upload & Analyze"

3. Expected result:
   - Bill shows **8 line items**
   - Expected findings: 2 duplicates, 1 unbundling flag
   - Total estimated savings: ~$300-500

### Review Findings

1. Click "View Bill" on the uploaded bill
2. Click "Findings" tab
3. You should see:
   - **Duplicate: 99214** (office visit billed 2x with same details)
   - **Duplicate: 80053** (metabolic panel billed 2x)
   - **Unbundling: Surgical Services** (office visit + procedure)

---

## Next Steps

### 1. Try Manual Entry
- Click "Or manually enter line items"
- Add your own charges
- Run audit

### 2. Upload Custom Rate Table
- Create CSV with rates (format: `code,description,minCents,medianCents,maxCents`)
- In app, go to Settings → Rate Tables
- Upload and get price outlier detection

### 3. Review Rules
- **Bundling rules:** `data/rules/unbundling.json`
- **Family rules:** `data/rules/families.json`
- Edit JSON to customize what gets flagged

### 4. Read Documentation
- `docs/architecture.md` - System design
- `docs/detection-rules.md` - How to customize detection
- `docs/privacy.md` - Privacy guarantees

---

## Common Commands

### Development
```bash
npm run dev          # Start dev server
npm test             # Run tests
npm run build        # Build for production
npm run db:reset     # Reset database (WARNING: deletes all data)
npm run db:push      # Sync database schema
```

### Docker
```bash
docker-compose up    # Start services
docker-compose down  # Stop services
docker-compose logs  # View logs
docker build -t my-app .  # Build custom image
docker run -p 3000:3000 my-app  # Run custom image
```

---

## Troubleshooting

### Port 3000 Already in Use
```bash
# Find what's using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Use a different port
PORT=3001 npm run dev
```

### Database Error
```bash
# Reset database
npm run db:reset

# Then start again
npm run dev
```

### Node modules issue
```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Docker won't build
```bash
# Switch to BuildKit (more reliable on Windows)
export DOCKER_BUILDKIT=1
docker-compose up -d
```

---

## Production Deployment

### Option A: Self-Hosted (Recommended for Privacy)

1. **Build Docker image**
   ```bash
   docker build -t medical-bill-auditor:latest .
   ```

2. **Push to your registry** (or keep locally)
   ```bash
   docker tag medical-bill-auditor:latest myregistry/medical-bill-auditor:latest
   docker push myregistry/medical-bill-auditor:latest
   ```

3. **Deploy to server**
   ```bash
   docker run \
     -p 3000:3000 \
     -e NODE_ENV=production \
     -v /data/medical-bill-auditor:/app/prisma \
     medical-bill-auditor:latest
   ```

4. **Use HTTPS** (required in production!)
   - Get SSL cert from Let's Encrypt
   - Use Nginx/Caddy as reverse proxy
   - Never expose Node.js directly to internet

### Option B: Managed Hosting (Vercel, Railway, etc.)

**Note:** These hosts don't guarantee local data storage. Choose self-hosting if medical privacy is critical.

```bash
# Deploy to Vercel
npm install -g vercel
vercel

# Or Railway
railway link
railway up
```

---

## FAQ

**Q: Is my data really local?**  
A: Yes! SQLite database stays on your machine at `/prisma/dev.db`. Never sent anywhere.

**Q: Can I back up my bills?**  
A: Yes! Simply copy `prisma/dev.db` to another location. Also: Settings → Export Data (JSON).

**Q: How do I customize detection rules?**  
A: Edit `/data/rules/unbundling.json` and `/data/rules/families.json`. Changes take effect on next audit.

**Q: Can I delete a bill?**  
A: Yes! On the bill detail page, click "Delete". This removes it from database permanently.

**Q: Does this work offline?**  
A: Yes, completely. No internet required (except initial setup/dependencies).

**Q: Is this HIPAA-compliant?**  
A: Not out of the box. Use locally for personal audits (fine). If deploying in healthcare, add HTTPS + authentication.

---

## Get Help

- **Stuck?** Read `/docs/architecture.md`
- **How to customize?** See `/docs/detection-rules.md`
- **Privacy questions?** Check `/docs/privacy.md`
- **Found a bug?** Open an issue on GitHub

---

**Ready to audit some bills?** 🏥  
Visit http://localhost:3000 and upload your first bill!
