# 2. MongoDB Schema Design

> All schemas include `timestamps: true` (auto `createdAt`, `updatedAt`) and soft delete fields (`isDeleted`, `deletedAt`).

---

## 2.1 User Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | String | ✅ | — | 2-100 chars, trimmed |
| `email` | String | ✅ | — | Unique, lowercase, trimmed, indexed |
| `password` | String | ✅ | — | Hashed with bcrypt (12 rounds) |
| `role` | String | ✅ | — | Enum: `['ORG', 'TESTER']` |
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `isEmailVerified` | Boolean | — | `false` | — |
| `emailVerificationToken` | String | — | — | Hashed OTP/UUID |
| `emailVerificationExpires` | Date | — | — | 15 min from creation |
| `passwordResetToken` | String | — | — | Hashed token |
| `passwordResetExpires` | Date | — | — | 15 min from creation |
| `refreshToken` | String | — | — | Hashed refresh token |
| `isActive` | Boolean | — | `true` | Admin can deactivate |
| `failedLoginAttempts` | Number | — | `0` | Reset on successful login |
| `lockUntil` | Date | — | — | Account lock timestamp |
| `lastLoginAt` | Date | — | — | Updated on each login |
| `avatar` | String | — | — | URL to profile image |
| `isDeleted` | Boolean | — | `false` | Soft delete flag |
| `deletedAt` | Date | — | `null` | Soft delete timestamp |
| `deletedBy` | ObjectId | — | `null` | Ref → User |

**Indexes:**
- `{ email: 1 }` — unique
- `{ organizationId: 1, role: 1 }` — compound, for role-based org queries
- `{ isDeleted: 1 }` — partial filter for active queries

---

## 2.2 Organization Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | String | ✅ | — | 2-200 chars, trimmed |
| `slug` | String | ✅ | — | URL-safe, unique, auto-generated from name |
| `ownerId` | ObjectId | ✅ | — | Ref → User, the ORG admin who created it |
| `email` | String | ✅ | — | Organization contact email |
| `logo` | String | — | — | URL |
| `website` | String | — | — | URL |
| `subscriptionPlanId` | ObjectId | — | — | Ref → SubscriptionPlan |
| `subscriptionStatus` | String | — | `'TRIAL'` | Enum: `['TRIAL', 'ACTIVE', 'EXPIRED', 'CANCELLED']` |
| `subscriptionExpiresAt` | Date | — | — | End date of current billing cycle |
| `status` | String | — | `'PENDING'` | Enum: `['PENDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED']` |
| `settings` | Object | — | `{}` | Org-level configuration (timezone, notifications, etc.) |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |
| `deletedBy` | ObjectId | — | `null` | Ref → User |

**Indexes:**
- `{ slug: 1 }` — unique
- `{ ownerId: 1 }` — quick lookup by owner
- `{ status: 1 }` — filter active orgs

---

## 2.3 SubscriptionPlan Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | String | ✅ | — | e.g. "Free", "Pro", "Enterprise" |
| `code` | String | ✅ | — | Unique, e.g. `FREE`, `PRO`, `ENTERPRISE` |
| `price` | Number | ✅ | — | Monthly price in cents |
| `currency` | String | — | `'USD'` | ISO 4217 |
| `limits.maxProjects` | Number | ✅ | — | Max projects per org |
| `limits.maxTestersPerOrg` | Number | ✅ | — | Max testers per org |
| `limits.maxTestCasesPerProject` | Number | ✅ | — | Max test cases per project |
| `limits.maxTestRunsPerProject` | Number | ✅ | — | Max concurrent active runs |
| `limits.maxSuitesPerProject` | Number | ✅ | — | Max suites per project |
| `features` | [String] | — | `[]` | Feature flags: `['REPORTS', 'API_ACCESS', 'PRIORITY_SUPPORT']` |
| `isActive` | Boolean | — | `true` | Can this plan be selected? |
| `trialDays` | Number | — | `14` | Trial period in days |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |

**Indexes:**
- `{ code: 1 }` — unique

---

## 2.4 Project Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | String | ✅ | — | 2-200 chars |
| `description` | String | — | — | Up to 2000 chars |
| `key` | String | ✅ | — | Short project key (e.g. "PRJ"), unique within org |
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `createdBy` | ObjectId | ✅ | — | Ref → User |
| `status` | String | — | `'ACTIVE'` | Enum: `['ACTIVE', 'ARCHIVED', 'COMPLETED']` |
| `tags` | [String] | — | `[]` | For filtering/searching |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |
| `deletedBy` | ObjectId | — | `null` | Ref → User |

