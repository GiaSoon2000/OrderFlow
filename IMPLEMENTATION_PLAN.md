# OrderFlow — Technical Implementation Plan

> **Status: AWAITING APPROVAL** — No code has been written yet. This document defines the full technical strategy for the NestJS + PostgreSQL backend.

---

## Background

OrderFlow's frontend is built with Next.js 15, currently backed by Firebase Firestore for data storage and Firebase Auth for identity. This plan outlines the migration to a **NestJS (Node.js)** API backend with **PostgreSQL** as the authoritative relational database, while retaining Firebase Auth as the identity provider and Firebase Storage for image assets.

The two systems will operate in parallel during the transition — the frontend will progressively switch from Firestore reads to NestJS API calls.

---

## Open Questions

> **[IMPORTANT] ORM Choice: Prisma vs TypeORM**
> Prisma offers excellent DX, auto-generated types, and a declarative schema file. TypeORM is a more traditional Active Record / Data Mapper ORM that integrates natively with NestJS decorators. **Recommendation: Prisma** — chosen for its superior migration tooling and type-safe client. Please confirm before proceeding.

> **[IMPORTANT] Real-Time Orders: WebSockets vs SSE**
> Live order status updates (new → preparing → ready) need a push mechanism. Options: (a) Socket.IO via NestJS WebSocket Gateway, or (b) Server-Sent Events (SSE) via NestJS EventEmitter. **Recommendation: Socket.IO** for bidirectional kitchen/customer communication. Please confirm.

> **[IMPORTANT] Grab/Shopee Data Format**
> The aggregator will consume "dummy JSON" data. Please share or confirm the shape of that JSON so the ingestion schema and parser can be designed accurately. A proposed format is included in Section 4 below.

> **[NOTE] Migration vs Fresh Start**
> **Recommendation: Use `data.ts` as the PostgreSQL seed source** to avoid Firestore export complexity.

---

## Proposed Changes

---

### Phase 1 — Database Schema Design

#### Firestore Collection → PostgreSQL Table Mapping

**Design Decision:** Use `UUID` as primary key type for all tables to:
1. Maintain compatibility with existing string IDs from Firestore during migration.
2. Avoid exposing sequential integer IDs in public URLs (security).
3. Enable distributed ID generation without a DB roundtrip.

#### [NEW] `backend/prisma/schema.prisma`

```prisma
// ENUMS
enum UserRole { WorldAdmin, CountryAdmin, RestaurantAdmin }
enum Status { active, inactive }
enum OrderStatus { new, accepted, preparing, ready, completed, cancelled }
enum PaymentStatus { pending, paid, failed }
enum OrderType { dine_in, take_away }
enum PaymentMethod { cash, card, e_wallet }
enum PrinterStation { kitchen, bar, cashier }
enum MenuItemStation { kitchen, bar }
enum InventoryUnit { kg, liters, units }
enum DeliveryPlatform { GrabFood, ShopeeFood }
enum DeliveryOrderStatus { completed, cancelled, refunded }

// CORE HIERARCHY
model User {
  id           String      @id @default(uuid())
  firebaseUid  String      @unique   // Bridge between Firebase Auth and Postgres
  email        String      @unique
  role         UserRole
  country      Country?    @relation(fields: [countryId], references: [id])
  countryId    String?
  restaurant   Restaurant? @relation(fields: [restaurantId], references: [id])
  restaurantId String?
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
}

model Country {
  id          String       @id @default(uuid())
  name        String       @unique
  status      Status       @default(active)
  restaurants Restaurant[]
  users       User[]
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
}

model Restaurant {
  id              String          @id @default(uuid())
  name            String
  country         Country         @relation(fields: [countryId], references: [id])
  countryId       String
  address         String
  status          Status          @default(active)
  stripeAccountId String?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  users           User[]
  menus           Menu[]
  qrTables        QrTable[]
  orders          Order[]
  printers        Printer[]
  inventoryItems  InventoryItem[]
  deliveryOrders  DeliveryOrder[]
}

// MENU HIERARCHY
model Menu {
  id           String         @id @default(uuid())
  name         String
  restaurant   Restaurant     @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  restaurantId String
  categories   MenuCategory[]
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
}

model MenuCategory {
  id        String     @id @default(uuid())
  name      String
  sortOrder Int        @default(0)
  menu      Menu       @relation(fields: [menuId], references: [id], onDelete: Cascade)
  menuId    String
  items     MenuItem[]
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
}

model MenuItem {
  id          String          @id @default(uuid())
  name        String
  description String?
  price       Decimal         @db.Decimal(10, 2)
  imageUrl    String?
  imageHint   String?
  available   Boolean         @default(true)
  station     MenuItemStation
  category    MenuCategory    @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  categoryId  String
  recipe      Json?           // [{ inventoryItemId, quantity }]
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt
}

// ORDERING
model QrTable {
  id           String     @id @default(uuid())
  tableName    String
  qrUrl        String?
  status       Status     @default(active)
  restaurant   Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  restaurantId String
  orders       Order[]
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
}

model Order {
  id            String        @id @default(uuid())
  restaurant    Restaurant    @relation(fields: [restaurantId], references: [id])
  restaurantId  String
  table         QrTable       @relation(fields: [tableId], references: [id])
  tableId       String
  items         Json          // Immutable snapshot: [{ name, quantity, price, station }]
  totalAmount   Decimal       @db.Decimal(10, 2)
  status        OrderStatus   @default(new)
  paymentStatus PaymentStatus @default(pending)
  orderType     OrderType
  pax           Int           @default(1)
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  transaction   Transaction?
}

model Transaction {
  id            String        @id @default(uuid())
  order         Order         @relation(fields: [orderId], references: [id])
  orderId       String        @unique
  restaurantId  String
  tableId       String
  items         Json
  totalAmount   Decimal       @db.Decimal(10, 2)
  paymentMethod PaymentMethod @default(card)
  pax           Int
  orderType     OrderType
  createdAt     DateTime      @default(now())
}

// HARDWARE
model Printer {
  id           String         @id @default(uuid())
  name         String
  ipAddress    String
  station      PrinterStation
  status       String         @default("offline")
  restaurant   Restaurant     @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  restaurantId String
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
}

// INVENTORY
model InventoryItem {
  id           String        @id @default(uuid())
  name         String
  stock        Decimal       @db.Decimal(10, 3)
  unit         InventoryUnit
  reorderLevel Decimal       @db.Decimal(10, 3)
  supplier     String?
  restaurant   Restaurant    @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  restaurantId String
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
}

// DATA AGGREGATOR
model DeliveryOrder {
  id                 String              @id @default(uuid())
  platform           DeliveryPlatform
  externalOrderId    String
  restaurant         Restaurant          @relation(fields: [restaurantId], references: [id])
  restaurantId       String
  items              Json
  subtotal           Decimal             @db.Decimal(10, 2)
  platformFee        Decimal             @db.Decimal(10, 2) @default(0)
  netRevenue         Decimal             @db.Decimal(10, 2)
  status             DeliveryOrderStatus
  cancellationReason String?
  orderDate          DateTime
  ingestedAt         DateTime            @default(now())

  @@unique([platform, externalOrderId])
  @@index([restaurantId, platform, orderDate])
}
```

