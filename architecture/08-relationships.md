# 8. Database Relationship Structure

---

## 8.1 Entity Relationship Map

```
┌──────────────────┐
│  SubscriptionPlan│
│  (Standalone)    │
└────────┬─────────┘
         │ referenced by
         ▼
┌──────────────────┐        owns         ┌──────────────────┐
│  Organization    │◄────────────────────│     User (ORG)   │
│  (Root Tenant)   │                     │                  │
└──────┬───────────┘                     └──────────────────┘
       │
       │ hasMany
       ├─────────────────────────────────┐
       │                                 │
       ▼                                 ▼
┌──────────────────┐            ┌──────────────────┐
│    User (TESTER) │            │     Project      │
│  belongsTo Org   │            │  belongsTo Org   │
└──────────┬───────┘            └──────┬───────────┘
           │                           │
           │ assignedTo                │ hasMany
           │                    ┌──────┴───────────┐
           │                    │                  │
           │                    ▼                  ▼
           │           ┌──────────────┐   ┌──────────────────┐
           │           │  TestSuite   │   │   TestRun        │
           │           │ belongsTo    │   │ belongsTo Project│
           │           │ Project      │   │ assignedTo Tester│
           │           └──────┬───────┘   └──────┬───────────┘
           │                  │                   │
           │                  │ hasMany            │ references
           │                  ▼                   │
           │           ┌──────────────┐           │
           │           │  TestCase    │◄──────────┘
           │           │ belongsTo    │   (testCaseIds[])
           │           │ Suite        │
           │           └──────────────┘
           │
           │                  ┌──────────────────────┐
           └─────────────────►│  RunExecutionResult  │
              executes        │  belongsTo TestRun   │
                              │  references TestCase │
                              └──────────────────────┘

┌──────────────────┐    ┌──────────────────┐
│  ActivityLog     │    │  Notification    │
│  tracks all      │    │  sent to User    │
│  entity changes  │    │  within Org      │
└──────────────────┘    └──────────────────┘
```

---

## 8.2 Relationship Definitions

| Parent | Relationship | Child | Foreign Key | Cardinality |
|--------|-------------|-------|-------------|-------------|
| Organization | hasMany | User | `User.organizationId` | 1 : N |
| Organization | hasMany | Project | `Project.organizationId` | 1 : N |
| Organization | hasOne | SubscriptionPlan | `Organization.subscriptionPlanId` | 1 : 1 |
| Organization | hasOne | User (Owner) | `Organization.ownerId` | 1 : 1 |
| Project | hasMany | TestSuite | `TestSuite.projectId` | 1 : N |
| Project | hasMany | TestRun | `TestRun.projectId` | 1 : N |
| TestSuite | hasMany | TestCase | `TestCase.suiteId` | 1 : N |
| TestRun | references | TestCase[] | `TestRun.testCaseIds` | M : N |
| TestRun | assignedTo | User (Tester) | `TestRun.assignedTo` | N : 1 |
| TestRun | hasMany | RunExecutionResult | `RunExecutionResult.testRunId` | 1 : N |
| RunExecutionResult | references | TestCase | `RunExecutionResult.testCaseId` | N : 1 |
| RunExecutionResult | executedBy | User (Tester) | `RunExecutionResult.executedBy` | N : 1 |
| User | hasMany | ActivityLog | `ActivityLog.userId` | 1 : N |
| User | hasMany | Notification | `Notification.recipientId` | 1 : N |
| Organization | hasMany | ActivityLog | `ActivityLog.organizationId` | 1 : N |
| Organization | hasMany | Notification | `Notification.organizationId` | 1 : N |

---

## 8.3 Denormalized Fields

> These fields are intentionally duplicated across child documents for query performance:

| Field | Stored In | Source | Reason |
|-------|-----------|--------|--------|
| `organizationId` | TestSuite, TestCase, TestRun, RunExecutionResult, Notification, ActivityLog | Inherited from parent Project/User | Enables direct tenant-scoped queries without joins |
| `projectId` | TestCase | Inherited from parent TestSuite | Query all cases in a project without joining through suites |
| `totalCases` | TestRun | Computed from `testCaseIds.length` | Avoid counting on every dashboard request |
| `passedCount`, `failedCount`, `skippedCount` | TestRun | Updated on each execution submission | Real-time progress without aggregation |

---

## 8.4 Cascade Strategy & Deletion Rules

### Soft Delete Cascade Chain:

```
Organization (soft-deleted)
  └─► All Users in org         → isDeleted: true
  └─► All Projects in org      → isDeleted: true
       └─► All Suites          → isDeleted: true
            └─► All Cases      → isDeleted: true
       └─► All Runs            → isDeleted: true
            └─► All Results    → isDeleted: true
  └─► All Notifications        → isDeleted: true
  (ActivityLog is NEVER deleted — retained for audit compliance)
```

