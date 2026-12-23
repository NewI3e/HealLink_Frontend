# HealthLink — Frontend

The **Next.js (App Router)** frontend for **HealthLink**, a telehealth and specialist care booking platform. Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, and **BetterAuth**.

* **Live Site:** [https://helthlink-frontend.vercel.app](https://helthlink-frontend.vercel.app)

---

## Tech Stack

* **Framework:** Next.js 16.5 (App Router, Turbopack)
* **Language:** TypeScript
* **Styling & UI:** Tailwind CSS v4, `@base-ui/react`, `lucide-react`, `motion`, `next-themes` (Dark & Light mode with `D` shortcut), `sonner`
* **Authentication:** BetterAuth (`better-auth` + `@better-auth/mongo-adapter`) for Google OAuth, synced with Express JWT via `/api/v1/auth/session-exchange`
* **PDF Generation:** `jspdf` for downloadable consultation invoices & receipts

---

## App Routes & Pages

### Public Routes
* `/` — Home page with hero search, featured verified specialists, departments, workflow steps, and trust metrics.
* `/specialists` — Specialist directory with compound search, department, fee range, location filtering, sorting, pagination, and wishlist bookmarking.
* `/specialists/[id]` — Specialist profile with real-time slot discovery (**In-Person** & **Online Video**), mode selection at booking & checkout, and **SSLCommerz** payment initiation.
* `/clinics` — Medical departments and partner clinics directory.
* `/how-it-works` — Platform workflow guide for patients and doctors.
* `/ai-assistant` — Interactive AI Health Assistant for symptom triage and specialist recommendations.
* `/login` & `/register` — Email/password and Google OAuth authentication with **Patient** or **Doctor / Specialist** role selection.
* `/payment/success`, `/payment/fail`, `/payment/cancel` — SSLCommerz payment callback views.

### Role-Based Dashboards (`/dashboard`)
* **Patient (`/dashboard/patient`):** Upcoming/completed appointments, status tracking, appointment cancellation, specialist reviews, payment history, PDF invoice downloads, and saved specialists.
* **Doctor / Operator (`/dashboard/operator`):** Schedule & slot manager, patient consultation queue, digital prescription & notes modal, clinic profile & license upload, and earnings analytics.
* **Admin (`/dashboard/admin`):** Platform overview analytics, doctor verification & document review, department & user role management, and SSLCommerz transaction audit.
* **Profile (`/profile`):** Personal profile editing and avatar upload.

### Error Handling
* `app/not-found.tsx` — Custom `404` page.
* `app/error.tsx` & `app/global-error.tsx` — Custom `500` error boundaries.

---

## Project Structure

```text
helthlinkFrontend/
├── app/                    # Next.js App Router pages, layouts & error boundaries
├── components/
│   ├── ai/                 # AI Health Assistant chat UI
│   ├── auth/               # Login, register, role selector & Google OAuth button
│   ├── clinics/            # Clinics & departments directory
│   ├── dashboard/          # Shared shell + patient, operator & admin views
│   ├── home/               # Hero variants & homepage sections
│   ├── how-it-works/       # Platform guide view
│   ├── payment/            # Payment callback result view
│   ├── specialists/        # Specialist directory, detail & booking/payment panel
│   ├── ui/                 # Reusable UI primitives
│   ├── auth-provider.tsx   # Client auth state + BetterAuth/JWT sync
│   ├── site-header.tsx     # Responsive public navbar
│   ├── site-footer.tsx     # Public footer
│   └── theme-provider.tsx  # Dark/Light theme provider
└── lib/
    ├── api.ts              # Typed Express API client
    ├── auth.ts             # BetterAuth server configuration (MongoDB + Google)
    ├── auth-client.ts      # BetterAuth React client
    ├── auth-validation.ts  # Form & password validation rules
    ├── dashboard-data.ts   # Dashboard formatters & helpers
    ├── pdf.ts              # Consultation invoice PDF generator
    └── receipt.ts          # Receipt formatting utilities
```

---

## Environment Variables (`helthlinkFrontend/.env`)

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your_better_auth_secret
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<db-name>
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

---

## Scripts & Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check TypeScript
npm run typecheck

# Lint
npm run lint

# Format with Prettier
npm run format

# Build for production
npm run build

# Start production server
npm start
```

---

## Deployment Notes (Vercel)
* Set `NEXT_PUBLIC_API_URL` to your deployed backend URL (`https://healthlinkbackend.vercel.app`) and `BETTER_AUTH_URL` to your deployed frontend URL (`https://helthlink-frontend.vercel.app`).
* Register `https://helthlink-frontend.vercel.app/api/auth/callback/google` in Google Cloud Console under **Authorized redirect URIs**.
* Redeploy without build cache whenever `NEXT_PUBLIC_*` variables are updated.
