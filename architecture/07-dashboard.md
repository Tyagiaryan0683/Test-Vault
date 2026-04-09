# 7. Dashboard Aggregation Logic

---

## 7.1 Organization Dashboard Metrics

### Metrics to Compute:

| Metric | Source Collection | Query Strategy |
|--------|------------------|----------------|
| Total Projects | Project | `countDocuments` |
| Active Test Runs | TestRun | `countDocuments` with status filter |
| Total Test Cases | TestCase | `countDocuments` |
| Passed Count | RunExecutionResult | `aggregate` group by status |
| Failed Count | RunExecutionResult | `aggregate` group by status |
| Skipped Count | RunExecutionResult | `aggregate` group by status |
| Execution Percentage | TestRun | `(executed / total) * 100` |
| Tester Count | User | `countDocuments` with role filter |

---

## 7.2 Aggregation Pipeline — Organization Dashboard

### Pipeline: Execution Stats (Pass / Fail / Skip)

```
RunExecutionResult.aggregate([
  // Stage 1: Match only this org's results
  {
    $match: {
      organizationId: ObjectId("org_id"),
      isDeleted: false
    }
  },
  
  // Stage 2: Group by status and count
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 }
    }
  },
  
  // Stage 3: Reshape into named fields
  {
    $group: {
      _id: null,
      results: {
        $push: { status: "$_id", count: "$count" }
      },
      total: { $sum: "$count" }
    }
  }
])

// Output:
{
  results: [
    { status: "PASS", count: 342 },
    { status: "FAIL", count: 58 },
    { status: "SKIP", count: 20 }
  ],
  total: 420
}
```

### Pipeline: Test Run Progress Overview

```
TestRun.aggregate([
  {
    $match: {
      organizationId: ObjectId("org_id"),
      isDeleted: false
    }
  },
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 },
      totalCases: { $sum: "$totalCases" },
      totalPassed: { $sum: "$passedCount" },
      totalFailed: { $sum: "$failedCount" },
      totalSkipped: { $sum: "$skippedCount" }
    }
  }
])
```

### Pipeline: Execution Percentage Per Run

```
TestRun.aggregate([
  {
    $match: {
      organizationId: ObjectId("org_id"),
      status: "IN_PROGRESS",
      isDeleted: false
    }
  },
  {
    $addFields: {
      executedCount: {
        $add: ["$passedCount", "$failedCount", "$skippedCount"]
      }
    }
  },
  {
    $addFields: {
      executionPercentage: {
        $cond: {
          if: { $eq: ["$totalCases", 0] },
          then: 0,
          else: {
            $multiply: [
              { $divide: ["$executedCount", "$totalCases"] },
              100
            ]
          }
        }
      }
    }
  },
  {
    $project: {
      name: 1,
      projectId: 1,
      assignedTo: 1,
      totalCases: 1,
      executedCount: 1,
      executionPercentage: { $round: ["$executionPercentage", 1] },
      dueDate: 1
    }
  }
])
```

---

## 7.3 Tester Performance Metrics

### Pipeline: Per-Tester Stats

```
RunExecutionResult.aggregate([
  {
    $match: {
      organizationId: ObjectId("org_id"),
      isDeleted: false
    }
  },
  // Group by tester
  {
    $group: {
      _id: "$executedBy",
      totalExecuted: { $sum: 1 },
      passed: {
        $sum: { $cond: [{ $eq: ["$status", "PASS"] }, 1, 0] }
      },
      failed: {
        $sum: { $cond: [{ $eq: ["$status", "FAIL"] }, 1, 0] }
      },
      skipped: {
        $sum: { $cond: [{ $eq: ["$status", "SKIP"] }, 1, 0] }
      },
      avgDuration: { $avg: "$duration" }
    }
  },
  // Calculate pass rate
  {
    $addFields: {
      passRate: {
        $round: [
          { $multiply: [{ $divide: ["$passed", "$totalExecuted"] }, 100] },
          1
        ]
      }
    }
  },
  // Lookup tester details
  {
    $lookup: {
      from: "users",
      localField: "_id",
      foreignField: "_id",
      as: "tester"
    }
  },
  { $unwind: "$tester" },
  {
    $project: {
      testerName: "$tester.name",
      testerEmail: "$tester.email",
      totalExecuted: 1,
      passed: 1,
      failed: 1,
      skipped: 1,
      passRate: 1,
      avgDuration: { $round: ["$avgDuration", 0] }
    }
  },
  { $sort: { passRate: -1 } }
])
```

