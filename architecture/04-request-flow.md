# 4. Backend Request Flow Design

---

## 4.1 Request Processing Pipeline

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT REQUEST                               │
│                 (HTTP Method + Route + Headers + Body)               │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  1. RATE LIMITER                                                    │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Check IP-based request count against window limit         │ │
│     │ • Auth endpoints: 5 requests / 15 min (stricter)            │ │
│     │ • General API: 100 requests / 15 min                        │ │
│     │ • Exceeded? → 429 "Too Many Requests"                       │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  2. GLOBAL MIDDLEWARE (app-level, runs on every request)            │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • helmet() → Security headers                               │ │
│     │ • cors() → Origin whitelist                                 │ │
│     │ • express.json({ limit: '10kb' }) → Body parser + size cap  │ │
│     │ • mongoSanitize() → Strip $ and . from input                │ │
│     │ • hpp() → Prevent HTTP parameter pollution                  │ │
│     │ • requestLogger → Log method, route, IP, timestamp          │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  3. ROUTE MATCHER                                                   │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Express Router matches URL pattern + HTTP method           │ │
│     │ • No match? → 404 "Route not found"                         │ │
│     │ • Matched → Execute route-specific middleware chain          │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  4. AUTH MIDDLEWARE (route-specific, only on protected routes)       │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Extract Bearer token from Authorization header             │ │
│     │ • Verify JWT signature and expiration                        │ │
│     │ • Decode payload: { userId, role, organizationId }           │ │
│     │ • Fetch user from DB → Verify active + not deleted           │ │
│     │ • Attach req.user = { _id, name, email, role, orgId }       │ │
│     │ • Failure at any step → 401 "Unauthorized"                   │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  5. ROLE MIDDLEWARE                                                 │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Check req.user.role against allowed roles for this route   │ │
│     │ • roleCheck('ORG') → Only ORG admins can proceed             │ │
│     │ • roleCheck('ORG', 'TESTER') → Both roles allowed            │ │
│     │ • Unauthorized role → 403 "Insufficient permissions"         │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  6. OWNERSHIP MIDDLEWARE (tenant isolation)                          │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Extract resource ID from req.params (e.g., :projectId)     │ │
│     │ • Fetch resource from DB                                      │ │
│     │ • Compare resource.organizationId === req.user.organizationId│ │
│     │ • Mismatch → 403 "Access denied" (prevents horizontal       │ │
│     │   privilege escalation — User A can't access User B's data)  │ │
│     │ • Match → Attach resource to req.resource for controller     │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  7. VALIDATOR MIDDLEWARE                                            │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Validate req.body / req.query / req.params                 │ │
│     │ • Use Joi or express-validator schemas                       │ │
│     │ • Invalid input → 400 with structured error messages         │ │
│     │ • { errors: [{ field: "name", message: "required" }] }       │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  8. CONTROLLER                                                      │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Thin layer — extracts data from req, calls service         │ │
│     │ • Handles HTTP-specific concerns only                        │ │
│     │ • Calls: const result = await projectService.create(data)    │ │
│     │ • Formats response: res.status(201).json({ success, data })  │ │
│     │ • Does NOT contain business logic                            │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  9. SERVICE LAYER                                                   │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Contains ALL business logic                                │ │
│     │ • Validates business rules (subscription limits, etc.)       │ │
│     │ • Orchestrates multiple model operations                     │ │
│     │ • Handles transactions (session-based for multi-doc ops)     │ │
│     │ • Creates ActivityLog entries                                │ │
│     │ • Triggers notifications                                     │ │
│     │ • Throws custom AppError on failure                          │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  10. MODEL (Mongoose ODM)                                           │
│     ┌─────────────────────────────────────────────────────────────┐ │
│     │ • Mongoose schema definitions with validations               │ │
│     │ • Pre/post hooks (hash password, auto-slugify, etc.)         │ │
│     │ • Static methods (findActiveByOrg, softDelete, etc.)         │ │
│     │ • Instance methods (comparePassword, etc.)                   │ │
│     │ • Virtual fields (fullName, executionPercentage, etc.)       │ │
│     │ • Default query filter: { isDeleted: false }                 │ │
│     └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│  11. DATABASE (MongoDB)  →  Response bubbles back up                │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4.2 Tenant Isolation Strategy

### Principle: Every data query MUST be scoped by `organizationId`

```
// WRONG — allows cross-tenant access
const project = await Project.findById(projectId);

// CORRECT — tenant-scoped query
const project = await Project.findOne({
  _id: projectId,
  organizationId: req.user.organizationId,
  isDeleted: false
});
```

### Implementation Layers:

