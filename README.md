# GenHears

Centralized complaint and feedback management system for Genesis business units (QSR, IC, Hotels, ICB).

## Stack
- **Next.js 15** (App Router, TypeScript)
- **MongoDB + Mongoose** (indexed schema)
- **Tailwind CSS v3**
- **Recharts** (analytics bar chart)
- **JWT** (admin auth via httpOnly cookie)

## Routes

| Route | Access | Description |
|---|---|---|
| `/[business]/[location]` | Public | Complaint submission form |
| `/admin` | Admin | Dashboard + KPI cards |
| `/admin/complaints` | Admin | Full table with filters + edit modal |
| `/admin/analytics` | Admin | Bar chart by category, filterable |
| `/admin/login` | Public | Admin sign-in |

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Set MONGODB_URI, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD

# 3. Seed locations (53 locations across all 4 business units)
npx ts-node --skip-project scripts/seed.ts

# 4. Run dev server
npm run dev
```

## Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/genhears
JWT_SECRET=change_this_to_a_long_random_string
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Public Form URLs

```
/qsr/phc          → QSR Port Harcourt
/qsr/owerri       → QSR Owerri
/ic/lagos         → IC Lagos
/hotel/abuja      → Hotel Abuja
/icb/hr           → ICB Human Resources
/icb/it           → ICB Information Technology
```

## Data Model

```
Complaint {
  business:      qsr | ic | hotel | icb
  location:      string (slug, validated against DB)
  category:      product_quality | inventory | variance | packaging | delivery_delay | others
  description:   string (max 2000 chars)
  type:          feedback | complaint
  status:        open | in_review | resolved  (default: open)
  severity:      low | medium | high | null   (default: null)
  contact?:      string (optional, submitter-provided)
  imageUrl?:     string (optional)
  internalNotes?: string (admin only)
  createdAt, updatedAt, resolvedAt
}
```

## Security
- Public form: IP-based rate limiting (5 submissions / 15 min)
- Admin: JWT in httpOnly cookie (8h expiry)
- Location validation on every submission (no hardcoded lists)
- Anonymous submissions (no user accounts for public)

## Locations Seeded
- **QSR**: 30 locations (Owerri, PHC, Lagos VI, Abuja, Enugu, + 25 more)
- **IC**: 10 locations
- **Hotel**: 3 locations (PHC, Abuja, Lagos)
- **ICB**: 7 departments (HR, IT, Finance, Operations, Marketing, Legal, Supply Chain)

## Deployment (Production)
```bash
npm run build
npm start
```

Set `NODE_ENV=production` and use a strong `JWT_SECRET` and `MONGODB_URI` pointing to Atlas.
