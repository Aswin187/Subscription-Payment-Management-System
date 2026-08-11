# Subscription & Payment Management System

This is a production-quality, full-stack Subscription & Payment Management System. The project includes role-based access control (RBAC), customer directory administration, subscription plan tiering, and a real Razorpay Test Mode checkout loop with webhook integration and signature-verified webhook idempotency.

---

## 1. Project Overview & Architecture

The application is built as a monorepo consisting of:
- **`backend/`**: A Node.js & Express REST API written in TypeScript using Sequelize ORM.
- **`frontend/`**: A Next.js (App Router) client application written in TypeScript and styled with Tailwind CSS.

### System Architecture Flow:
```
[ Customer Client ] ────( JWT Auth )────> [ Express API Backend ]
        │                                        │
 (Razorpay Checkout)                      (Sequelize ORM)
        │                                        │
        ▼                                        ▼
[ Razorpay Gateway ] ───( Webhook Event )──> [ Webhook Handler ]
```

---

## 2. Technology Stack
- **Frontend**: Next.js 15+, React 19, TypeScript, Tailwind CSS v4, Zustand (state management), React Hook Form, Zod (validation), Axios (client network services)
- **Backend**: Node.js, Express.js, TypeScript, Sequelize ORM, bcryptjs (password hashing), jsonwebtoken (auth), express-rate-limit
- **Database**: MySQL (for production) and SQLite fallback (for instant zero-configuration local execution)
- **Testing**: Jest, Supertest

---

## 3. Project Structure
```
subscription-payment-management/
├── docker-compose.yml
├── .gitignore
├── README.md
│
├── backend/
│   ├── src/
│   │   ├── config/       # Sequelize database connection config
│   │   ├── controllers/  # API route action handlers
│   │   ├── middleware/   # JWT verification, RBAC rules, error handling, rate limiting
│   │   ├── models/       # Sequelize DB models and relations
│   │   ├── routes/       # Route paths binding controllers
│   │   ├── validators/   # Zod request validators
│   │   ├── utils/        # Errors, seeding and DB initialization scripts
│   │   ├── app.ts        # Express setup
│   │   └── server.ts     # HTTP server launcher
│   ├── migrations/       # Database SQL schema migrations
│   ├── seeders/          # Database seeding scripts for plans and default users
│   ├── tests/            # Jest / Supertest integration test suites
│   ├── Dockerfile
│   └── package.json
│
└── frontend/
    ├── app/              # Next.js App Router views (login, dashboard, pages)
    ├── components/       # Reusable layout and custom UI components
    ├── services/         # Axios API connection handlers
    ├── store/            # Zustand authentication store
    ├── types/            # TypeScript models
    ├── Dockerfile
    └── package.json
```

---

## 4. Setup Instructions & Environment Variables

### Environment Configuration
Create a `.env` file in the `backend/` directory. Refer to [backend/.env.example](file:///c:/Users/aswin/OneDrive/Aswin/Projects/AI%20Sass%20App/subscription-payment-management/backend/.env.example):
```env
NODE_ENV=development
PORT=5000

# Database Configuration (Defaults to SQLite if DB_HOST is blank)
DB_DIALECT=sqlite
# DB_HOST=localhost
# DB_PORT=3306
# DB_NAME=subscription_db
# DB_USER=root
# DB_PASSWORD=

JWT_SECRET=super_secret_jwt_key_phrase_for_testing
JWT_EXPIRES_IN=1d

RAZORPAY_KEY_ID=rzp_test_xxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=webhook_secret_phrase

FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

> [!NOTE]
> **Zero-Configuration Fallback**
> If `DB_DIALECT` is set to `sqlite` or `DB_HOST` is left blank, the application automatically mounts a local file-based database `database.sqlite` in the workspace root. This enables you to run the server immediately without running a MySQL instance.

---

## 5. Running the Application

### Option A: Local Run (Recommended)
1. **Initialize Backend**:
   ```bash
   cd backend
   npm install
   # Tables sync and default data seeds automatically on server startup
   npm run dev
   ```
2. **Initialize Frontend**:
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```
   *Visit the client in your browser at `http://localhost:3000`.*

### Option B: Docker Compose
Run both services in production mode via Docker:
```bash
docker-compose up --build
```

---

## 6. Database Migrations, Seeding & Indexing

### Migrations & Seeding
The application creates the following tables:
1. `customers` (customer profiles)
2. `users` (credentials and role mappings)
3. `plans` (subscription tiers)
4. `subscriptions` (billing cycles)
5. `payments` (transaction logs)
6. `webhook_events` (processed events registry for idempotency)

- If running locally, database tables and seeders auto-populate on server launch via the database initializer.
- Alternatively, you can run migrations manually using Sequelize CLI:
  ```bash
  cd backend
  npx sequelize-cli db:migrate
  npx sequelize-cli db:seed:all
  ```

### Database Indexing Strategy
To ensure optimal query performance, the following indexes are defined:
- **`users.email`**: Unique index for \(O(1)\) lookup during login.
- **`customers.email`**: Unique index to prevent duplicate accounts.
- **`customers.status`, `customers.createdAt`**: Performance index for lists sorting and filters.
- **`subscriptions.customerId`, `subscriptions.planId`**: Foreign keys index to prevent full-table scans during joins.
- **`subscriptions.status`, `subscriptions.nextBillingDate`**: Index for cron jobs and status filtering.
- **`payments.orderId`, `payments.paymentId`**: Unique index to optimize transaction lookups (critical for webhook validation).

---

## 7. Authentication & RBAC

We enforce three primary roles:
1. **`ADMIN`**: Full platform control (Create/Edit/Delete customers, view payments, manage subscriptions).
2. **`MANAGER`**: Operations control (Create/Edit customers, view payments, manage subscriptions). Cannot delete customers.
3. **`CUSTOMER`**: Read/write own profile, create/cancel own subscriptions, and pay own invoices. Denied access to other customer resources.

### Default Seeding Accounts:
- **Admin**: `admin@example.com` / `Password123!`
- **Manager**: `manager@example.com` / `Password123!`
- **Customer**: `customer@example.com` / `Password123!`

---

## 8. Webhook Idempotency Approach

Razorpay delivers webhook events asynchronously (e.g. `payment.captured`). In production, webhook events may trigger multiple times due to retry policies or network timeouts.

To prevent double-capturing and duplicate database adjustments, we implement a strict **Idempotency Registry**:
1. When a webhook arrives, we verify the `x-razorpay-signature` against the payload.
2. We wrap the insert of the `id` (Razorpay's unique event ID, e.g. `evt_xxx`) into the `webhook_events` table.
3. Because the `id` has a **Primary Key/Unique Constraint** in the database:
   - **First Attempt**: Inserts successfully. Transaction continues, payment updates to `SUCCESS`, subscription switches to `ACTIVE`.
   - **Duplicate Attempt**: Database throws a unique constraint collision error. The catcher logs the event and immediately exits with a `200 OK` response without modifying the database.
   - **Concurrent Attempts**: The database locks the index range. Only one transaction succeeds, preventing race conditions under high concurrency.

---

## 9. API Documentation

All routes require a `Authorization: Bearer <JWT_TOKEN>` header unless noted.

### Authentication
#### Login
- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Auth required**: None (Rate limited: Max 10 requests per 15 minutes)
- **Request Body**:
  ```json
  {
    "email": "admin@example.com",
    "password": "Password123!"
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "token": "JWT_TOKEN_STRING",
      "user": {
        "id": 1,
        "name": "Admin",
        "email": "admin@example.com",
        "role": "ADMIN"
      }
    }
  }
  ```

---

### Customers
#### List Customers (Admin/Manager)
- **URL**: `/api/customers`
- **Method**: `GET`
- **Query Params**: `page=1`, `limit=10`, `search=John`, `status=ACTIVE`
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "customers": [...],
      "pagination": { "total": 12, "page": 1, "limit": 10, "totalPages": 2 }
    }
  }
  ```

#### Create Customer (Admin/Manager)
- **URL**: `/api/customers`
- **Method**: `POST`
- **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "9876543210"
  }
  ```