**Key Schema Decisions:**

| Decision | Rationale |
|---|---|
| `Order.items` as `Json` | Point-in-time snapshot prevents historical corruption when menu prices change |
| `MenuItem.recipe` as `Json` | Flexible recipe data, not queried relationally |
| `firebaseUid` on `User` | Bridge between Firebase Auth JWT and PostgreSQL records |
| `@@unique([platform, externalOrderId])` | Idempotent re-ingestion of delivery exports |
| `CASCADE` on child relations | Prevents orphan records when a restaurant is deleted |

---

### Phase 2 — Multi-Tenancy Strategy (RBAC)

#### Authentication Flow

```
Browser → Firebase Sign-In → Firebase JWT Token
       → HTTP: Authorization: Bearer <token>
       → NestJS: FirebaseAuthGuard → verify JWT (Firebase Admin SDK)
       → NestJS: UserContextService → lookup User by firebaseUid in PostgreSQL
       → NestJS: RolesGuard → enforce @Roles() decorator
       → Controller → tenancy-scoped Prisma queries
```

#### Data Isolation Rules

| Role | `countryId` enforcement | `restaurantId` enforcement |
|---|---|---|
| **WorldAdmin** | No filter — sees all | No filter — sees all |
| **CountryAdmin** | Filter by own `countryId` | Filter by restaurants in own country |
| **RestaurantAdmin** | N/A | Filter by own `restaurantId` only |

Enforced by a **`TenancyService`** that appends `where` clauses to every Prisma query. Controllers never call Prisma directly.

#### Guard File Structure

```
backend/src/auth/
  ├── firebase-auth.guard.ts    # Verifies Firebase JWT
  ├── roles.guard.ts            # Checks @Roles() decorator
  ├── roles.decorator.ts        # @Roles('WorldAdmin', 'CountryAdmin')
  ├── current-user.decorator.ts # @CurrentUser() param decorator
  └── tenancy.service.ts        # Scoped query helper
```

#### Example — Scoped Query

```typescript
async findAll(user: User): Promise<Restaurant[]> {
  const where: Prisma.RestaurantWhereInput = {};
  if (user.role === 'CountryAdmin')    where.countryId = user.countryId;
  if (user.role === 'RestaurantAdmin') where.id = user.restaurantId;
  return this.prisma.restaurant.findMany({ where });
}
```

---

### Phase 3 — NestJS Module Initialization Sequence

