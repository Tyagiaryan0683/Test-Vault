# 9. Folder Structure (Production Ready)

---

## 9.1 Complete Directory Tree

```
testvault-api/
│
├── src/
│   │
│   ├── config/                    # Application configuration
│   │   ├── index.js               # Central config loader (reads .env)
│   │   ├── database.js            # MongoDB connection setup + event handlers
│   │   ├── cors.js                # CORS whitelist configuration
│   │   ├── rateLimiter.js         # Rate limiting rules (tiered)
│   │   ├── mail.js                # NodeMailer transporter setup
│   │   └── socket.js              # Socket.IO initialization
│   │
│   ├── models/                    # Mongoose schema definitions
│   │   ├── User.js
│   │   ├── Organization.js
│   │   ├── SubscriptionPlan.js
│   │   ├── Project.js
│   │   ├── TestSuite.js
│   │   ├── TestCase.js
│   │   ├── TestRun.js
│   │   ├── RunExecutionResult.js
│   │   ├── ActivityLog.js
│   │   ├── Notification.js
│   │   └── plugins/               # Shared Mongoose plugins
│   │       ├── softDelete.js      # Adds isDeleted, deletedAt, pre-find hook
│   │       ├── timestamps.js      # Custom timestamp logic if needed
│   │       └── toJSON.js          # Transform _id → id, remove __v
│   │
│   ├── routes/                    # Express route definitions
│   │   ├── index.js               # Route aggregator (mounts all modules)
│   │   ├── auth.routes.js
│   │   ├── organization.routes.js
│   │   ├── project.routes.js
│   │   ├── suite.routes.js
│   │   ├── testCase.routes.js
│   │   ├── testRun.routes.js
│   │   ├── execution.routes.js
│   │   ├── dashboard.routes.js
│   │   ├── notification.routes.js
│   │   └── subscription.routes.js
│   │
│   ├── controllers/               # Request handlers (thin layer)
│   │   ├── auth.controller.js
│   │   ├── organization.controller.js
│   │   ├── project.controller.js
│   │   ├── suite.controller.js
│   │   ├── testCase.controller.js
│   │   ├── testRun.controller.js
│   │   ├── execution.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── notification.controller.js
│   │   └── subscription.controller.js
│   │
│   ├── services/                  # Business logic layer
│   │   ├── auth.service.js        # Signup, login, token management
│   │   ├── organization.service.js
│   │   ├── project.service.js
│   │   ├── suite.service.js
│   │   ├── testCase.service.js
│   │   ├── testRun.service.js
│   │   ├── execution.service.js   # Execute test cases, compute results
│   │   ├── dashboard.service.js   # Aggregation pipelines
│   │   ├── notification.service.js
│   │   ├── subscription.service.js
│   │   ├── mail.service.js        # Email template rendering + sending
│   │   └── activityLog.service.js # Audit trail creation
│   │
│   ├── middlewares/               # Express middleware functions
│   │   ├── auth.middleware.js     # JWT verification, attach req.user
│   │   ├── role.middleware.js     # Role-based access control check
│   │   ├── ownership.middleware.js # Tenant isolation enforcement
│   │   ├── validate.middleware.js # Runs Joi/express-validator schemas
│   │   ├── rateLimiter.middleware.js # Per-route rate limiting
│   │   ├── errorHandler.middleware.js # Global error handler
│   │   ├── notFound.middleware.js # 404 catch-all
│   │   └── requestLogger.middleware.js # HTTP request logging
│   │
│   ├── validators/                # Input validation schemas
│   │   ├── auth.validator.js      # Signup, login, reset schemas
│   │   ├── organization.validator.js
│   │   ├── project.validator.js
│   │   ├── suite.validator.js
│   │   ├── testCase.validator.js
│   │   ├── testRun.validator.js
│   │   ├── execution.validator.js
│   │   ├── notification.validator.js
│   │   ├── subscription.validator.js
│   │   └── common.validator.js    # Shared rules (objectId, pagination)
│   │
│   ├── utils/                     # Utility functions
│   │   ├── AppError.js            # Custom error class
│   │   ├── catchAsync.js          # Async error wrapper for controllers
│   │   ├── apiResponse.js         # Standardized response formatter
│   │   ├── tokenUtils.js          # JWT sign, verify, decode helpers
│   │   ├── hashUtils.js           # bcrypt + SHA-256 helpers
│   │   ├── paginationHelper.js    # Parse page/limit, build pagination meta
│   │   ├── slugify.js             # URL-safe slug generator
│   │   ├── constants.js           # Enums, status codes, role constants
│   │   └── logger.js              # Winston logger configuration
│   │
│   ├── jobs/                      # Scheduled/background tasks
│   │   ├── scheduler.js           # Job scheduler setup (node-cron)
│   │   ├── cleanExpiredTokens.js  # Remove expired verification/reset tokens
│   │   ├── subscriptionReminder.js # Email orgs with expiring subscriptions
│   │   ├── overdueRunNotifier.js  # Notify testers about overdue test runs
│   │   └── activityLogArchiver.js # Archive old logs to cold storage
│   │
│   ├── templates/                 # Email templates
│   │   ├── verifyEmail.hbs        # Email verification template
│   │   ├── resetPassword.hbs      # Password reset template
│   │   ├── testerInvitation.hbs   # Tester invitation template
│   │   ├── testRunAssigned.hbs    # Run assignment notification
│   │   ├── testRunCompleted.hbs   # Run completion notification
│   │   └── subscriptionExpiring.hbs
│   │
│   └── app.js                     # Express app setup (middleware chain)
│
├── logs/                          # Log files (gitignored)
│   ├── error.log
│   ├── combined.log
│   └── access.log
│
├── tests/                         # Test files
│   ├── unit/
│   │   ├── services/
│   │   ├── middlewares/
│   │   └── utils/
│   ├── integration/
│   │   ├── auth.test.js
│   │   ├── project.test.js
│   │   └── execution.test.js
│   ├── fixtures/                  # Test data factories
│   │   ├── user.fixture.js
│   │   ├── project.fixture.js
│   │   └── testCase.fixture.js
│   └── setup.js                   # Test DB connection, cleanup
│
├── .env.example                   # Environment variable template
├── .env                           # Local env vars (gitignored)
├── .gitignore
├── .eslintrc.js                   # ESLint configuration
├── .prettierrc                    # Prettier configuration
├── package.json
├── server.js                      # Entry point (starts server + DB)
└── README.md
```