---

## 7.4 Project-Level Dashboard Pipeline

```
// Combine multiple aggregations for a single project

const projectDashboard = await Promise.all([
  // 1. Suite count
  TestSuite.countDocuments({ projectId, isDeleted: false }),
  
  // 2. Case count by priority
  TestCase.aggregate([
    { $match: { projectId: ObjectId(projectId), isDeleted: false } },
    { $group: { _id: "$priority", count: { $sum: 1 } } }
  ]),
  
  // 3. Run status distribution
  TestRun.aggregate([
    { $match: { projectId: ObjectId(projectId), isDeleted: false } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]),
  
  // 4. Overall execution results
  RunExecutionResult.aggregate([
    {
      $lookup: {
        from: "testruns",
        localField: "testRunId",
        foreignField: "_id",
        as: "run"
      }
    },
    { $unwind: "$run" },
    { $match: { "run.projectId": ObjectId(projectId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]),
  
  // 5. Recent activity
  ActivityLog.find({
    entityType: { $in: ['PROJECT', 'SUITE', 'TESTCASE', 'TESTRUN', 'EXECUTION'] },
    organizationId
  }).sort({ createdAt: -1 }).limit(15)
]);
```

---

## 7.5 Index Optimization for Aggregations

### Critical Indexes:

| Collection | Index | Used By |
|-----------|-------|---------|
| RunExecutionResult | `{ organizationId: 1, status: 1 }` | Org-wide pass/fail/skip counts |
| RunExecutionResult | `{ executedBy: 1, status: 1 }` | Tester performance metrics |
| RunExecutionResult | `{ testRunId: 1 }` | Per-run result aggregation |
| TestRun | `{ organizationId: 1, status: 1 }` | Run status distribution |
| TestRun | `{ projectId: 1, status: 1 }` | Project-level run stats |
| TestRun | `{ assignedTo: 1, status: 1 }` | Tester's assigned runs |
| TestCase | `{ projectId: 1, isDeleted: 1 }` | Case count per project |
| ActivityLog | `{ organizationId: 1, createdAt: -1 }` | Recent activity feed |

### Optimization Rules:
- **Covered queries** — Indexes should cover `$match` and `$sort` stages
- **$match first** — Always place `$match` as the first pipeline stage to leverage indexes
- **Limit $lookup** — Use `$lookup` sparingly; prefer denormalized counts where possible
- **Denormalized counters** — TestRun stores `passedCount`, `failedCount`, `skippedCount` to avoid aggregation for simple progress checks

---

## 7.6 Real-Time Update Strategy

### Option A: Socket.IO (Recommended for this use case)

```
Use Case: Live test run progress updates

Architecture:
┌─────────┐    WebSocket     ┌──────────┐     Events     ┌──────────┐
│ Browser │ ◄──────────────► │ Socket.IO│ ◄────────────── │ Service  │
│ Client  │                  │  Server  │                 │  Layer   │
└─────────┘                  └──────────┘                 └──────────┘

Events Emitted:
  'run:progress'      → When tester submits execution result
  'run:completed'     → When tester completes a run
  'notification:new'  → When new notification is created

Room Strategy:
  Organization room: org:{organizationId}  → All org-level updates
  Project room: project:{projectId}        → Project-specific updates
  User room: user:{userId}                 → Personal notifications
```

### When to Use Socket.IO:
- Test run progress bars (real-time percentage updates)
- Notification badges (instant unread count)
- Dashboard widgets (live pass/fail counters during active runs)

### Option B: Polling (Simpler alternative)

```
Use Case: Dashboard pages that don't need instant updates

Strategy:
  - Poll /api/dashboard/org every 30 seconds
  - Poll /api/notifications/unread-count every 15 seconds
  - Use ETag headers to avoid unnecessary data transfer
  - Client stops polling when tab is not visible (Page Visibility API)
```

### Recommendation:
- Use **Socket.IO** for test execution progress and notifications
- Use **Polling** for dashboard aggregate stats (acceptable 30s delay)
- Use **HTTP cache headers** (ETag / Last-Modified) for semi-static data
