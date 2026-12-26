# Customer Authentication — Design

## 1. High-Level Architecture

Customer authentication lives in its own isolated NestJS module (`src/customer-auth/`) following the existing Controller → Service → Repository architecture. It uses **Passport.js** with **token-based JWT auth** (`Authorization: Bearer <token>`) and keeps customer tokens strictly separate from admin/staff auth (`src/auth/`).

```mermaid
flowchart TD
    Client["Storefront Client"]
    Ctrl["CustomerAuthController"]
    LocalGuard["CustomerLocalAuthGuard\n(passport-local)"]
    AccessGuard["AccessTokenGuard\n(passport-jwt)"]
    RefreshGuard["RefreshTokenGuard\n(passport-jwt)"]
    Svc["CustomerAuthService"]
    Repo["CustomerAuthRepository"]
    DB[("PostgreSQL\n(customer / customer_refresh_sessions)")]

    Client -->|"POST /customer-auth/login"| LocalGuard --> Ctrl
    Client -->|"GET /me, POST /logout-all"| AccessGuard --> Ctrl
    Client -->|"POST /refresh, POST /logout"| RefreshGuard --> Ctrl
    Client -->|"POST /register"| Ctrl
    Ctrl --> Svc --> Repo --> DB
```

## 2. Token Architecture

| Token         | Env Var Secret       | Default TTL | Strategy Name   | Payload                                                      |
| ------------- | -------------------- | ----------- | --------------- | ------------------------------------------------------------ |
| Access Token  | `JWT_ACCESS_SECRET`  | `15m`       | `access-token`  | `{ sub: customer.id, email, type: 'customer' }`              |
| Refresh Token | `JWT_REFRESH_SECRET` | `7d`        | `refresh-token` | `{ sub: customer.id, jti, tokenFamilyId, type: 'customer' }` |

### Key Design Decisions
- **Token-based delivery:** Tokens are returned in JSON (`{ accessToken, refreshToken, expiresIn }`) and sent on subsequent requests using `Authorization: Bearer <token>`.
- **Domain isolation:** Every customer JWT contains `type: 'customer'`. Both `AccessTokenStrategy` and `RefreshTokenStrategy` reject tokens where `type !== 'customer'`, preventing cross-access between customer and admin/staff endpoints.
- **Session persistence & rotation:** Refresh tokens are hashed (SHA-256) before storing in the database as `tokenHash`. Each refresh rotates the token inside a DB transaction and revokes the previous session.
- **Reuse detection:** If a revoked refresh token is reused, all sessions sharing its `tokenFamilyId` are immediately revoked.

## 3. Sequence Flows

### Registration
```mermaid
sequenceDiagram
    participant C as Client
    participant Ctrl as CustomerAuthController
    participant Svc as CustomerAuthService
    participant Repo as CustomerAuthRepository
    participant DB as PostgreSQL

    C->>Ctrl: POST /customer-auth/register
    Ctrl->>Svc: register(dto)
    Svc->>Repo: findByEmail / findByPhoneNumber
    Repo->>DB: SELECT ... FROM customer
    alt duplicate exists
        Svc-->>C: 409 Conflict
    else unique
        Svc->>Svc: bcrypt.hash(password)
        Svc->>Repo: createCustomer(...)
        Repo->>DB: INSERT INTO customer RETURNING safe fields
        Svc-->>C: 201 Created (sanitized customer)
    end
```

### Login
```mermaid
sequenceDiagram
    participant C as Client
    participant G as CustomerLocalAuthGuard
    participant S as CustomerLocalStrategy
    participant Svc as CustomerAuthService
    participant Repo as CustomerAuthRepository

    C->>G: POST /customer-auth/login (email, password)
    G->>S: validate(email, password)
    S->>Svc: validateCustomer(email, password)
    Svc->>Repo: findByEmail(normalizedEmail)
    Svc->>Svc: bcrypt.compare(password, hash)
    alt invalid credentials
        S-->>C: 401 Unauthorized
    else valid
        Svc->>Svc: sign accessToken & refreshToken
        Svc->>Repo: createRefreshSession(hashedToken, familyId, meta)
        Svc-->>C: 200 OK { user, accessToken, refreshToken, expiresIn }
    end
```

