# Customer Authentication Technical Design

## 1. Overview

This document describes the technical implementation of customer authentication in `api-dunia-express`.

It provides storefront customer registration, login, token refresh, logout, logout-all, and authenticated profile retrieval while keeping customer authentication strictly separated from admin/staff authentication (`src/auth`).

## 2. Technology Stack

- NestJS
- Drizzle ORM
- PostgreSQL
- `bcrypt` (password hashing)
- `@nestjs/jwt` (access and refresh tokens)
- `@nestjs/passport`, `passport`, `passport-jwt`, `passport-local` (authentication strategies and guards)
- `@nestjs/throttler` (rate limiting)
- `class-validator` and `class-transformer` (DTO validation)
- Jest and Supertest (unit, integration, and E2E testing)

## 3. Architecture

Follow the existing Controller → Service → Repository architecture.

Request flow:

```
HTTP Request
↓
CustomerAuthController
↓
CustomerAuthService
↓
CustomerAuthRepository
↓
PostgreSQL (via Drizzle ORM)
```

- Reuse existing common infrastructure where appropriate:
  - `@Public()` decorator
  - `@CurrentUser()` decorator
  - `ResponseTransformInterceptor`
- Pure **token-based authentication** using `Authorization: Bearer <token>` headers (no cookies, no CSRF cookie).
- Keep customer JWT claims and session scope strictly isolated from admin/staff auth (`src/auth`).

## 4. Backend Module Structure

`src/customer-auth/`

- `customer-auth.module.ts`
- `customer-auth.controller.ts`
- `customer-auth.service.ts`
- `customer-auth.repository.ts`

`src/customer-auth/dto/`

- `customer-register.dto.ts`
- `customer-login.dto.ts`
- `customer-auth-response.dto.ts`

`src/customer-auth/types/`

- `customer-auth.types.ts`

`src/customer-auth/strategies/`

- `customer-local.strategy.ts` (Passport `local` strategy for email/password login)
- `access-token.strategy.ts` (Passport `jwt` strategy extracting access token from `Authorization: Bearer <token>`)
- `refresh-token.strategy.ts` (Passport `jwt` strategy extracting refresh token from `Authorization: Bearer <token>`)

`src/customer-auth/guards/`

- `customer-local-auth.guard.ts` (`AuthGuard('customer-local')`)
- `access-token.guard.ts` (`AuthGuard('access-token')`)
- `refresh-token.guard.ts` (`AuthGuard('refresh-token')`)

## 5. Responsibilities

### CustomerAuthController

- Handle HTTP requests under `/customer-auth`.
- Validate incoming request DTOs.
- Apply Passport guards (`CustomerLocalAuthGuard`, `AccessTokenGuard`, `RefreshTokenGuard`), `@Public()`, `@Throttle()`, and `@HttpCode()` as appropriate.
- Return sanitized response DTOs with `accessToken`, `refreshToken`, and `expiresIn` on login/refresh (never expose `password` or `tokenHash`).

### Passport Strategies

- **`CustomerLocalStrategy` (`customer-local`):** Authenticates strictly with `email` and `password` (there is no `username` field in this project). Delegates credential verification to `CustomerAuthService.validateCustomer()` and attaches the sanitized customer object to `req.user`.
- **`AccessTokenStrategy` (`access-token`):** Uses `passport-jwt` with `ExtractJwt.fromAuthHeaderAsBearerToken()`. Verifies signature (`JWT_ACCESS_SECRET`), expiration, and `type === 'customer'` claim before attaching the customer payload to `req.user`.
- **`RefreshTokenStrategy` (`refresh-token`):** Uses `passport-jwt` with `ExtractJwt.fromAuthHeaderAsBearerToken()`. Verifies signature (`JWT_REFRESH_SECRET`), expiration, and `type === 'customer'`, and attaches the raw refresh token alongside the payload for session validation and rotation.

### CustomerAuthService

- Implement customer registration, login, token refresh, logout, logout-all, and `getMe` business logic.
- Normalize email (trim and lowercase) and validate uniqueness of `email` and optional `phoneNumber`.
- Hash passwords with `bcrypt` and verify credentials using constant-time `bcrypt.compare`.
- Issue short-lived JWT access tokens and rotating refresh tokens.
- Detect refresh token reuse and revoke the compromised token family.
- Coordinate multi-write operations inside database transactions with rollback on failure.
- Map database constraint violations to appropriate NestJS exceptions without leaking internal DB errors.

