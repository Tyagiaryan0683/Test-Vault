# 1. Authentication System Design

---

## 1.1 Endpoints Overview

| # | Method | Route | Auth | Description |
|---|--------|-------|------|-------------|
| 1 | POST | `/api/auth/signup` | Public | Register new user (ORG or TESTER) |
| 2 | POST | `/api/auth/verify-email` | Public | Verify email with OTP/token |
| 3 | POST | `/api/auth/login` | Public | Login and receive tokens |
| 4 | POST | `/api/auth/refresh-token` | Public | Get new access token using refresh token |
| 5 | POST | `/api/auth/logout` | Protected | Invalidate refresh token |
| 6 | POST | `/api/auth/forgot-password` | Public | Send password reset email |
| 7 | POST | `/api/auth/reset-password` | Public | Reset password with token |

---

## 1.2 Endpoint Details

### POST `/api/auth/signup`

**Request Body:**
```json
{
  "name": "string (required, 2-100 chars)",
  "email": "string (required, valid email, unique)",
  "password": "string (required, min 8 chars, 1 uppercase, 1 number, 1 special)",
  "role": "string (required, enum: ['ORG', 'TESTER'])",
  "organizationName": "string (required if role=ORG, 2-200 chars)",
  "organizationId": "ObjectId (required if role=TESTER, must reference valid org)"
}
```

**Processing Flow:**
1. Validate input fields via Joi/express-validator
2. Check if email already exists → 409 Conflict
3. Hash password with bcrypt (12 salt rounds)
4. If role=`ORG` → Create Organization document first, then create User with `organizationId`
5. If role=`TESTER` → Validate `organizationId` exists and is active; check org subscription tester limit
6. Generate 6-digit OTP or UUID verification token (expires in 15 minutes)
7. Store token in User document (`emailVerificationToken`, `emailVerificationExpires`)
8. Send verification email via NodeMailer
9. Create ActivityLog entry: `USER_SIGNUP`
10. Return success response (do NOT return tokens yet)

**Response (201):**
```json
{
  "success": true,
  "message": "Account created. Please verify your email.",
  "data": {
    "userId": "ObjectId",
    "email": "user@example.com"
  }
}
```

---

### POST `/api/auth/verify-email`

**Request Body:**
```json
{
  "email": "string (required)",
  "token": "string (required, 6-digit OTP or UUID)"
}
```

**Processing Flow:**
1. Find user by email
2. Check if already verified → 400 "Already verified"
3. Validate token matches and is not expired
4. Set `isEmailVerified = true`, clear token fields
5. If role=`ORG` → Set organization `status = ACTIVE`
6. Log ActivityLog: `EMAIL_VERIFIED`

**Response (200):**
```json
{
  "success": true,
  "message": "Email verified successfully. You can now login."
}
```

---

### POST `/api/auth/login`

**Request Body:**
```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Processing Flow:**
1. Find user by email (include soft-deleted check)
2. If not found → 401 "Invalid credentials" (generic message to prevent enumeration)
3. Check `isEmailVerified` → 403 "Please verify your email first"
4. Check `isDeleted` → 403 "Account deactivated"
5. Check `isActive` → 403 "Account suspended"
6. Compare password with bcrypt
7. If mismatch → Increment `failedLoginAttempts`; if ≥ 5 → lock account for 30 min
8. On success → Reset `failedLoginAttempts`, update `lastLoginAt`
9. Generate Access Token (15 min expiry)
10. Generate Refresh Token (7 day expiry), store hashed version in DB
11. Log ActivityLog: `USER_LOGIN`

**Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "ObjectId",
      "name": "string",
      "email": "string",
      "role": "ORG | TESTER",
      "organizationId": "ObjectId"
    },
    "accessToken": "JWT string",
    "refreshToken": "JWT string"
  }
}
```

---

### POST `/api/auth/refresh-token`

**Request Body:**
```json
{
  "refreshToken": "string (required)"
}
```

**Processing Flow:**
1. Verify refresh token JWT signature
2. Find user by decoded `userId`
3. Compare hashed refresh token with stored hash in DB
4. If invalid or expired → 401 "Invalid refresh token" (force re-login)
5. **Refresh Token Rotation:** Generate NEW refresh token, invalidate old one
6. Generate new access token
7. Store new hashed refresh token in DB

**Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "new JWT string",
    "refreshToken": "new JWT string"
  }
}
```

---

### POST `/api/auth/logout`

**Headers:** `Authorization: Bearer <accessToken>`

**Request Body:**
```json
{
  "refreshToken": "string (required)"
}
```

**Processing Flow:**
1. Verify access token via Auth middleware
2. Remove/invalidate stored refresh token from DB
3. Optionally add access token to a short-lived blacklist (Redis/in-memory with TTL = access token remaining life)
4. Log ActivityLog: `USER_LOGOUT`

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### POST `/api/auth/forgot-password`

**Request Body:**
```json
{
  "email": "string (required)"
}
```

**Processing Flow:**
1. Find user by email
2. **Always return success** (prevent email enumeration)
3. If user exists → Generate reset token (crypto.randomBytes, 32 bytes hex), set expiry (15 min)
4. Store hashed reset token in `passwordResetToken`, `passwordResetExpires`
5. Send reset link via NodeMailer: `{FRONTEND_URL}/reset-password?token={token}&email={email}`
6. Log ActivityLog: `PASSWORD_RESET_REQUESTED`

**Response (200):**
```json
{
  "success": true,
  "message": "If an account exists with that email, a reset link has been sent."
}
```

---

### POST `/api/auth/reset-password`

**Request Body:**
```json
{
  "email": "string (required)",
  "token": "string (required)",
  "newPassword": "string (required, same strength rules as signup)"
}
```

**Processing Flow:**
1. Find user by email
2. Hash provided token and compare with stored `passwordResetToken`
3. Check expiry → 400 "Reset token has expired"
4. Verify new password is not same as current password
5. Hash new password with bcrypt (12 rounds)
6. Update password, clear reset token fields
7. **Invalidate ALL existing refresh tokens** for this user (force re-login on all devices)
8. Log ActivityLog: `PASSWORD_RESET_COMPLETED`

**Response (200):**
```json
{
  "success": true,
  "message": "Password reset successfully. Please login with your new password."
}
```

---

## 1.3 Token Strategy

### Access Token
| Property | Value |
|----------|-------|
| Type | JWT (signed with RS256 or HS256) |
| Expiry | 15 minutes |
| Storage | Client-side memory (NOT localStorage) |
| Payload | `{ userId, email, role, organizationId, iat, exp }` |
| Purpose | Authenticate API requests |

### Refresh Token
| Property | Value |
|----------|-------|
| Type | JWT (signed with separate secret) |
| Expiry | 7 days |
| Storage | HttpOnly Secure Cookie (recommended) or secure client storage |
| DB Storage | Hashed (SHA-256) in User document |
| Purpose | Obtain new access tokens without re-login |
| Rotation | New refresh token issued on each use; old one invalidated |

### Why Refresh Token Rotation?
- If a refresh token is stolen, the legitimate user's next refresh attempt will fail (stolen token already used)
- This triggers automatic invalidation, alerting the system to potential theft
- Combined with short access token life → minimal window of compromise

---

## 1.4 Client-Side Token Storage Recommendation

| Token | Recommended Storage | Reason |
|-------|-------------------|--------|
| Access Token | In-memory variable (React state / Zustand / Context) | Not accessible via XSS; lost on page refresh (refresh token handles re-auth) |
| Refresh Token | HttpOnly, Secure, SameSite=Strict cookie | Cannot be read by JavaScript; sent automatically on `/refresh-token` calls |

---

## 1.5 Auth Middleware Flow

```
Incoming Request
  │
  ├─ Extract Authorization header
  │   └─ Missing? → 401 "Authentication required"
  │
  ├─ Extract Bearer token
  │   └─ Malformed? → 401 "Invalid token format"
  │
  ├─ Verify JWT signature + expiry
  │   └─ Expired? → 401 "Token expired" (client should call /refresh-token)
  │   └─ Invalid? → 401 "Invalid token"
  │
  ├─ Decode payload → { userId, role, organizationId }
  │
  ├─ Fetch user from DB (optional: cache in Redis)
  │   └─ Not found / deleted / inactive? → 401 "Account not found"
  │
  └─ Attach user to req.user → next()
```

## 1.6 Role Middleware Flow

```
roleCheck(...allowedRoles)
  │
  ├─ Read req.user.role
  │
  ├─ Check if role ∈ allowedRoles
  │   └─ No? → 403 "Insufficient permissions"
  │
  └─ Yes → next()
```

**Usage Example:**
```
router.post('/projects', auth, roleCheck('ORG'), projectController.create)
router.get('/my-runs', auth, roleCheck('TESTER'), runController.getAssigned)
```

## 1.7 Email Templates

| Event | Subject | Content Summary |
|-------|---------|----------------|
| Signup Verification | "Verify your TestVault account" | OTP code + link, expires in 15 min |
| Password Reset | "Reset your TestVault password" | Reset link, expires in 15 min |
| Tester Invitation | "You've been invited to {OrgName}" | Org details + signup/login link |
| Test Run Assignment | "New test run assigned to you" | Run name, project, due date |
