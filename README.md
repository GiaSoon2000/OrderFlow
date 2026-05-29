# 🍽️ OrderFlow

> **A cloud-native, multi-tenant SaaS platform for end-to-end restaurant management.**

[![Status](https://img.shields.io/badge/Status-Active%20Development-yellow)](.)
[![Frontend](https://img.shields.io/badge/Frontend-Next.js%2015-black)](.)
[![Backend](https://img.shields.io/badge/Backend-NestJS%2010-red)](.)
[![Database](https://img.shields.io/badge/Database-PostgreSQL%20(Neon)-blue)](.)
[![Realtime](https://img.shields.io/badge/Realtime-Socket.IO-green)](.)

---

## 🌐 Project Vision

OrderFlow empowers restaurant chains and independent operators with a single, unified platform. From a **World Administrator** overseeing all countries and brands, down to the **Restaurant Administrator** managing a single kitchen — OrderFlow provides every stakeholder with the tools and data they need, scoped precisely to their role.

```
WorldAdmin
  └── CountryAdmin (per market/region)
        └── RestaurantAdmin (per outlet)
              └── Kitchen & Bar Staff (operational consumers)
```

The platform handles the restaurant lifecycle: customer-facing **QR ordering**, a real-time **kitchen order board**, **automatic inventory deduction**, **ESC/POS thermal-printer integration**, and analytics dashboards at every level.

---

## 🏗️ Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                            │
│      Next.js 15 (App Router) + React 19 + Tailwind CSS         │
│        Radix UI · shadcn/ui · Recharts · Socket.IO client     │
└─────────────────────────┬────────────────────────────────────┘
                          │  REST (HTTP)  +  WebSocket (Socket.IO)
┌─────────────────────────▼────────────────────────────────────┐
│                          API LAYER                            │
│              NestJS 10 (TypeScript) — Modular Monolith         │
│   Countries · Restaurants · Users · Menus · Orders            │
│   Transactions · QR Tables · Printers · Inventory             │
│   OrdersGateway (WebSocket) · PrintService (ESC/POS)          │
└─────────────────────────┬────────────────────────────────────┘
                          │  Prisma ORM
┌─────────────────────────▼────────────────────────────────────┐
│                  PostgreSQL  (Neon, serverless)               │
└──────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript |
| **UI** | shadcn/ui + Radix UI, Tailwind CSS v3, Recharts, Lucide icons |
| **Realtime (client)** | socket.io-client |
| **Backend** | NestJS 10 (TypeScript) — modular monolith |
| **ORM** | Prisma 5 |
| **Database** | PostgreSQL (hosted on Neon) |
| **Realtime (server)** | Socket.IO (`@nestjs/websockets`) |
| **Printing** | ESC/POS over raw TCP/IP (port 9100) |
| **AI features** | Google Genkit + Gemini (menu descriptions, order batching) |

---

## ✅ Current Status

| Capability | Status |
|---|---|
| Frontend dashboards (World / Country / Restaurant admin) | ✅ Built |
| Customer QR ordering page | ✅ Built |
| NestJS backend + Prisma + PostgreSQL (Neon) | ✅ Built |
| REST API for all entities | ✅ Built |
| Real-time order board (Socket.IO, room-per-restaurant) | ✅ Built |
| Automatic inventory deduction on order accept | ✅ Built |
| ESC/POS receipt/ticket generation + TCP transport | ✅ Built (mock-tested) |
| **Authentication** | ⚠️ **Placeholder** — localStorage + seeded users, *not* real auth yet |
| **ESC/POS in production** | ⚠️ Needs a local print agent or CloudPRNT printer (see note below) |
| Stripe payments (Connect) | ⏸️ On hold |
| Grab/Shopee delivery aggregator | 🔜 Not started |
| Deployment (Render / Vercel / Neon) | 🔜 Not started |

---

## 📦 Module Map

### Multi-Tenant Admin Dashboards
| Role | Access Scope | Key Capabilities |
|---|---|---|
| **WorldAdmin** | All countries & restaurants | Global KPIs, revenue trends, country & admin management |
| **CountryAdmin** | Single country | Regional restaurant performance, restaurant-admin management |
| **RestaurantAdmin** | Single restaurant | Live orders, menu, QR tables, printers, inventory, transactions |

### QR Ordering
- Each table has a unique URL: `/order?restaurantId=...&tableId=...`.
- Customers browse the menu, build a cart, and place orders.
- Orders appear on the kitchen board **in real time** via Socket.IO.

### Real-Time Orders
- `OrdersGateway` (Socket.IO) emits `orders:changed` to a **room per `restaurantId`**.
- The kitchen board and customer status page refetch on each event (and on reconnect), replacing polling.

### Inventory Deduction
- Menu items carry a `recipe` (`[{ inventoryItemId, quantity }]`).
- When the kitchen **accepts** an order, ingredients are deducted from stock in one atomic transaction.
- Idempotent (guarded on the `new → accepted` transition) and resilient (never blocks acceptance).

### ESC/POS Printing
- `escpos.ts` builds raw printer byte commands; `PrintService` routes items to the correct **station** printer (kitchen / bar / cashier) and sends over TCP.
- Kitchen/bar tickets print on order accept; the cashier receipt prints on payment.
- `POST /printers/:id/test` sends a test page.

> ⚠️ **Production printing note:** a cloud-hosted backend cannot reach a printer's private LAN IP (`192.168.x.x`). Real deployment needs **either** a small *local print agent* at the restaurant **or** a *cloud-pollable printer* (Star CloudPRNT / Epson Server Direct Print). The ESC/POS generation is hardware-agnostic and ready for either path.

### AI Features (Genkit / Gemini)
- Menu item description generator and AI order-batching suggestions (currently frontend Genkit flows).

---

## 📁 Repository Structure

```
OrderFlow/
├── src/                          # Next.js frontend
│   ├── app/
│   │   ├── (auth)/               # Role-gated dashboards (world/country/restaurant)
│   │   └── order/                # Public customer ordering page
│   ├── components/               # Shared React components
│   ├── lib/
│   │   ├── api.ts                # REST client for the NestJS backend
│   │   ├── socket.ts             # Socket.IO client (live order updates)
│   │   ├── types.ts              # Shared TypeScript interfaces
│   │   └── data.ts               # Seeded users for the placeholder auth
│   └── ai/                       # Genkit AI flows
│
├── backend/                      # NestJS application
│   ├── src/
│   │   ├── countries/  restaurants/  users/
│   │   ├── menus/  orders/  transactions/
│   │   ├── qr-tables/  printers/  inventory/
│   │   ├── orders/orders.gateway.ts   # Socket.IO gateway
│   │   ├── printers/escpos.ts         # ESC/POS byte builder
│   │   ├── printers/print.service.ts  # printer routing + TCP transport
│   │   ├── common/                    # transform interceptor, enum utils
│   │   └── prisma/                    # PrismaService + module
│   └── prisma/
│       ├── schema.prisma         # PostgreSQL schema (11 models)
│       ├── migrations/           # Prisma migrations
│       └── seed.ts               # Database seed script
│
├── IMPLEMENTATION_PLAN.md
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 20.x
- A PostgreSQL database (e.g. a free [Neon](https://neon.tech) project)

### 1. Backend (NestJS API — port 3001)
```bash
cd backend
npm install

# Configure the database connection
cp .env.example .env
# set DATABASE_URL to your Neon/PostgreSQL connection string

# Create tables and seed sample data
npx prisma migrate dev
npx prisma db seed

# Start the API (http://localhost:3001)
npm run start:dev
```

### 2. Frontend (Next.js — port 9002)
```bash
# from the repository root
npm install

# Configure environment
cp .env.example .env
# set NEXT_PUBLIC_API_URL=http://localhost:3001 (plus Gemini/Firebase keys if using AI)

npm run dev
```

Then open **http://localhost:9002** and log in with any seeded email from
`src/lib/data.ts` (e.g. `world@admin.com`, `usa@admin.com`, `burger@admin.com`).

> 💡 Inspect the database visually with `cd backend && npx prisma studio`.

---

## 🔐 Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL / Neon connection string |
| `PORT` | API port (default `3001`) |

### Frontend (`.env`)
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL (e.g. `http://localhost:3001`) |
| `GEMINI_API_KEY` | Google Gemini key — for AI features (optional) |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase keys — legacy, only if using Firebase features |

> Secrets are git-ignored (`.env*`). Never commit real credentials.

---

## 🗺️ Roadmap

- [x] Frontend scaffolding (Next.js, shadcn/ui, role-based routing)
- [x] NestJS backend + Prisma + PostgreSQL (Neon)
- [x] REST API for all entities
- [x] Frontend migrated from Firestore to the REST API
- [x] Real-time order board (Socket.IO)
- [x] Inventory deduction on order accept
- [x] ESC/POS receipt generation + TCP transport (mock-tested)
- [ ] Real authentication (replace localStorage + seeded users)
- [ ] Production printing path (local agent or CloudPRNT)
- [ ] Stripe Connect payments *(on hold)*
- [ ] Grab/Shopee delivery aggregator
- [ ] Deployment (Render + Neon + Vercel)
- [ ] Redis adapter for Socket.IO (multi-instance scaling)
- [ ] CI/CD pipeline

---

## 📐 Design System

| Token | Value |
|---|---|
| **Primary** | `#5C33A3` — Deep indigo-purple |
| **Background** | `#FBF9FC` — Light lavender-grey |
| **Accent** | `#2672F8` — Electric blue |
| **Font** | Inter (Google Fonts) |
| **Icons** | Lucide Icons |

---

## 📄 License

Private & Proprietary — All rights reserved © OrderFlow.
