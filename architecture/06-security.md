# 6. Security Layer Design

---

## 6.1 JWT Strategy

### Dual-Token Architecture

```
┌───────────────────────────────────────────────────────────┐
│                   ACCESS TOKEN                             │
│  Algorithm: HS256 (HMAC) or RS256 (RSA asymmetric)         │
│  Secret: JWT_ACCESS_SECRET (env variable, min 256 bits)    │
│  Expiry: 15 minutes                                        │
│  Payload: { userId, email, role, organizationId, iat, exp }│
│  Storage: Client-side memory only                          │
│  Purpose: Authenticate every API request                   │
└───────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────┐
│                   REFRESH TOKEN                            │
│  Algorithm: HS256 (separate secret)                        │
│  Secret: JWT_REFRESH_SECRET (different from access secret) │
│  Expiry: 7 days                                            │
│  Payload: { userId, tokenVersion, iat, exp }               │
│  Storage: HttpOnly + Secure + SameSite=Strict cookie       │
│  DB Storage: SHA-256 hash stored in User document          │
│  Purpose: Obtain new access tokens silently                │
└───────────────────────────────────────────────────────────┘
```

### Why Two Secrets?
- Compromising one secret does not compromise the other
- Refresh tokens can be independently rotated/invalidated
- Different signing algorithms can be used for each

### Token Payload — Minimal Data Only

```json
// ACCESS TOKEN payload
{
  "userId": "663f1a...",
  "email": "admin@company.com",
  "role": "ORG",
  "organizationId": "663f1b...",
  "iat": 1712667600,
  "exp": 1712668500
}
```

> **Never include** sensitive data (password hashes, personal data, subscription details) in JWT payloads — they are base64-encoded, not encrypted.

---

## 6.2 Refresh Token Rotation

### Flow:

```
1. Client calls POST /api/auth/refresh-token with current refresh token
2. Server verifies JWT signature
3. Server hashes the provided token and compares with stored hash in DB
4. If match:
   a. Generate NEW access token
   b. Generate NEW refresh token
   c. Hash new refresh token → store in DB (overwrite old hash)
   d. Return both new tokens
5. If mismatch (token already used / stolen):
   a. INVALIDATE all refresh tokens for this user
   b. Return 401 → Force full re-authentication
   c. Log security event: REFRESH_TOKEN_REUSE_DETECTED
```

### Why Rotation Matters:

```
Scenario: Attacker steals refresh token

Timeline without rotation:
  Attacker uses stolen token ✅ → Gets access for 7 days
  
Timeline WITH rotation:
  Attacker uses stolen token first → Gets new tokens
  Legitimate user tries to use old token → FAILS (already rotated)
  Server detects reuse → Invalidates ALL tokens
  Attacker's new tokens also invalidated ✅
  Both parties forced to re-login → Attacker locked out
```

---

## 6.3 Password Hashing (bcrypt)

### Configuration:

| Parameter | Value | Reason |
|-----------|-------|--------|
| Algorithm | bcrypt | Purpose-built for passwords, GPU-resistant |
| Salt Rounds | 12 | ~300ms per hash (balance between security and UX) |
| Min Password Length | 8 characters | OWASP recommendation |
| Complexity | 1 uppercase + 1 number + 1 special char | Strength enforcement |

### Implementation Rules:
- **Hash on create** — Pre-save Mongoose hook
- **Hash on update** — Only if password field is modified (`this.isModified('password')`)
- **Compare securely** — Use `bcrypt.compare()` (constant-time comparison, prevents timing attacks)
- **Never log passwords** — Strip password field from all log output
- **Never return passwords** — Mongoose `select: false` on password field, or use `.select('-password')` on queries

---

## 6.4 Rate Limiting

### Strategy: Tiered rate limits based on endpoint sensitivity

```
┌────────────────────────────────────────────────────────────┐
│  TIER 1 — AUTH ENDPOINTS (Highest Risk)                     │
│  Routes: /api/auth/login, /api/auth/signup,                 │
│          /api/auth/forgot-password                          │
│  Limit: 5 requests per 15 minutes per IP                    │
│  Window: Sliding window                                     │
│  On exceed: 429 + Retry-After header                        │
│  Store: In-memory (express-rate-limit) or Redis             │
├────────────────────────────────────────────────────────────┤
│  TIER 2 — WRITE ENDPOINTS (Medium Risk)                     │
│  Routes: POST, PUT, PATCH, DELETE operations                │
│  Limit: 30 requests per 15 minutes per user                 │
│  Keyed by: userId (from JWT)                                │
├────────────────────────────────────────────────────────────┤
│  TIER 3 — READ ENDPOINTS (Low Risk)                         │
│  Routes: GET operations                                     │
│  Limit: 100 requests per 15 minutes per user                │
│  Keyed by: userId (from JWT)                                │
├────────────────────────────────────────────────────────────┤
│  TIER 4 — GLOBAL FALLBACK                                   │
│  All routes                                                 │
│  Limit: 200 requests per 15 minutes per IP                  │
│  Purpose: DDoS basic protection                             │
└────────────────────────────────────────────────────────────┘
```

### Account Lockout (separate from rate limiting):

| Event | Action |
|-------|--------|
| 5 failed login attempts | Lock account for 30 minutes |
| 10 failed attempts (cumulative) | Lock account and email owner |
| Password reset | Reset failed attempt counter |

---

## 6.5 Input Validation

### Strategy: Validate at TWO levels

