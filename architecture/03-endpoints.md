# 3. Complete API Endpoint Structure

> All protected routes require `Authorization: Bearer <accessToken>` header.
> Middleware abbreviations: **A** = Auth, **R(role)** = RoleCheck, **O** = OwnershipCheck, **V** = Validator

---

## 3.1 AUTH Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | POST | `/api/auth/signup` | Public | V | Register new user | User, Organization |
| 2 | POST | `/api/auth/verify-email` | Public | V | Verify email with OTP/token | User |
| 3 | POST | `/api/auth/login` | Public | V | Login and receive tokens | User |
| 4 | POST | `/api/auth/refresh-token` | Public | V | Refresh access token | User |
| 5 | POST | `/api/auth/logout` | Any | A, V | Invalidate refresh token | User |
| 6 | POST | `/api/auth/forgot-password` | Public | V | Request password reset email | User |
| 7 | POST | `/api/auth/reset-password` | Public | V | Reset password with token | User |

---

## 3.2 ORGANIZATION Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | GET | `/api/organizations/me` | ORG | A, R(ORG) | Get current org details | Organization |
| 2 | PUT | `/api/organizations/me` | ORG | A, R(ORG), V | Update org profile | Organization |
| 3 | GET | `/api/organizations/me/testers` | ORG | A, R(ORG) | List all testers in org | User |
| 4 | POST | `/api/organizations/me/testers/invite` | ORG | A, R(ORG), V | Invite tester to org | User |
| 5 | PATCH | `/api/organizations/me/testers/:testerId/status` | ORG | A, R(ORG), O, V | Activate/deactivate tester | User |
| 6 | DELETE | `/api/organizations/me/testers/:testerId` | ORG | A, R(ORG), O | Soft-delete tester from org | User |
| 7 | GET | `/api/organizations/me/activity` | ORG | A, R(ORG) | View audit log | ActivityLog |
| 8 | GET | `/api/organizations/me/subscription` | ORG | A, R(ORG) | View current subscription | SubscriptionPlan |

---

## 3.3 PROJECTS Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | POST | `/api/projects` | ORG | A, R(ORG), V | Create new project | Project |
| 2 | GET | `/api/projects` | ORG, TESTER | A, O | List projects in org (TESTER sees only assigned) | Project |
| 3 | GET | `/api/projects/:projectId` | ORG, TESTER | A, O | Get project details | Project |
| 4 | PUT | `/api/projects/:projectId` | ORG | A, R(ORG), O, V | Update project | Project |
| 5 | PATCH | `/api/projects/:projectId/status` | ORG | A, R(ORG), O, V | Archive/Activate project | Project |
| 6 | DELETE | `/api/projects/:projectId` | ORG | A, R(ORG), O | Soft-delete project | Project |

---

## 3.4 TEST SUITES Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | POST | `/api/projects/:projectId/suites` | ORG | A, R(ORG), O, V | Create suite in project | TestSuite |
| 2 | GET | `/api/projects/:projectId/suites` | ORG, TESTER | A, O | List suites in project | TestSuite |
| 3 | GET | `/api/suites/:suiteId` | ORG, TESTER | A, O | Get suite details | TestSuite |
| 4 | PUT | `/api/suites/:suiteId` | ORG | A, R(ORG), O, V | Update suite | TestSuite |
| 5 | DELETE | `/api/suites/:suiteId` | ORG | A, R(ORG), O | Soft-delete suite | TestSuite |

---

## 3.5 TEST CASES Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | POST | `/api/suites/:suiteId/cases` | ORG | A, R(ORG), O, V | Create test case in suite | TestCase |
| 2 | GET | `/api/suites/:suiteId/cases` | ORG, TESTER | A, O | List cases in suite | TestCase |
| 3 | GET | `/api/cases/:caseId` | ORG, TESTER | A, O | Get case details | TestCase |
| 4 | PUT | `/api/cases/:caseId` | ORG | A, R(ORG), O, V | Update test case | TestCase |
| 5 | DELETE | `/api/cases/:caseId` | ORG | A, R(ORG), O | Soft-delete test case | TestCase |
| 6 | GET | `/api/projects/:projectId/cases` | ORG, TESTER | A, O | List all cases in project | TestCase |

---