- **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": { "id": 2, "name": "Jane Doe", "email": "jane@example.com", ... }
  }
  ```

#### Delete Customer (Admin Only)
- **URL**: `/api/customers/:id`
- **Method**: `DELETE`
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": { "message": "Customer deleted successfully" }
  }
  ```

---

### Subscriptions
#### Create Subscription (All roles)
- **URL**: `/api/subscriptions`
- **Method**: `POST`
- **Request Body**:
  ```json
  {
    "customerId": 1,
    "planId": 2
  }
  ```
- **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": { "id": 5, "status": "PENDING", "amount": 999, "plan": "Pro", ... }
  }
  ```

#### Cancel Subscription (All roles)
- **URL**: `/api/subscriptions/:id/cancel`
- **Method**: `PUT`
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": { "id": 5, "status": "CANCELLED", ... }
  }
  ```

---

### Payments
#### Create Razorpay Order (All roles)
- **URL**: `/api/payments/create-order`
- **Method**: `POST`
- **Request Body**:
  ```json
  {
    "subscriptionId": 5
  }
  ```
- **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "orderId": "order_xxxx",
      "amount": 99900,
      "currency": "INR",
      "key": "rzp_test_xxxx",
      "isMock": false
    }
  }
  ```

#### Verify Payment Signature (All roles)
- **URL**: `/api/payments/verify`
- **Method**: `POST`
- **Request Body**:
  ```json
  {
    "razorpay_order_id": "order_xxxx",
    "razorpay_payment_id": "pay_xxxx",
    "razorpay_signature": "sig_xxxx"
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": { "message": "Payment verified and subscription activated successfully" }
  }
  ```

---

### Webhooks
#### Razorpay Event Webhook
- **URL**: `/api/webhooks/razorpay`
- **Method**: `POST`
- **Auth required**: None (signature verified via headers)
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Webhook payment.captured handled successfully"
  }
  ```

---

## 10. Testing Approach

Integration testing is performed using **Jest** and **Supertest** against an in-memory SQLite database setup. Tests cover:
1. User login credentials validation, rate limits, and JWT generation.
2. Customer creation, fetching, validation schemas, and duplicate email blocks.
3. Subscription initialization, billing date calculation, and price constraints.
4. Razorpay order mock creation, payment signature verification, and transaction updates.
5. Webhook event signature verification and duplicate webhook event idempotency block.

To run the test suite:
```bash
cd backend
npm test
```

---

## 11. Known Limitations & Future Improvements
1. **Mock Gateway Toggle**: The checkout simulates success automatically if test keys are omitted. In production, this fallback is disabled.
2. **Billing cycle trigger**: Currently calculated statically (+30 days). A background scheduler (e.g. Node-Cron or BullMQ queue) should be configured to run daily to detect expired contracts and transition statuses.
3. **Refund support**: `/api/payments/:id/refund` is designed in schemas, but integration is pending Razorpay gateway refunds API bindings.