**Indexes:**
- `{ organizationId: 1, key: 1 }` — compound unique
- `{ organizationId: 1, status: 1 }` — filter active projects within org
- `{ organizationId: 1, isDeleted: 1 }` — scoped soft delete queries

---

## 2.5 TestSuite Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | String | ✅ | — | 2-200 chars |
| `description` | String | — | — | Up to 2000 chars |
| `projectId` | ObjectId | ✅ | — | Ref → Project, **indexed** |
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** (denormalized for fast tenant queries) |
| `createdBy` | ObjectId | ✅ | — | Ref → User |
| `status` | String | — | `'ACTIVE'` | Enum: `['ACTIVE', 'ARCHIVED']` |
| `order` | Number | — | `0` | Display order within project |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |
| `deletedBy` | ObjectId | — | `null` | — |

**Indexes:**
- `{ projectId: 1, isDeleted: 1 }` — suites within project
- `{ organizationId: 1 }` — tenant scoping

---

## 2.6 TestCase Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `title` | String | ✅ | — | 2-500 chars |
| `description` | String | — | — | Detailed description |
| `preconditions` | String | — | — | Setup instructions |
| `steps` | Array of Objects | ✅ | — | See below |
| `steps[].stepNumber` | Number | ✅ | — | Sequential order |
| `steps[].action` | String | ✅ | — | Action to perform |
| `steps[].expectedResult` | String | ✅ | — | Expected outcome |
| `suiteId` | ObjectId | ✅ | — | Ref → TestSuite, **indexed** |
| `projectId` | ObjectId | ✅ | — | Ref → Project, **indexed** |
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `createdBy` | ObjectId | ✅ | — | Ref → User |
| `priority` | String | — | `'MEDIUM'` | Enum: `['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']` |
| `type` | String | — | `'FUNCTIONAL'` | Enum: `['FUNCTIONAL', 'REGRESSION', 'SMOKE', 'INTEGRATION', 'PERFORMANCE', 'SECURITY']` |
| `status` | String | — | `'ACTIVE'` | Enum: `['ACTIVE', 'DRAFT', 'DEPRECATED']` |
| `tags` | [String] | — | `[]` | For filtering |
| `estimatedTime` | Number | — | — | Minutes |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |
| `deletedBy` | ObjectId | — | `null` | — |

**Indexes:**
- `{ suiteId: 1, isDeleted: 1 }` — cases within suite
- `{ projectId: 1, isDeleted: 1 }` — cases within project
- `{ organizationId: 1 }` — tenant scoping
- `{ priority: 1 }` — filter by priority

---

## 2.7 TestRun Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | String | ✅ | — | 2-200 chars |
| `description` | String | — | — | Run description |
| `projectId` | ObjectId | ✅ | — | Ref → Project, **indexed** |
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `testCaseIds` | [ObjectId] | ✅ | — | Refs → TestCase (selected cases for this run) |
| `assignedTo` | ObjectId | ✅ | — | Ref → User (TESTER), **indexed** |
| `createdBy` | ObjectId | ✅ | — | Ref → User (ORG admin) |
| `status` | String | — | `'PENDING'` | Enum: `['PENDING', 'IN_PROGRESS', 'COMPLETED', 'ABORTED']` |
| `dueDate` | Date | — | — | Deadline for execution |
| `startedAt` | Date | — | — | When tester began execution |
| `completedAt` | Date | — | — | When all cases executed |
| `environment` | String | — | — | e.g. "Chrome 120 / Windows 11" |
| `buildVersion` | String | — | — | e.g. "v2.3.1-beta" |
| `totalCases` | Number | — | `0` | Denormalized count |
| `passedCount` | Number | — | `0` | Denormalized |
| `failedCount` | Number | — | `0` | Denormalized |
| `skippedCount` | Number | — | `0` | Denormalized |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |
| `deletedBy` | ObjectId | — | `null` | — |

**Indexes:**
- `{ assignedTo: 1, status: 1 }` — tester's active runs
- `{ projectId: 1, status: 1 }` — project run overview
- `{ organizationId: 1 }` — tenant scoping
- `{ dueDate: 1 }` — sort by deadline

---

