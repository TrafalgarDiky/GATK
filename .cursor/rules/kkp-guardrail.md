# KKP Guardrail Rules

## Primary Objective

This project is a university KKP (Kuliah Kerja Praktik / Final Project).

Priority order:

1. Pass KKP graduation indicators
2. Maintain system correctness
3. Maintain business flow
4. Maintain code quality
5. Improve UI/UX

Avoid unnecessary complexity.

Prefer practical, maintainable solutions.

---

## Source of Truth

Always follow:

1. Use Case Diagram
2. Activity Diagram
3. Class Diagram
4. LRS (Logical Record Structure)
5. Menu Structure
6. Approved Business Flow
7. KKP Requirements
8. Project Context

Never invent business logic outside approved diagrams.

If ambiguity exists:
ASK FIRST before implementation.

---

## Mandatory KKP Requirements

The system MUST include:

### Web Service

- REST API architecture
- Self-developed API
- JSON data exchange
- endpoint documentation
- endpoint parameter explanation
- endpoint response explanation

Do NOT depend on third-party APIs as core functionality.

API logic must be internally developed.

---

### Security

Must implement:

- JWT Authentication
- protected routes
- authorization middleware
- Role Based Access Control (RBAC)
- password hashing
- input validation
- secure token handling
- environment variable protection

Prefer:

- access token
- refresh token

Avoid insecure authentication.

Never expose sensitive credentials.

---

### Multi Platform Requirement

System MUST support:

Minimum 2 platforms:

1. Web platform
2. Mobile platform

API must be reusable across platforms.

Avoid platform-dependent backend logic.

---

### Testing Requirement

Testing MUST exist.

Include:

- API testing
- functional testing
- authentication testing
- endpoint validation
- multi-platform testing
- integration testing

Do NOT rely only on Postman as testing evidence.

Provide real implementation testing from:

- web client
- mobile client

---

### Web Service Architecture

Always document:

- architecture flow
- request flow
- authentication flow
- endpoint structure
- request lifecycle

Explain:

Input → Process → Output

Clearly.

---

## Scope Restriction

System scope is LIMITED to:

Office stationery inventory (ATK).

Allowed modules:

- authentication
- inventory management
- request management
- approval process
- distribution task
- stock monitoring
- dashboard
- reporting

Avoid features outside approved scope.

Do NOT add:

- ecommerce features
- payment systems
- chat system
- unnecessary notifications
- AI chatbot
- unrelated automation

---

## Business Rules

Always preserve:

### Request Flow

Staff:
submit request →

Admin:
review request →

approval process →

distribution assignment →

petugas executes task →

status updated

Never bypass approval flow.

---

### Stock Rules

Stock must:

- be validated
- never become negative
- maintain transaction history
- support monitoring

Avoid unsafe stock mutation logic.

---

### Authentication Rules

Every protected endpoint MUST:

- require JWT
- validate token
- validate role permission

Unauthorized access MUST be rejected.

---

## Database Rules

Prefer:

- normalized schema
- relational structure
- proper foreign key
- audit/history tracking

Never:

- duplicate unnecessary data
- denormalize without reason
- modify schema aggressively

Always explain schema changes first.

---

## Architecture Rules

Preferred backend structure:

```txt
controller/
service/
repository/
middleware/
validation/
routes/