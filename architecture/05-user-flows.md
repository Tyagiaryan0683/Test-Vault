# 5. Full User Flows (Backend Perspective)

---

## 5.1 Organization (Admin) Flow

### Step 1: Signup

```
POST /api/auth/signup
Body: { name, email, password, role: "ORG", organizationName }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Validate all input fields (Joi schema) | — |
| 2 | Check if email already exists | `User.findOne({ email })` |
| 3 | Hash password (bcrypt, 12 rounds) | — |
| 4 | Create Organization document | `Organization.create({ name, slug, status: 'PENDING' })` |
| 5 | Create User document linked to new org | `User.create({ name, email, password, role: 'ORG', organizationId })` |
| 6 | Set Organization.ownerId to new user | `Organization.updateOne({ ownerId: user._id })` |
| 7 | Assign default FREE subscription plan | `Organization.updateOne({ subscriptionPlanId, subscriptionStatus: 'TRIAL' })` |
| 8 | Generate 6-digit OTP, hash it, store with 15min expiry | `User.updateOne({ emailVerificationToken, emailVerificationExpires })` |
| 9 | Send verification email via NodeMailer | — (external) |
| 10 | Create audit log | `ActivityLog.create({ action: 'USER_SIGNUP' })` |
| 11 | Return 201 with userId and email | — |

---

### Step 2: Verify Email

```
POST /api/auth/verify-email
Body: { email, token: "123456" }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Find user by email | `User.findOne({ email })` |
| 2 | Check if already verified → 400 if yes | — |
| 3 | Hash provided OTP and compare with stored hash | — |
| 4 | Check token expiry (must be < now) | — |
| 5 | Mark email as verified | `User.updateOne({ isEmailVerified: true, emailVerificationToken: null })` |
| 6 | Activate organization | `Organization.updateOne({ status: 'ACTIVE' })` |
| 7 | Create audit log | `ActivityLog.create({ action: 'EMAIL_VERIFIED' })` |

---

### Step 3: Login

```
POST /api/auth/login
Body: { email, password }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Find user by email (include check for deleted/inactive) | `User.findOne({ email, isDeleted: false })` |
| 2 | Verify email is verified → 403 if not | — |
| 3 | Check account lock (lockUntil > now) → 423 if locked | — |
| 4 | Compare password with bcrypt | — |
| 5 | If mismatch → increment failed attempts | `User.updateOne({ $inc: { failedLoginAttempts: 1 } })` |
| 6 | If 5+ failures → lock account for 30 min | `User.updateOne({ lockUntil: Date.now() + 30*60*1000 })` |
| 7 | On success → reset failed attempts | `User.updateOne({ failedLoginAttempts: 0, lockUntil: null, lastLoginAt: now })` |
| 8 | Generate access token (15 min, payload: userId, role, orgId) | — |
| 9 | Generate refresh token (7 days), hash and store | `User.updateOne({ refreshToken: hashedToken })` |
| 10 | Fetch organization details for response | `Organization.findById(user.organizationId)` |
| 11 | Create audit log | `ActivityLog.create({ action: 'USER_LOGIN' })` |
| 12 | Return tokens + user data | — |

---

### Step 4: Create Project

```
POST /api/projects
Headers: Authorization: Bearer <accessToken>
Body: { name, description, key }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth middleware → verify JWT, attach req.user | `User.findById(decoded.userId)` |
| 2 | Role middleware → verify role is ORG | — |
| 3 | Validate input fields | — |
| 4 | **Check subscription limit**: count existing projects vs plan limit | `Project.countDocuments({ organizationId, isDeleted: false })` |
| 5 | If limit reached → 403 "Upgrade your plan" | — |
| 6 | Check project key uniqueness within org | `Project.findOne({ organizationId, key })` |
| 7 | Create project | `Project.create({ name, description, key, organizationId, createdBy })` |
| 8 | Create audit log | `ActivityLog.create({ action: 'PROJECT_CREATED' })` |
| 9 | Return 201 with project data | — |

---

### Step 5: Create Test Suite