## 2.8 RunExecutionResult Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `testRunId` | ObjectId | ✅ | — | Ref → TestRun, **indexed** |
| `testCaseId` | ObjectId | ✅ | — | Ref → TestCase, **indexed** |
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `executedBy` | ObjectId | ✅ | — | Ref → User (TESTER) |
| `status` | String | ✅ | — | Enum: `['PASS', 'FAIL', 'SKIP']` |
| `comment` | String | Conditional | — | **Required if status = FAIL**; optional otherwise |
| `attachments` | [String] | — | `[]` | URLs to screenshots/files |
| `executedAt` | Date | — | `Date.now` | Timestamp of execution |
| `duration` | Number | — | — | Execution time in seconds |
| `stepResults` | Array of Objects | — | `[]` | Per-step results |
| `stepResults[].stepNumber` | Number | — | — | Matching TestCase step |
| `stepResults[].status` | String | — | — | Enum: `['PASS', 'FAIL', 'SKIP']` |
| `stepResults[].actualResult` | String | — | — | What actually happened |
| `stepResults[].comment` | String | — | — | Per-step notes |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |

**Indexes:**
- `{ testRunId: 1, testCaseId: 1 }` — compound unique (one result per case per run)
- `{ organizationId: 1 }` — tenant scoping
- `{ status: 1 }` — aggregate by result

---

## 2.9 ActivityLog Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `userId` | ObjectId | ✅ | — | Ref → User who performed action |
| `action` | String | ✅ | — | Enum: see list below |
| `entityType` | String | ✅ | — | Enum: `['USER', 'PROJECT', 'SUITE', 'TESTCASE', 'TESTRUN', 'EXECUTION', 'ORGANIZATION']` |
| `entityId` | ObjectId | ✅ | — | ID of affected entity |
| `description` | String | — | — | Human-readable description |
| `metadata` | Mixed | — | `{}` | Additional context (old/new values for updates) |
| `ipAddress` | String | — | — | Client IP address |
| `userAgent` | String | — | — | Client user agent |

> **No soft delete** — Audit logs are immutable and never deleted.

**Indexes:**
- `{ organizationId: 1, createdAt: -1 }` — recent activity per org
- `{ userId: 1, createdAt: -1 }` — user activity trail
- `{ entityType: 1, entityId: 1 }` — entity history
- `{ action: 1 }` — filter by action type

**Action Enum Values:**
```
USER_SIGNUP, EMAIL_VERIFIED, USER_LOGIN, USER_LOGOUT,
PASSWORD_RESET_REQUESTED, PASSWORD_RESET_COMPLETED,
PROJECT_CREATED, PROJECT_UPDATED, PROJECT_ARCHIVED, PROJECT_DELETED,
SUITE_CREATED, SUITE_UPDATED, SUITE_DELETED,
TESTCASE_CREATED, TESTCASE_UPDATED, TESTCASE_DELETED,
TESTRUN_CREATED, TESTRUN_UPDATED, TESTRUN_ASSIGNED, TESTRUN_STARTED,
TESTRUN_COMPLETED, TESTRUN_ABORTED, TESTRUN_DELETED,
EXECUTION_SUBMITTED, TESTER_INVITED, TESTER_REMOVED,
ORG_UPDATED, SUBSCRIPTION_CHANGED
```

---

## 2.10 Notification Schema

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `organizationId` | ObjectId | ✅ | — | Ref → Organization, **indexed** |
| `recipientId` | ObjectId | ✅ | — | Ref → User, **indexed** |
| `senderId` | ObjectId | — | — | Ref → User (who triggered it) |
| `type` | String | ✅ | — | Enum: see below |
| `title` | String | ✅ | — | Notification title |
| `message` | String | ✅ | — | Notification body |
| `entityType` | String | — | — | Related entity type |
| `entityId` | ObjectId | — | — | Related entity ID |
| `isRead` | Boolean | — | `false` | Read status |
| `readAt` | Date | — | `null` | When marked as read |
| `isDeleted` | Boolean | — | `false` | — |
| `deletedAt` | Date | — | `null` | — |

**Notification Types:**
```
TESTRUN_ASSIGNED, TESTRUN_COMPLETED, TESTRUN_OVERDUE,
EXECUTION_SUBMITTED, TEST_FAILED, TESTER_INVITED,
SUBSCRIPTION_EXPIRING, SYSTEM_ANNOUNCEMENT
```

**Indexes:**
- `{ recipientId: 1, isRead: 1, createdAt: -1 }` — unread notifications
- `{ organizationId: 1 }` — tenant scoping