### Refresh Token Rotation
```mermaid
sequenceDiagram
    participant C as Client
    participant G as RefreshTokenGuard
    participant Svc as CustomerAuthService
    participant Repo as CustomerAuthRepository

    C->>G: POST /customer-auth/refresh (Bearer refreshToken)
    G->>Svc: refresh(payload, rawToken)
    Svc->>Repo: findSessionByTokenHash(hash(rawToken))
    alt session missing or expired
        Svc-->>C: 401 Unauthorized
    else session already revoked (reuse detected)
        Svc->>Repo: revokeFamily(tokenFamilyId)
        Svc-->>C: 401 Unauthorized
    else active session
        Svc->>Repo: rotateSessionTransaction(...)
        Svc-->>C: 200 OK { accessToken, refreshToken, expiresIn }
    end
```

## 4. Module & File Design

```
src/customer-auth/
├── customer-auth.module.ts
├── customer-auth.controller.ts
├── customer-auth.service.ts
├── customer-auth.repository.ts
├── dto/
│   ├── customer-register.dto.ts
│   ├── customer-login.dto.ts
│   └── customer-auth-response.dto.ts
├── types/
│   └── customer-auth.types.ts
├── strategies/
│   ├── customer-local.strategy.ts
│   ├── access-token.strategy.ts
│   └── refresh-token.strategy.ts
└── guards/
    ├── customer-local-auth.guard.ts
    ├── access-token.guard.ts
    └── refresh-token.guard.ts
```

## 5. Data Model

### Existing Table: `customer` (`src/database/schema/customer.schema.ts`)
- `id` (uuid, PK)
- `orderAddressId` (integer, nullable FK → `address.id`)
- `fullName` (varchar 255, not null)
- `email` (varchar 255, not null, unique)
- `phoneNumber` (varchar 30, nullable, unique)
- `password` (text, not null)
- `avatar` (text, nullable)
- `createdAt`, `updatedAt` (timestamptz, not null)

### Required New Table (Pending Approval): `customer_refresh_sessions`
The existing `refresh_sessions` table references `users.id` (admin/staff), not `customer.id`. A separate table is recommended:
- `id` (uuid, PK)
- `customerId` (uuid, not null, FK → `customer.id`, `onDelete: 'cascade'`)
- `tokenHash` (text, not null, indexed)
- `tokenFamilyId` (text, not null, indexed)
- `expiresAt` (timestamp, not null, indexed)
- `revokedAt` (timestamp, nullable)
- `createdAt` (timestamp, defaultNow, not null)
- `lastUsedAt` (timestamp, nullable)
- `ipAddress` (text, nullable)
- `userAgent` (text, nullable)

## 6. DTO Contracts

- **`CustomerRegisterDto`**: `fullName` (string, non-empty, max 255), `email` (email, normalized), `password` (string, min 8), `phoneNumber?` (string, max 30).
- **`CustomerLoginDto`**: `email` (email, normalized), `password` (string, non-empty).
- **`CustomerResponseDto`**: `id`, `fullName`, `email`, `phoneNumber`, `avatar`, `createdAt`, `updatedAt` (excludes `password`).
- **`CustomerAuthTokensResponseDto`**: `accessToken`, `refreshToken`, `expiresIn`, optional `user: CustomerResponseDto`.

## 7. Security Controls

- **Password hashing:** `bcrypt` with cost factor matching existing auth module.
- **No secret leakage:** Never return `password`, `tokenHash`, or raw DB errors.
- **Rate limiting:** `@Throttle()` on `register`, `login`, and `refresh`.
- **SQL injection prevention:** Parameterized Drizzle ORM queries only.
- **Generic login errors:** Always return `Invalid email or password` on failure.
- **Validation:** Global `ValidationPipe` with `whitelist: true` to reject unknown fields.