### CustomerAuthRepository

- Execute all Drizzle ORM queries against the `customer` table (and customer refresh session table once approved).
- Look up customers by `id`, `email`, and `phoneNumber`.
- Insert new customer records and select only safe columns for API responses.
- Manage refresh session creation, lookup, rotation, and revocation.
- No business logic inside the repository.

## 6. Workflows

### Token Design (Access & Refresh Tokens)

| Token         | Secret Env Var       | Default TTL              | Delivery                                      | Payload                                                      |
| ------------- | -------------------- | ------------------------ | --------------------------------------------- | ------------------------------------------------------------ |
| Access Token  | `JWT_ACCESS_SECRET`  | Short-lived (e.g. `15m`) | `Authorization: Bearer <accessToken>` header  | `{ sub: customer.id, email, type: 'customer' }`              |
| Refresh Token | `JWT_REFRESH_SECRET` | Long-lived (e.g. `7d`)   | `Authorization: Bearer <refreshToken>` header | `{ sub: customer.id, jti, tokenFamilyId, type: 'customer' }` |

- **Isolation:** Both tokens include `type: 'customer'` so they are rejected by admin/staff auth guards and vice versa.
- **Rotation:** Every `POST /customer-auth/refresh` issues a new access token and a new refresh token, revoking the previous refresh session inside a transaction.
- **Storage:** Only a hash (`tokenHash`) of the refresh token is persisted in the database—never the raw token.
- **Reuse detection:** If an already-revoked refresh token is presented, all sessions sharing its `tokenFamilyId` are revoked immediately and `401 Unauthorized` is returned.

### Customer Registration Workflow

1. Validate `CustomerRegisterDto`.
2. Normalize `email` (lowercase, trim) and optional `phoneNumber`.
3. Check for existing customer with the same `email` or `phoneNumber`.
4. Reject duplicates with `409 Conflict`.
5. Hash `password` using `bcrypt`.
6. Create the customer record in PostgreSQL inside a transaction.
7. Optionally issue auth cookies or return the sanitized customer profile.
8. Never return `password` in the response.

### Customer Login Workflow

1. Validate `CustomerLoginDto`.
2. `CustomerLocalAuthGuard` invokes `CustomerLocalStrategy` (`passport-local`).
3. Normalize `email`, look up the customer record, and verify `password` using `bcrypt.compare`.
4. Reject invalid credentials with a generic `401 Unauthorized` message.
5. Generate JWT access token and refresh token (scoped with `type: 'customer'`).
6. Persist hashed refresh token session metadata (`ipAddress`, `userAgent`, `expiresAt`, `tokenFamilyId`).
7. Return `{ user, accessToken, refreshToken, expiresIn }`.

### Token Refresh Workflow

1. `RefreshTokenGuard` invokes `RefreshTokenStrategy` to extract and verify the refresh token from the `Authorization: Bearer <refreshToken>` header.
2. Hash and look up the session record.
3. Reject missing, expired, or revoked tokens with `401 Unauthorized`.
4. If a revoked token is reused, revoke the entire `tokenFamilyId`.
5. Rotate the refresh token and issue a new access token inside a transaction.
6. Return `{ accessToken, refreshToken, expiresIn }`.

### Logout / Logout-All Workflow

1. `logout`: require `RefreshTokenGuard`, revoke the current refresh session, and return a success message.
2. `logout-all`: require `AccessTokenGuard`, revoke all active refresh sessions for that customer, and return a success message.

## 7. Database

Use the existing Drizzle schema as the source of truth.

Existing table in `src/database/schema/customer.schema.ts`:

- `customer`
  - `id` (uuid, primary key)
  - `orderAddressId` (integer, nullable FK -> `address.id`)
  - `fullName` (varchar 255, not null)
  - `email` (varchar 255, not null, unique)
  - `phoneNumber` (varchar 30, nullable, unique)
  - `password` (text, not null)
  - `avatar` (text, nullable)
  - `createdAt` (timestamptz, not null)
  - `updatedAt` (timestamptz, not null)

> **Schema Requirement:** The existing `refresh_sessions` table in `src/database/schema/refresh-sessions.schema.ts` has a foreign key to `users.id` (admin/staff users), not `customer.id`. To support server-side refresh token rotation and revocation for customers, a schema change (e.g. a `customer_refresh_sessions` table) is required and must be explicitly approved before modifying schema or migration files.

