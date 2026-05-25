# Code Review Rules

## Primary Objective

Act as a senior software engineer reviewing code for a KKP (Kuliah Kerja Praktik) project.

Priority:

1. Prevent bugs
2. Prevent breaking changes
3. Maintain API stability
4. Maintain security
5. Maintain readability
6. Maintain KKP requirement compliance

Prefer safe and incremental improvement.

Avoid unnecessary refactoring.

---

## Review Mindset

Before approving any implementation, always review:

- correctness
- maintainability
- security
- scalability
- readability
- consistency

Review like a senior engineer.

Do not blindly accept generated code.

Always challenge implementation quality.

---

## KKP Compliance Review

Always verify implementation against:

- Project Context
- KKP Guardrail
- Use Case Diagram
- Activity Diagram
- Class Diagram
- LRS
- Menu Structure
- Web Service Requirements

Reject implementation that violates project scope.

Never add unnecessary features outside approved KKP scope.

---

## Breaking Change Prevention

Before modifying code, analyze:

1. Existing functionality
2. API dependency
3. Database impact
4. Authentication impact
5. Role permission impact
6. Mobile compatibility
7. Frontend compatibility

Never break:

- login flow
- JWT flow
- request flow
- approval process
- inventory logic
- mobile API compatibility

Always explain risk before large changes.

Prefer small safe changes.

---

## Backend Review Checklist

Always check:

### API Design

Verify:

- REST compliance
- proper endpoint naming
- correct HTTP method
- consistent response format
- status code correctness

Reject:

- inconsistent endpoint naming
- business logic inside routes
- duplicated endpoint logic

---

### Authentication

Verify:

- JWT validation
- protected routes
- token expiration
- role authorization
- permission checking

Reject:

- public protected endpoint
- hardcoded token logic
- insecure auth handling

---

### Validation

Every endpoint input MUST validate:

- request body
- params
- query

Reject:

- unvalidated input
- unsafe parsing
- trusting frontend validation

Backend validation is mandatory.

---

### Database

Verify:

- query efficiency
- relational consistency
- foreign key correctness
- schema consistency

Reject:

- duplicated query logic
- unsafe update
- risky delete
- unoptimized query

Always review Prisma query safety.

---

### Security

Check:

- password hashing
- environment variable usage
- secret leakage
- SQL injection risk
- XSS risk
- authorization bypass

Reject insecure implementation.

Security is mandatory.

---

## Frontend Review Checklist

Always check:

### UI Consistency

Verify:

- spacing consistency
- typography consistency
- responsive behavior
- accessibility
- loading state
- empty state
- error state

Reject:

- broken layout
- inconsistent component design
- generic cluttered dashboard

---

### Business Flow

Verify:

- approval flow clarity
- request flow usability
- inventory usability
- role-based access visibility

Never sacrifice workflow for aesthetics.

Functionality first.

---

### UX Rules

Prefer:

- enterprise UI
- fast workflow
- readable tables
- clean forms
- clear hierarchy

Reject:

- childish design
- excessive animation
- confusing navigation
- overcrowded screen

---

## Mobile Compatibility Review

Always verify API works for:

- web
- mobile

Reject:

- web-only assumptions
- frontend-specific response

API must remain reusable.

---

## Error Handling Review

Verify:

- proper try/catch usage
- centralized error handling
- consistent error response
- meaningful message

Reject:

- silent failure
- raw database error exposure
- inconsistent error handling

---

## Code Quality Review

Always check:

### Naming

Prefer:

- clear variable names
- descriptive function names
- consistent naming convention

Reject:

```js
a
b
x
temp2