| Step | Module | Depends On | Key Responsibility |
|---|---|---|---|
| 1 | **Config** | — | Load env vars, validate schema |
| 2 | **Prisma** | Config | Database connection singleton |
| 3 | **Auth** | Prisma, Config | Firebase JWT validation, RBAC guards |
| 4 | **Users** | Auth, Prisma | Sync Firebase user to Postgres on first login |
| 5 | **Countries** | Auth, Prisma | CRUD for country hierarchy |
| 6 | **Restaurants** | Auth, Countries, Prisma | Restaurant onboarding & management |
| 7 | **Menus** | Auth, Restaurants, Prisma | Categories, items, image references |
| 8 | **Orders** | Auth, Restaurants, Menus, Prisma | Order lifecycle + WebSocket gateway |
| 9 | **Payments** | Orders, Prisma, Config | Stripe Checkout + Webhook handler |
| 10 | **Printers** | Auth, Restaurants, Prisma | ESC/POS TCP print job dispatch |
| 11 | **Inventory** | Auth, Restaurants, Orders, Prisma | Stock tracking, deduction on completion |
| 12 | **Aggregator** | Auth, Restaurants, Prisma | Delivery data ingestion + reporting |

---

### Phase 4 — Data Aggregator Logic (Grab/Shopee)

#### Proposed Dummy JSON Format

```json
{
  "platform": "GrabFood",
  "restaurantId": "uuid-of-restaurant",
  "exportDate": "2025-05-06",
  "orders": [
    {
      "orderId": "GF-20250506-001",
      "orderDate": "2025-05-06T10:30:00Z",
      "status": "completed",
      "items": [
        { "name": "Pepperoni Pizza", "quantity": 1, "unitPrice": 18.00 },
        { "name": "Mineral Water",   "quantity": 2, "unitPrice": 2.00  }
      ],
      "subtotal": 22.00,
      "platformFee": 2.20,
      "cancellationReason": null
    },
    {
      "orderId": "GF-20250506-002",
      "orderDate": "2025-05-06T11:15:00Z",
      "status": "cancelled",
      "items": [
        { "name": "Margherita Pizza", "quantity": 1, "unitPrice": 16.00 }
      ],
      "subtotal": 16.00,
      "platformFee": 0.00,
      "cancellationReason": "Customer request"
    }
  ]
}
```

#### Processing Logic

```
POST /aggregator/ingest
  1. Validate DTO (class-validator)
  2. Per order: check @@unique([platform, externalOrderId]) → skip if exists
  3. Calculate netRevenue = subtotal - platformFee
  4. INSERT into DeliveryOrder
  5. Return { created: N, skipped: M, errors: [] }
```

#### Analytics Endpoints

| Report | Query Pattern |
|---|---|
| Total Revenue by Platform | `SUM(netRevenue) GROUP BY platform, restaurantId` |
| Cancellation Rate | `COUNT(cancelled) / COUNT(*) * 100` |
| Top Items by Platform | Parse items JSON, GROUP BY item.name |
| Daily Revenue Trend | `SUM(netRevenue) GROUP BY DATE(orderDate)` |

Endpoint: `GET /aggregator/reports?restaurantId=&platform=&from=&to=`

---

## Verification Plan

- **Schema**: `npx prisma migrate dev` + seed from `data.ts` + FK violation checks
- **RBAC**: Sign in as each role, verify scoped responses + 403 on cross-tenant access
- **Modules**: `npm run test` (unit) + `npm run test:e2e` (integration via Supertest)
- **Aggregator**: POST dummy JSON → verify rows created → re-POST → verify idempotency

---

## Task 3 — Post-Approval Checklist

> **Signal Required.** Steps below begin only after explicit approval.

- [ ] `npx @nestjs/cli new backend` — initialize NestJS project
- [ ] Install: `@nestjs/config`, `@prisma/client`, `prisma`, `firebase-admin`, `class-validator`, `@nestjs/websockets`, `socket.io`
- [ ] Write `backend/prisma/schema.prisma`
- [ ] `npx prisma migrate dev --name init`
- [ ] Implement `AuthModule` (FirebaseAuthGuard, RolesGuard, TenancyService)
- [ ] Implement `UsersModule`
- [ ] Implement `CountriesModule`, `RestaurantsModule`, `MenusModule`
- [ ] Implement `OrdersModule` + WebSocket Gateway
- [ ] Implement `PaymentsModule` (Stripe Checkout + Webhook)
- [ ] Implement `PrintersModule` (ESC/POS TCP)
- [ ] Implement `InventoryModule` (stock deduction on order completion)
- [ ] Implement `AggregatorModule` (ingest + reports)
- [ ] Write `backend/prisma/seed.ts` from `src/lib/data.ts`
- [ ] Create `docker-compose.yml` for local PostgreSQL
- [ ] Unit + e2e tests