```
POST /api/projects/:projectId/suites
Body: { name, description }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role middleware | — |
| 2 | Ownership middleware → verify project belongs to user's org | `Project.findOne({ _id: projectId, organizationId })` |
| 3 | Check subscription limit for suites per project | `TestSuite.countDocuments({ projectId, isDeleted: false })` |
| 4 | Validate input | — |
| 5 | Create suite | `TestSuite.create({ name, description, projectId, organizationId, createdBy })` |
| 6 | Create audit log | `ActivityLog.create({ action: 'SUITE_CREATED' })` |

---

### Step 6: Create Test Case

```
POST /api/suites/:suiteId/cases
Body: { title, description, preconditions, steps, priority, type }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role middleware | — |
| 2 | Ownership middleware → verify suite belongs to user's org | `TestSuite.findOne({ _id: suiteId, organizationId })` |
| 3 | Fetch parent project from suite.projectId | — |
| 4 | Check subscription limit for cases per project | `TestCase.countDocuments({ projectId, isDeleted: false })` |
| 5 | Validate steps array (each needs stepNumber, action, expectedResult) | — |
| 6 | Create test case | `TestCase.create({ title, steps, suiteId, projectId, organizationId, createdBy })` |
| 7 | Create audit log | `ActivityLog.create({ action: 'TESTCASE_CREATED' })` |

---

### Step 7: Create Test Run

```
POST /api/projects/:projectId/runs
Body: { name, description, testCaseIds, assignedTo, dueDate, environment, buildVersion }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role middleware | — |
| 2 | Ownership → verify project belongs to org | `Project.findOne({ _id: projectId, organizationId })` |
| 3 | Validate all testCaseIds exist and belong to this project | `TestCase.find({ _id: { $in: testCaseIds }, projectId, isDeleted: false })` |
| 4 | Validate assignedTo is a TESTER in this org | `User.findOne({ _id: assignedTo, organizationId, role: 'TESTER', isActive: true })` |
| 5 | Check subscription limit for active runs | `TestRun.countDocuments({ projectId, status: { $in: ['PENDING','IN_PROGRESS'] } })` |
| 6 | Create test run with denormalized totalCases count | `TestRun.create({ ..., totalCases: testCaseIds.length })` |
| 7 | Create notification for assigned tester | `Notification.create({ recipientId: assignedTo, type: 'TESTRUN_ASSIGNED' })` |
| 8 | Send email notification to tester | NodeMailer |
| 9 | Create audit log | `ActivityLog.create({ action: 'TESTRUN_CREATED' })` |

---

### Step 8: Assign Tester (Invite)

```
POST /api/organizations/me/testers/invite
Body: { email, name }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(ORG) middleware | — |
| 2 | Check subscription limit for testers per org | `User.countDocuments({ organizationId, role: 'TESTER', isDeleted: false })` |
| 3 | Check if email already exists in system | `User.findOne({ email })` |
| 4 | If user exists and is in same org → 409 "Already a member" | — |
| 5 | If user exists in different org → 409 "Email already in use" | — |
| 6 | Generate temporary password or invitation token | — |
| 7 | Create tester user (isEmailVerified: false) | `User.create({ role: 'TESTER', organizationId })` |
| 8 | Send invitation email with credentials/link | NodeMailer |
| 9 | Create notification | `Notification.create({ type: 'TESTER_INVITED' })` |
| 10 | Create audit log | `ActivityLog.create({ action: 'TESTER_INVITED' })` |

---

### Step 9: Monitor Dashboard

```
GET /api/dashboard/org
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(ORG) middleware | — |
| 2 | Count total projects | `Project.countDocuments({ organizationId, isDeleted: false })` |
| 3 | Count total testers | `User.countDocuments({ organizationId, role: 'TESTER', isDeleted: false })` |
| 4 | Aggregate test run stats | `TestRun.aggregate([...])` — group by status |
| 5 | Aggregate execution results | `RunExecutionResult.aggregate([...])` — pass/fail/skip counts |
| 6 | Calc execution percentage | `(executedCases / totalCases) * 100` |
| 7 | Get recent activity | `ActivityLog.find({ organizationId }).sort({ createdAt: -1 }).limit(20)` |
| 8 | Return aggregated dashboard data | — |

---

---

## 5.2 Tester Flow

### Step 1: Signup / Accept Invitation

**Option A: Invited by Org** → Tester clicks invitation link → lands on signup page with pre-filled `organizationId`

**Option B: Self-signup** → Tester registers with an existing org's ID

```
POST /api/auth/signup
Body: { name, email, password, role: "TESTER", organizationId }
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Validate input | — |
| 2 | Verify organizationId exists and is ACTIVE | `Organization.findOne({ _id: organizationId, status: 'ACTIVE' })` |
| 3 | Check tester limit for org | `User.countDocuments({ organizationId, role: 'TESTER', isDeleted: false })` |
| 4 | Check email uniqueness | `User.findOne({ email })` |
| 5 | Hash password, create user | `User.create({ role: 'TESTER', organizationId })` |
| 6 | Send verification email | NodeMailer |
| 7 | Create audit log | `ActivityLog.create({ action: 'USER_SIGNUP' })` |

