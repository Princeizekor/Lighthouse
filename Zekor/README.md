# Zekor Marketplace

Zekor is a full-stack, trust-first marketplace for local services, jobs, products, business partnerships, and investment enquiries in Nigeria. Public visitors can browse and search. Registered members complete a manual identity review before they can publish listings or contact other members.

## Product flows

- Public marketplace search by keyword, opportunity type, category, and city
- Email/password registration and secure HTTP-only sessions
- Manual identity screening with encrypted private document storage
- Listing creation, editing, publishing, pausing, and closing
- Private enquiry threads between listing owners and screened members
- Member workspace with activity metrics, listings, messages, verification, and profile settings
- Dedicated administrator portal with member, listing, verification, and audit operations
- Super-admin access management for administrator roles
- Member profile, account details, and password management
- Responsive public and workspace interfaces for desktop and mobile

## Technology

- Next.js 16 App Router and React 19
- PostgreSQL through `pg` in production and persistent PGlite for zero-configuration local development
- Zod validation at every write endpoint
- Scrypt password hashing and signed JWT sessions
- AES-256-GCM encryption for local development identity documents
- Node's built-in test runner and Playwright browser QA

## Local setup

Requirements: Node.js 20.9 or newer. A persistent embedded database is created automatically for local development, so PostgreSQL is optional until deployment.

1. Install dependencies and start the site:

   ```bash
   npm install
   npm run dev
   ```

2. Open `http://localhost:3000`.

Local data is stored in `.zekor-data` and migrations are applied automatically. For a production-style PostgreSQL setup, copy `.env.example` to `.env.local` and set `DATABASE_URL`.

Production secrets can be generated with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

Put the first value in `SESSION_SECRET` and the second in `KYC_ENCRYPTION_KEY_BASE64`. Then initialize the external database:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Local access accounts

The local database includes working accounts for each access level:

| Access | Email | Password |
| --- | --- | --- |
| Member | `demo@zekor.local` | `ZekorDemo123!` |
| Admin | `admin@zekor.local` | `ZekorAdmin123!` |
| Super admin | `superadmin@zekor.local` | `ZekorSuper123!` |

Member access is available from the public login or `/dashboard`. Administration access is at `/admin/login`.

## Administrator bootstrap

Create the first administrator with a strong private password:

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='use-a-long-unique-secret' npm run db:admin
```

On PowerShell:

```powershell
$env:ADMIN_EMAIL='admin@example.com'
$env:ADMIN_PASSWORD='use-a-long-unique-secret'
npm run db:admin
```

Set `ADMIN_ROLE=super_admin` when bootstrapping a super-admin account. In production, `DATABASE_URL`, `SESSION_SECRET`, and `KYC_ENCRYPTION_KEY_BASE64` are required.

## Verification

```bash
npm test
npm run build
```

## Production notes

The identity workflow is manual and does not query NIN, BVN, CAC, passport, or other government databases. Before handling real identity documents, replace local encrypted uploads with private durable object storage and establish documented retention and reviewer-access policies.

Production deployment also needs managed PostgreSQL, TLS, email verification and recovery, distributed request throttling, monitoring, backups, abuse reporting, and privacy/legal review. Investment listings are for discovery and enquiries only; Zekor does not custody funds, process investments, or promise returns.