---

## 9.2 Folder Responsibilities

### `/config` — Application Configuration

| File | Responsibility |
|------|---------------|
| `index.js` | Loads `.env`, exports typed config object with defaults and validation |
| `database.js` | `mongoose.connect()` with retry logic, connection event handlers (connected, error, disconnected) |
| `cors.js` | Exports CORS options with environment-specific origin whitelist |
| `rateLimiter.js` | Defines tiered rate limit configurations (auth, write, read, global) |
| `mail.js` | Creates and exports NodeMailer transporter (SMTP config from env) |
| `socket.js` | Socket.IO server initialization, auth middleware for WebSocket, room management |

### `/models` — Data Layer

| Responsibility |
|---------------|
| Mongoose schema definitions with field validations |
| Pre/post hooks (password hashing, slug generation, soft-delete filtering) |
| Static methods (`findActiveByOrg`, `softDelete`) |
| Instance methods (`comparePassword`, `generateAuthToken`) |
| Virtual fields (`executionPercentage`, `isLocked`) |
| Shared plugins for cross-cutting concerns (soft delete, JSON transforms) |

### `/routes` — HTTP Routing

| Responsibility |
|---------------|
| Define URL patterns and HTTP methods |
| Chain middleware in correct order: `auth → role → ownership → validate → controller` |
| Group related routes by module |
| `index.js` mounts all route modules under `/api` prefix |

### `/controllers` — Request/Response Handling

| Responsibility |
|---------------|
| Extract data from `req.body`, `req.params`, `req.query` |
| Call appropriate service method |
| Format HTTP response with correct status code |
| **Must NOT contain business logic** — delegate to services |
| Wrapped in `catchAsync` for automatic error forwarding |