### Per-Entity Deletion Rules:

| Entity Deleted | Cascade Action | Validation Before Delete |
|----------------|---------------|-------------------------|
| **Organization** | Soft-delete ALL child entities (users, projects, suites, cases, runs, results, notifications) | Only org owner can delete; subscription must be cancelled |
| **Project** | Soft-delete all suites, cases, and runs under it | No active (IN_PROGRESS) runs allowed; warn if PENDING runs exist |
| **TestSuite** | Soft-delete all test cases under it | Warn if cases are referenced in active runs |
| **TestCase** | Soft-delete case only (no children) | Cannot delete if part of an IN_PROGRESS run |
| **TestRun** | Soft-delete run and all execution results | Cannot delete if IN_PROGRESS (must abort first) |
| **User (Tester)** | Soft-delete user; reassign or soft-delete assigned runs | Warn if tester has PENDING/IN_PROGRESS runs |
| **RunExecutionResult** | Soft-delete result; update run counters | Generally not deleted individually |
| **Notification** | Soft-delete notification | No restrictions |
| **ActivityLog** | ❌ **NEVER DELETED** | Immutable audit trail |
| **SubscriptionPlan** | Soft-delete (mark inactive) | Cannot delete if any org is actively subscribed |

### Implementation — Cascade Service:

```
// In projectService.softDelete():
async softDelete(projectId, organizationId, deletedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    // 1. Validate no active runs
    const activeRuns = await TestRun.countDocuments({
      projectId,
      status: 'IN_PROGRESS',
      isDeleted: false
    });
    if (activeRuns > 0) {
      throw new AppError('Cannot delete project with active runs', 400);
    }
    
    // 2. Soft-delete project
    await Project.softDelete(projectId, deletedBy, { session });
    
    // 3. Cascade to suites
    await TestSuite.updateMany(
      { projectId, isDeleted: false },
      { isDeleted: true, deletedAt: new Date(), deletedBy },
      { session }
    );
    
    // 4. Cascade to cases
    await TestCase.updateMany(
      { projectId, isDeleted: false },
      { isDeleted: true, deletedAt: new Date(), deletedBy },
      { session }
    );
    
    // 5. Cascade to runs
    await TestRun.updateMany(
      { projectId, isDeleted: false },
      { isDeleted: true, deletedAt: new Date(), deletedBy },
      { session }
    );
    
    // 6. Cascade to execution results
    const runIds = await TestRun.find({ projectId }).distinct('_id');
    await RunExecutionResult.updateMany(
      { testRunId: { $in: runIds }, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { session }
    );
    
    // 7. Audit log (NOT in transaction — must persist even if rollback)
    await session.commitTransaction();
    
    await ActivityLog.create({
      organizationId, userId: deletedBy,
      action: 'PROJECT_DELETED',
      entityType: 'PROJECT', entityId: projectId
    });
    
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
```

---

## 8.5 Referential Integrity Rules

Since MongoDB does not enforce foreign keys, these are enforced at the **application layer**:

| Rule | Enforcement Point |
|------|-------------------|
| User.organizationId must reference existing Organization | Service layer — validate on create |
| Project.organizationId must match req.user.organizationId | Ownership middleware |
| TestSuite.projectId must reference existing Project in same org | Service layer — validate on create |
| TestCase.suiteId must reference existing Suite in same org | Service layer — validate on create |
| TestRun.testCaseIds must all belong to the same project | Service — batch validate with `$in` query |
| TestRun.assignedTo must be a TESTER in the same org | Service — validate role + org membership |
| RunExecutionResult.testCaseId must be in the parent TestRun.testCaseIds | Service — validate before create |

---

## 8.6 Mermaid ER Diagram

```mermaid
erDiagram
    Organization ||--o{ User : "hasMany"
    Organization ||--o{ Project : "hasMany"
    Organization ||--o| SubscriptionPlan : "subscribedTo"
    Organization ||--o{ ActivityLog : "hasMany"
    Organization ||--o{ Notification : "hasMany"

    Project ||--o{ TestSuite : "hasMany"
    Project ||--o{ TestRun : "hasMany"

    TestSuite ||--o{ TestCase : "hasMany"

    TestRun }o--o{ TestCase : "references"
    TestRun }o--|| User : "assignedTo"
    TestRun ||--o{ RunExecutionResult : "hasMany"

    RunExecutionResult }o--|| TestCase : "references"
    RunExecutionResult }o--|| User : "executedBy"

    User ||--o{ ActivityLog : "performs"
    User ||--o{ Notification : "receives"
```