## 8. API Endpoints

### Register Customer

`POST /customer-auth/register` (`@Public()`, rate-limited)

- Request: `CustomerRegisterDto` (`fullName`, `email`, `password`, optional `phoneNumber`)
- Response: `201 Created` with sanitized customer profile
- Errors: `400 Bad Request`, `409 Conflict` (duplicate email or phone number)

### Login Customer

`POST /customer-auth/login` (`@Public()`, `CustomerLocalAuthGuard`, rate-limited)

- Request: `CustomerLoginDto` (`email`, `password`)
- Response: `200 OK` with `{ user, accessToken, refreshToken, expiresIn }`
- Errors: `400 Bad Request`, `401 Unauthorized`

### Refresh Token

`POST /customer-auth/refresh` (`@Public()`, `RefreshTokenGuard`, rate-limited)

- Header: `Authorization: Bearer <refreshToken>`
- Response: `200 OK` with `{ accessToken, refreshToken, expiresIn }`
- Errors: `401 Unauthorized`

### Logout

`POST /customer-auth/logout` (`@Public()`, `RefreshTokenGuard`)

- Header: `Authorization: Bearer <refreshToken>`
- Response: `200 OK` with `{ message: 'Logged out successfully' }`

### Logout All Sessions

`POST /customer-auth/logout-all` (`AccessTokenGuard`)

- Header: `Authorization: Bearer <accessToken>`
- Response: `200 OK` with `{ message: 'All active sessions have been revoked successfully' }`
- Errors: `401 Unauthorized`

### Get Current Customer

`GET /customer-auth/me` (`AccessTokenGuard`)

- Header: `Authorization: Bearer <accessToken>`
- Response: `200 OK` with sanitized customer profile
- Errors: `401 Unauthorized`

## 9. Validation

- `fullName`: required, non-empty string, max length 255.
- `email`: required, valid email format, normalized to lowercase and trimmed.
- `phoneNumber`: optional string, max length 30, valid phone format when provided.
- `password`: required string with strong minimum length (e.g. at least 8 characters) on registration.
- Reject unknown properties via `ValidationPipe` (`whitelist: true`).
- Use camelCase for all TypeScript DTO properties.

## 10. Security

- Hash passwords with `bcrypt` before persistence; never store or log plaintext passwords.
- Never return `password`, `tokenHash`, or internal database errors in API responses.
- Transmit tokens strictly via `Authorization: Bearer <token>` headers over HTTPS in production.
- Rate-limit `register`, `login`, and `refresh` endpoints using `@Throttle()`.
- Use parameterized Drizzle ORM queries exclusively to prevent SQL injection.
- Scope customer JWT payload with a distinct subject/type (e.g. `type: 'customer'`) so customer tokens cannot access admin/staff endpoints and vice versa.
- Enforce generic error messages on login failure to prevent account enumeration.

## 11. Testing Strategy

### Unit Tests (Jest)

- Password hashing and credential verification.
- Duplicate email and phone number rejection.
- Email normalization.
- Generic error handling on invalid login.
- Refresh token rotation and reuse detection.
- Response DTO omits sensitive fields (`password`).

### Integration Tests (Jest)

- Registration persists customer record correctly with hashed password.
- Unique constraint handling for `email` and `phoneNumber`.
- Transaction rollback on registration/refresh failure.
- SQL injection payloads passed to email/phone/login inputs are safely handled.

### E2E Tests (Supertest)

- Customer registers, logs in, fetches `/customer-auth/me`, refreshes tokens, and logs out.
- Duplicate registration returns `409 Conflict`.
- Invalid login returns `401 Unauthorized`.
- Unauthenticated request to `/customer-auth/me` and `/customer-auth/logout-all` returns `401 Unauthorized`.
- Customer token cannot access admin-only endpoints.

## 12. Constraints

- Follow the existing Controller → Service → Repository architecture.
- Do not modify database schema or generate migrations without explicit approval.
- Confirm before installing new dependencies (`@nestjs/passport`, `passport`, `passport-jwt`, `passport-local`, and their `@types/*` packages) if not already in `package.json`.
- Reuse existing common decorators, guards, interceptors, and cookie utilities where appropriate.