**Level 1 — Middleware (Joi / express-validator)**
- Validate request body, query params, URL params BEFORE controller
- Reject early with structured 400 errors
- Whitelist allowed fields (strip unknown fields)

**Level 2 — Mongoose Schema Validation**
- Built-in validators: `required`, `enum`, `minlength`, `maxlength`, `min`, `max`
- Custom validators for complex rules
- Acts as a safety net if middleware is bypassed

### Validation Rules by Field Type:

| Field Type | Validations |
|-----------|-------------|
| Email | Valid format, lowercase, trimmed, max 254 chars |
| Password | Min 8 chars, 1 uppercase, 1 number, 1 special, max 128 chars |
| ObjectId | Valid MongoDB ObjectId format (24 hex chars) |
| String fields | Trimmed, min/max length, no script tags |
| Enum fields | Must match defined values exactly |
| Arrays | Max length limit, validate each element |
| URLs | Valid URL format, https only for production |
| Dates | Valid ISO format, logical ranges (dueDate > now) |

---

## 6.6 MongoDB Injection Prevention

### Attack Vector:
```json
// Malicious input attempting NoSQL injection
{ "email": { "$gt": "" }, "password": { "$gt": "" } }
```

### Defense Layers:

| Layer | Tool/Method | Purpose |
|-------|-------------|---------|
| 1 | `express-mongo-sanitize` | Strips `$` and `.` operators from req.body, req.query, req.params |
| 2 | Input validation | Enforces field types (email must be string, not object) |
| 3 | Mongoose strict mode | `strict: true` rejects fields not in schema |
| 4 | Parameterized queries | Use Mongoose methods (not raw MongoDB driver with string interpolation) |

---

## 6.7 CORS Configuration

```
Allowed Origins (env-based):
  Development: http://localhost:3000, http://localhost:5173
  Staging: https://staging.testvault.app
  Production: https://app.testvault.app

Allowed Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
Allowed Headers: Content-Type, Authorization, X-Requested-With
Credentials: true (required for HttpOnly cookies)
Max Age: 86400 (preflight cache — 24 hours)
Exposed Headers: X-Total-Count, X-Request-Id
```

### Rules:
- **Never use** `origin: '*'` with `credentials: true`
- **Whitelist** specific origins from environment variables
- **Validate** Origin header server-side

---

## 6.8 Helmet Configuration

Helmet sets various HTTP security headers:

| Header | Value | Purpose |
|--------|-------|---------|
| `Content-Security-Policy` | `default-src 'self'` | Prevent XSS, clickjacking, code injection |
| `X-Content-Type-Options` | `nosniff` | Prevent MIME type sniffing |
| `X-Frame-Options` | `DENY` | Prevent clickjacking |
| `X-XSS-Protection` | `0` | Disable browser XSS filter (CSP is more reliable) |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Force HTTPS |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Control referrer leakage |
| `X-DNS-Prefetch-Control` | `off` | Prevent DNS prefetching |
| `X-Permitted-Cross-Domain-Policies` | `none` | Restrict Adobe Flash/Acrobat |

---

## 6.9 Preventing Horizontal Access Attacks

### What it is:
User A (Org A) modifies request to access resources belonging to User B (Org B).

### Defense — 3-Layer Approach:

```
Layer 1: Ownership Middleware
  → Fetches resource, compares resource.organizationId with req.user.organizationId
  → Blocks BEFORE controller executes

Layer 2: Service Layer Scoping
  → Every query includes organizationId filter
  → Even if middleware is somehow bypassed, data query is scoped

Layer 3: Compound Indexes
  → { organizationId: 1, _id: 1 } ensures DB-level isolation
  → Query planner uses org-scoped index path
```

### Specific Scenarios Prevented:

| Attack | Prevention |
|--------|-----------|
| ORG-A admin fetches ORG-B's project by ID | Ownership middleware rejects (orgId mismatch) |
| Tester changes assignedTo in request body to access another tester's run | Service validates `assignedTo === req.user._id` |
| User modifies JWT payload to change organizationId | JWT signature verification fails (payload tampered) |
| User guesses MongoDB ObjectIds to access other records | All queries scoped by organizationId |

---

## 6.10 API Throttling

### Per-Organization Throttling (Subscription-based):

| Plan | Requests per Hour | Concurrent Connections |
|------|------------------|-----------------------|
| Free | 500 | 5 |
| Pro | 5,000 | 25 |
| Enterprise | 50,000 | 100 |

### Implementation:
- Track request count per `organizationId` in Redis (or in-memory with TTL)
- Return `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` headers
- On exceed → 429 with `Retry-After` header

---

## 6.11 Role Escalation Prevention

### Attack: User attempts to change their own role from TESTER to ORG

### Defenses:

| # | Defense | Detail |
|---|---------|--------|
| 1 | **No role field in update endpoints** | User profile update does NOT accept `role` field |
| 2 | **Validator whitelist** | Joi `.only()` / `stripUnknown` removes undeclared fields |
| 3 | **Immutable after creation** | Role set at signup; no API endpoint to change it |
| 4 | **Admin-only override** | Only a super-admin (system level) can change roles via internal tool |
| 5 | **Audit logging** | Any attempt to modify protected fields is logged as security event |

### JWT Role Trust:
- Role is embedded in JWT at login time
- Cannot be modified without a valid JWT secret
- On any role change (if ever allowed), ALL existing tokens must be invalidated → force re-login