## 3.6 TEST RUNS Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | POST | `/api/projects/:projectId/runs` | ORG | A, R(ORG), O, V | Create test run (select cases + assign tester) | TestRun |
| 2 | GET | `/api/projects/:projectId/runs` | ORG | A, R(ORG), O | List runs in project | TestRun |
| 3 | GET | `/api/runs/:runId` | ORG, TESTER | A, O | Get run details with progress | TestRun |
| 4 | PUT | `/api/runs/:runId` | ORG | A, R(ORG), O, V | Update run (reassign, modify cases) | TestRun |
| 5 | PATCH | `/api/runs/:runId/abort` | ORG | A, R(ORG), O | Abort a run | TestRun |
| 6 | DELETE | `/api/runs/:runId` | ORG | A, R(ORG), O | Soft-delete run | TestRun |
| 7 | GET | `/api/my-runs` | TESTER | A, R(TESTER) | List all runs assigned to logged-in tester | TestRun |
| 8 | GET | `/api/my-runs/:runId` | TESTER | A, R(TESTER), O | Get assigned run detail | TestRun |

---

## 3.7 TEST EXECUTION Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | POST | `/api/runs/:runId/execute` | TESTER | A, R(TESTER), O, V | Submit execution result for a test case | RunExecutionResult |
| 2 | GET | `/api/runs/:runId/results` | ORG, TESTER | A, O | Get all execution results for a run | RunExecutionResult |
| 3 | GET | `/api/runs/:runId/results/:caseId` | ORG, TESTER | A, O | Get execution result for specific case | RunExecutionResult |
| 4 | PATCH | `/api/runs/:runId/start` | TESTER | A, R(TESTER), O | Mark run as IN_PROGRESS | TestRun |
| 5 | PATCH | `/api/runs/:runId/complete` | TESTER | A, R(TESTER), O | Mark run as COMPLETED (all cases must be executed) | TestRun |

**Execute Endpoint — Request Body:**
```json
{
  "testCaseId": "ObjectId (required, must be in run's testCaseIds)",
  "status": "string (required, enum: ['PASS', 'FAIL', 'SKIP'])",
  "comment": "string (required if status=FAIL)",
  "attachments": ["url1", "url2"],
  "duration": 45,
  "stepResults": [
    {
      "stepNumber": 1,
      "status": "PASS",
      "actualResult": "Button redirected to dashboard",
      "comment": ""
    }
  ]
}
```

---

## 3.8 DASHBOARD Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | GET | `/api/dashboard/org` | ORG | A, R(ORG) | Organization-wide dashboard stats | Aggregation |
| 2 | GET | `/api/dashboard/project/:projectId` | ORG | A, R(ORG), O | Project-specific dashboard | Aggregation |
| 3 | GET | `/api/dashboard/tester` | TESTER | A, R(TESTER) | Tester's personal dashboard | Aggregation |
| 4 | GET | `/api/dashboard/run/:runId` | ORG, TESTER | A, O | Run progress & breakdown | Aggregation |

---

## 3.9 NOTIFICATIONS Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | GET | `/api/notifications` | Any | A | Fetch paginated notifications for user | Notification |
| 2 | GET | `/api/notifications/unread-count` | Any | A | Get unread notification count | Notification |
| 3 | PATCH | `/api/notifications/:notifId/read` | Any | A, O | Mark notification as read | Notification |
| 4 | PATCH | `/api/notifications/read-all` | Any | A | Mark all notifications as read | Notification |
| 5 | DELETE | `/api/notifications/:notifId` | Any | A, O | Soft-delete notification | Notification |

---

## 3.10 SUBSCRIPTIONS Module

| # | Method | Route | Role | Middleware | Description | Schema |
|---|--------|-------|------|-----------|-------------|--------|
| 1 | GET | `/api/subscriptions/plans` | Public | — | List available subscription plans | SubscriptionPlan |
| 2 | GET | `/api/subscriptions/plans/:planId` | Public | — | Get plan details | SubscriptionPlan |
| 3 | POST | `/api/subscriptions/subscribe` | ORG | A, R(ORG), V | Subscribe to a plan | Organization, SubscriptionPlan |
| 4 | PUT | `/api/subscriptions/change-plan` | ORG | A, R(ORG), V | Upgrade/downgrade plan | Organization, SubscriptionPlan |
| 5 | POST | `/api/subscriptions/cancel` | ORG | A, R(ORG) | Cancel subscription | Organization |
| 6 | GET | `/api/subscriptions/usage` | ORG | A, R(ORG) | Get current usage vs limits | Aggregation |

---

## 3.11 Pagination, Filtering & Sorting Convention

All list endpoints support these query parameters:

| Parameter | Type | Default | Example |
|-----------|------|---------|---------|
| `page` | Number | `1` | `?page=2` |
| `limit` | Number | `20` (max 100) | `?limit=50` |
| `sort` | String | `createdAt` | `?sort=-createdAt` (prefix `-` for descending) |
| `search` | String | — | `?search=login` (text search on name/title) |
| `status` | String | — | `?status=ACTIVE` |
| `priority` | String | — | `?priority=HIGH` |

**Standard Paginated Response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 20,
    "totalDocs": 156,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPrevPage": true
  }
}
```