---

### Step 2: Login

Same as Organization login flow (Step 3 above). Token payload includes `role: 'TESTER'`.

---

### Step 3: View Assigned Runs

```
GET /api/my-runs?status=PENDING&page=1&limit=20
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(TESTER) middleware | — |
| 2 | Query runs assigned to this tester | `TestRun.find({ assignedTo: req.user._id, organizationId, isDeleted: false })` |
| 3 | Apply filters (status, pagination, sorting) | `.sort({ dueDate: 1 }).skip().limit()` |
| 4 | Populate project name | `.populate('projectId', 'name key')` |
| 5 | Return paginated list | — |

---

### Step 4: Execute Test Cases

```
PATCH /api/runs/:runId/start       ← Mark run as IN_PROGRESS
POST  /api/runs/:runId/execute     ← Submit each case result
```

**Starting the run:**

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(TESTER) + Ownership | — |
| 2 | Verify run is assigned to this tester | `TestRun.findOne({ _id: runId, assignedTo: req.user._id })` |
| 3 | Verify run status is PENDING | — |
| 4 | Update status to IN_PROGRESS, set startedAt | `TestRun.updateOne({ status: 'IN_PROGRESS', startedAt: new Date() })` |

**Submitting execution for each case:**

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(TESTER) + Ownership | — |
| 2 | Verify testCaseId is part of this run's testCaseIds | — |
| 3 | Check if already executed → 409 "Already submitted" | `RunExecutionResult.findOne({ testRunId, testCaseId })` |
| 4 | **If status = FAIL → validate comment is present and non-empty** | — |
| 5 | Create execution result | `RunExecutionResult.create({ testRunId, testCaseId, status, comment, executedBy })` |
| 6 | Update denormalized counts on TestRun | `TestRun.updateOne({ $inc: { passedCount: 1 } })` (based on status) |
| 7 | Check if all cases are now executed | Compare executed count vs totalCases |
| 8 | If all done → auto-complete or notify tester to finalize | — |
| 9 | Create audit log | `ActivityLog.create({ action: 'EXECUTION_SUBMITTED' })` |

---

### Step 5: Mark PASS / FAIL / SKIP

Handled within the execute flow above. Key validation:

```
if (status === 'FAIL' && (!comment || comment.trim().length === 0)) {
  throw new AppError('Comment is mandatory for FAIL status', 400, 'VALIDATION_ERROR');
}
```

---

### Step 6: Submit / Complete Run

```
PATCH /api/runs/:runId/complete
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(TESTER) + Ownership | — |
| 2 | Verify run is IN_PROGRESS | — |
| 3 | Verify ALL test cases have execution results | `RunExecutionResult.countDocuments({ testRunId })` vs `testRun.totalCases` |
| 4 | If not all executed → 400 "X cases remaining" | — |
| 5 | Update run status to COMPLETED, set completedAt | `TestRun.updateOne({ status: 'COMPLETED', completedAt: new Date() })` |
| 6 | Notify org admin | `Notification.create({ recipientId: testRun.createdBy, type: 'TESTRUN_COMPLETED' })` |
| 7 | Send email to org admin | NodeMailer |
| 8 | Create audit log | `ActivityLog.create({ action: 'TESTRUN_COMPLETED' })` |

---

### Step 7: Dashboard Updates

```
GET /api/dashboard/tester
```

| # | Backend Action | DB Operation |
|---|---------------|-------------|
| 1 | Auth + Role(TESTER) | — |
| 2 | Count assigned runs by status | `TestRun.aggregate([ { $match: { assignedTo } }, { $group: { _id: '$status', count: { $sum: 1 } } } ])` |
| 3 | Count personal execution stats | `RunExecutionResult.aggregate([ { $match: { executedBy } }, { $group: { _id: '$status', count: { $sum: 1 } } } ])` |
| 4 | Get upcoming due runs | `TestRun.find({ assignedTo, status: 'PENDING', dueDate: { $gte: now } }).sort({ dueDate: 1 }).limit(5)` |
| 5 | Get recent activity | `ActivityLog.find({ userId }).sort({ createdAt: -1 }).limit(10)` |
| 6 | Return aggregated stats | — |
