# Project Context - GATK

## Project Name
GATK (Sistem Informasi Gudang Alat Tulis Kantor)

## Project Type
KKP / Final Project (Web Service Based Information System)

## Purpose
Build an integrated office stationery inventory system (ATK warehouse) to improve request management, approval workflow, stock monitoring, and distribution process.

The system replaces manual workflows using Google Forms and Google Spreadsheet with an integrated web and mobile solution using REST API.

---

## Background Problem

Current workflow still uses:

- Google Form for item requests
- Google Spreadsheet for stock recording and request management

This creates several problems:

1. Delayed request communication to admin
2. No real-time request status tracking
3. Manual confirmation between staff and admin
4. Poorly integrated data management
5. Distribution task monitoring is difficult
6. Risk of communication errors
7. Limited inventory visibility

Existing systems mostly focus only on stock recording and web platform, without:

- mobile integration
- secure API implementation
- real-time monitoring
- structured distribution workflow

---

## Main Solution

Develop an integrated inventory system with:

### Web Platform
Used by:
- Admin
- Staff

Purpose:
- inventory management
- request management
- approval process
- stock monitoring

### Mobile Platform
Used by:
- Petugas distribusi

Purpose:
- view assigned tasks
- update distribution status
- real-time activity tracking

Both platforms are connected using:

- REST Web Service API
- JSON data exchange
- JWT Authentication

---

## KKP Requirements (Must Pass)

The system MUST implement:

- REST API (self-developed)
- JWT Authentication
- API Security
- Multi-platform integration
- Web + Mobile implementation
- Endpoint documentation
- API architecture explanation
- Testing implementation
- Endpoint parameter & response explanation

Do NOT use third-party APIs as primary system logic.

API must be built internally.

---

## Problem Statements

The system must answer:

1. How to improve weaknesses of Google Form and Spreadsheet based inventory process?
2. How to provide real-time request status tracking?
3. How to integrate web and mobile applications through REST API?
4. How to secure API access using JWT?

---

## Scope / Limitations

System scope:

1. Only for office stationery inventory (ATK)
2. Web platform:
   - Admin
   - Staff
3. Mobile platform:
   - Distribution officer (Petugas)
4. Data exchange:
   - JSON
5. Authentication:
   - JWT only
6. Architecture:
   - REST API

Avoid building outside approved scope.

---

## User Roles

### Admin
Responsibilities:
- manage inventory
- manage stock
- process requests
- approval management
- assign distribution task
- monitor reports

### Staff
Responsibilities:
- submit request
- monitor request status

### Petugas
Responsibilities:
- view assigned delivery task
- update delivery status

---

## Business Goals

The system should:

- reduce manual process
- reduce communication delays
- improve stock visibility
- improve approval workflow
- improve request tracking
- improve operational efficiency
- support real-time monitoring

---

## Technical Stack

### Frontend (Web)
- React.js (with Vite)
- JavaScript (NOT TypeScript)
- TailwindCSS
- shadcn/ui

### Backend
- Express.js (JavaScript ESM, NOT TypeScript)
- Prisma ORM
- PostgreSQL

### Mobile
- Flutter (real APK build, NOT Expo)

### Authentication
- JWT Authentication (access + refresh token)
- Role Based Access Control (RBAC)

---

## Architecture Rules

Must follow:

- REST API architecture
- modular backend structure
- secure API design
- reusable frontend components
- maintainable code
- scalable database structure

Prefer:
- controller
- service
- repository pattern

Avoid:
- monolithic controller logic
- duplicated code
- hardcoded permission logic

---

## UI / UX Direction

Design style:

- enterprise
- professional
- clean
- modern
- non-template feeling
- fast workflow

Prioritize:

- dashboard clarity
- readable tables
- efficient forms
- approval visibility
- inventory usability

Avoid:

- childish UI
- excessive animation
- crowded layouts
- generic SaaS template look

---

## AI Working Rules

Before coding:

1. Understand uploaded diagrams
2. Follow use case diagram
3. Follow activity diagram
4. Follow database design
5. Follow menu structure
6. Follow KKP graduation indicators

Never:
- invent business logic
- modify architecture aggressively
- break existing functionality
- change schema carelessly

Always:
- explain major decisions
- review implementation risk
- prioritize KKP compliance