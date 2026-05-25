# API Architecture Rules

## Primary Objective

Build a secure, maintainable, and scalable REST API architecture for a KKP web service system.

Priority:

1. KKP requirement compliance
2. Security
3. Maintainability
4. Multi-platform compatibility
5. Clear endpoint structure

The API MUST support:

- Web Client
- Mobile Client

Same API must work consistently across platforms.

---

## API Style

Architecture style:

REST API only.

Data exchange:

JSON only.

Base API pattern:

```txt
/api/v1/