| Layer | Mechanism |
|-------|-----------|
| **Middleware** | Ownership middleware validates `resource.organizationId === req.user.organizationId` before controller runs |
| **Service** | Every service method accepts `organizationId` as parameter and includes it in all queries |
| **Model** | Mongoose query middleware (pre-find hooks) can auto-inject `organizationId` filter |
| **Index** | All collection indexes include `organizationId` as the first field in compound indexes |

### Horizontal Privilege Escalation Prevention:

```
Scenario: Tester from Org-A tries to access Project from Org-B

1. Tester sends: GET /api/projects/PROJECT_ID_FROM_ORG_B
2. Auth Middleware: ✅ Token valid (Tester from Org-A)
3. Ownership Middleware:
   - Fetches Project by PROJECT_ID_FROM_ORG_B
   - Project.organizationId = "Org-B"
   - req.user.organizationId = "Org-A"
   - Org-B ≠ Org-A → 403 "Access denied"
4. Request BLOCKED ✅
```

---

## 4.3 Soft Delete Implementation

### Model-Level Pre-hooks:

```
// Applied to ALL schemas via a shared plugin
schema.pre(/^find/, function(next) {
  // Auto-exclude soft-deleted documents
  if (!this.getOptions().includeDeleted) {
    this.where({ isDeleted: false });
  }
  next();
});
```

### Soft Delete Method (shared static):

```
schema.statics.softDelete = async function(id, deletedBy) {
  return this.findByIdAndUpdate(id, {
    isDeleted: true,
    deletedAt: new Date(),
    deletedBy: deletedBy
  });
};
```

### Cascade Rules:
- Deleting a **Project** → soft-deletes all Suites, Cases, and Runs under it
- Deleting a **Suite** → soft-deletes all Cases under it
- Deleting a **TestRun** → soft-deletes all RunExecutionResults under it
- Deleting an **Organization** → soft-deletes all Users, Projects, and downstream entities

---

## 4.4 Error Handling Pattern

### Custom AppError Class:

```
class AppError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;      // HTTP status (400, 401, 403, 404, 500)
    this.errorCode = errorCode;        // App-specific code: 'RESOURCE_NOT_FOUND'
    this.isOperational = true;         // Distinguishes from programming errors
  }
}
```

### Global Error Handler Middleware:

```
(err, req, res, next) => {
  // Log error
  logger.error({
    message: err.message,
    statusCode: err.statusCode,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    userId: req.user?._id
  });

  // Operational error → send structured response
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.errorCode,
        message: err.message
      }
    });
  }

  // Programming error → generic 500
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong'
    }
  });
}
```

### Standard Error Codes:

| Code | HTTP Status | Meaning |
|------|-------------|---------|
| `VALIDATION_ERROR` | 400 | Invalid input data |
| `UNAUTHENTICATED` | 401 | Missing or invalid token |
| `FORBIDDEN` | 403 | Valid token but insufficient permissions |
| `RESOURCE_NOT_FOUND` | 404 | Entity doesn't exist or is soft-deleted |
| `CONFLICT` | 409 | Duplicate resource (email, project key, etc.) |
| `LIMIT_EXCEEDED` | 403 | Subscription limit reached |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## 4.5 Logging Strategy

### Log Levels:

| Level | Usage |
|-------|-------|
| `error` | Unhandled exceptions, DB connection failures, critical failures |
| `warn` | Rate limit hits, failed login attempts, deprecated API usage |
| `info` | Successful operations, server start, user actions |
| `debug` | Query details, middleware execution, variable states (dev only) |

### Structured Log Format (JSON):

```json
{
  "timestamp": "2026-04-09T14:30:00Z",
  "level": "info",
  "message": "Project created",
  "service": "testvault-api",
  "requestId": "uuid-v4",
  "userId": "ObjectId",
  "organizationId": "ObjectId",
  "method": "POST",
  "url": "/api/projects",
  "statusCode": 201,
  "responseTime": "45ms",
  "ip": "192.168.1.1"
}
```

### Tools:
- **Winston** — Primary logging library
- **Morgan** — HTTP request logging (piped to Winston)
- **Log rotation** — Daily rotation, 30-day retention, max 20MB per file

---

## 4.6 Audit Trail Mechanism

Every state-changing operation creates an `ActivityLog` entry:

```
// In service layer after successful mutation:
await ActivityLog.create({
  organizationId: req.user.organizationId,
  userId: req.user._id,
  action: 'PROJECT_CREATED',
  entityType: 'PROJECT',
  entityId: newProject._id,
  description: `Project "${newProject.name}" created`,
  metadata: {
    projectName: newProject.name,
    projectKey: newProject.key
  },
  ipAddress: req.ip,
  userAgent: req.headers['user-agent']
});
```

### Audit Log Rules:
- **Immutable** — No updates or deletes allowed on ActivityLog
- **Tenant-scoped** — Always includes `organizationId`
- **Indexed** — Compound indexes for fast querying by org + time
- **Retained** — Minimum 90 days, archivable to cold storage