### `/services` — Business Logic

| Responsibility |
|---------------|
| Core business rules and validations |
| Subscription limit checks |
| Multi-model orchestration (transactions) |
| Activity log creation |
| Notification triggering |
| Email sending coordination |
| **The only layer that "knows" business rules** |

### `/middlewares` — Cross-Cutting Concerns

| Middleware | Responsibility |
|-----------|---------------|
| `auth` | Verify JWT, fetch user, attach to `req.user` |
| `role` | Check `req.user.role` against allowed roles |
| `ownership` | Fetch resource, verify `organizationId` matches |
| `validate` | Run validation schema, return 400 on failure |
| `rateLimiter` | Enforce request limits per IP/user |
| `errorHandler` | Catch all errors, format response, log |
| `notFound` | 404 handler for unmatched routes |
| `requestLogger` | Log every HTTP request (method, URL, status, duration) |

### `/validators` — Input Validation Schemas

| Responsibility |
|---------------|
| Define Joi or express-validator schemas for each endpoint |
| Validate body, query params, URL params |
| Provide clear error messages per field |
| `common.validator.js` holds reusable rules (ObjectId format, pagination params) |

### `/utils` — Utility Functions

| Utility | Purpose |
|--------|---------|
| `AppError` | Custom error class with statusCode and errorCode |
| `catchAsync` | Wraps async controller functions to forward errors to error handler |
| `apiResponse` | Standardizes `{ success, message, data, pagination }` format |
| `tokenUtils` | Sign/verify JWTs, generate random tokens |
| `hashUtils` | bcrypt hash/compare, SHA-256 for tokens |
| `paginationHelper` | Parse `page`/`limit` from query, build pagination metadata |
| `constants` | Centralized enums (ROLES, STATUSES, PRIORITIES, ACTION_TYPES) |
| `logger` | Winston logger setup with transports (console, file, rotation) |

### `/jobs` — Background & Scheduled Tasks

| Job | Schedule | Purpose |
|-----|----------|---------|
| `cleanExpiredTokens` | Daily at 2 AM | Remove expired email verification and password reset tokens |
| `subscriptionReminder` | Daily at 9 AM | Email organizations 7 days before subscription expiry |
| `overdueRunNotifier` | Every 6 hours | Notify testers about runs past their due date |
| `activityLogArchiver` | Weekly | Move logs older than 90 days to archive collection |

### `/templates` — Email Templates

| Responsibility |
|---------------|
| Handlebars (`.hbs`) templates for all transactional emails |
| Consistent branding and design across all emails |
| Dynamic data injection (user name, OTP, links, dates) |
| Responsive HTML email layout |

---

## 9.3 Environment Variables (`.env.example`)

```env
# Server
NODE_ENV=development
PORT=5000
API_BASE_URL=http://localhost:5000
FRONTEND_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/testvault
MONGODB_URI_TEST=mongodb://localhost:27017/testvault_test

# JWT
JWT_ACCESS_SECRET=your-access-secret-min-256-bits
JWT_REFRESH_SECRET=your-refresh-secret-min-256-bits
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM="TestVault <noreply@testvault.app>"

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=debug
LOG_DIR=./logs

# Socket.IO
SOCKET_CORS_ORIGIN=http://localhost:3000
```

---

## 9.4 Key Architectural Principles

| Principle | Implementation |
|-----------|---------------|
| **Separation of Concerns** | Routes → Controllers → Services → Models (no layer skipping) |
| **Single Responsibility** | Each file has one job; each function does one thing |
| **DRY** | Shared plugins, common validators, utility functions |
| **Fail Fast** | Validate input at the edge (middleware), before hitting business logic |
| **Defense in Depth** | Security at every layer (middleware, service, model, DB indexes) |
| **12-Factor App** | Config from env vars, stateless processes, explicit dependencies |
| **Testability** | Services decoupled from HTTP layer, injectable dependencies |
| **Observability** | Structured logging, request IDs, audit trails |
