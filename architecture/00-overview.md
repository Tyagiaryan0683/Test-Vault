# TestVault — Modern Test Management Tool

## Backend Architecture Document (v1.0)

> **Architecture Type:** Production-Ready Multi-Tenant SaaS Backend
> **Tech Stack:** Node.js 24 · Express · MongoDB · JWT · NodeMailer
> **Date:** April 2026

---

## Table of Contents

| # | Section | File |
|---|---------|------|
| 1 | Authentication System Design | `01-authentication.md` |
| 2 | MongoDB Schema Design | `02-schemas.md` |
| 3 | Complete API Endpoint Structure | `03-endpoints.md` |
| 4 | Backend Request Flow Design | `04-request-flow.md` |
| 5 | Full User Flows | `05-user-flows.md` |
| 6 | Security Layer Design | `06-security.md` |
| 7 | Dashboard Aggregation Logic | `07-dashboard.md` |
| 8 | Database Relationship Structure | `08-relationships.md` |
| 9 | Folder Structure | `09-folder-structure.md` |

---

## System Overview

TestVault is a SaaS Test Management Tool that manages software testing workflows across multiple organizations with strict tenant isolation.

### Core Roles

| Role | Code | Capabilities |
|------|------|-------------|
| **Organization (Admin)** | `ORG` | Create projects, suites, test cases, test runs; assign testers; view dashboards & reports |
| **Tester** | `TESTER` | View assigned runs, execute test cases, mark results (PASS/FAIL/SKIP), add comments |

### Core Principles

- **Multi-Organization Isolation** — Every query scoped to `organizationId`
- **Role-Based Access Control (RBAC)** — Middleware-enforced role checks
- **Soft Delete** — All entities use `isDeleted` + `deletedAt` fields; never hard-delete
- **Audit Logging** — Every mutation creates an `ActivityLog` entry
- **Subscription Limits** — Resource creation validated against plan limits
- **Production Security** — Rate limiting, input validation, injection prevention, helmet, CORS

### High-Level Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Client     │────▶│  Express API │────▶│   MongoDB    │
│  (Frontend)  │◀────│  (Node.js)   │◀────│  (Mongoose)  │
└──────────────┘     └──────┬───────┘     └──────────────┘
                           │
                     ┌─────┴─────┐
                     │ Services  │
                     ├───────────┤
                     │ NodeMailer│
                     │ JWT Auth  │
                     │ Socket.IO │
                     └───────────┘
```

### Request Processing Pipeline

```
Client Request
  → Rate Limiter
    → Route Matcher
      → Auth Middleware (JWT verification)
        → Role Middleware (RBAC check)
          → Ownership Middleware (tenant isolation)
            → Validator (Joi/express-validator)
              → Controller (request/response handling)
                → Service Layer (business logic)
                  → Model (Mongoose ODM)
                    → MongoDB
                      → Response
```
