# Customer Authentication — Implementation Tasks

## Phase 1: Prerequisites & Approval

- [ ] Confirm approval to install Passport dependencies (`@nestjs/passport`, `passport`, `passport-jwt`, `passport-local`, `@types/passport-jwt`, `@types/passport-local`) if not already in `package.json`.
- [ ] Confirm approval for schema change: add `customer_refresh_sessions` table (since `refresh_sessions` references `users.id`).
- [ ] Generate and apply database migration after explicit approval.

## Phase 2: Module Scaffolding, Types & DTOs

- [ ] Create `src/customer-auth/types/customer-auth.types.ts` (JWT payload types, safe customer type, session metadata type).
- [ ] Create `src/customer-auth/dto/customer-register.dto.ts` with `class-validator` and `class-transformer` (email normalization).
- [ ] Create `src/customer-auth/dto/customer-login.dto.ts`.
- [ ] Create `src/customer-auth/dto/customer-auth-response.dto.ts`.

## Phase 3: Repository Layer

- [ ] Create `src/customer-auth/customer-auth.repository.ts`.
- [ ] Implement `findById`, `findByEmail`, and `findByPhoneNumber` (selecting safe columns where appropriate).
- [ ] Implement `createCustomer` returning sanitized customer fields.
- [ ] Implement refresh session methods: `createRefreshSession`, `findSessionByTokenHash`, `revokeSession`, `revokeFamily`, and `revokeAllCustomerSessions`.

## Phase 4: Service Layer

- [ ] Create `src/customer-auth/customer-auth.service.ts`.
- [ ] Implement `register` (duplicate check, `bcrypt.hash`, transaction, safe response).
- [ ] Implement `validateCustomer` (email normalization, `bcrypt.compare`, generic `401`).
- [ ] Implement `login` (issue `accessToken` + `refreshToken` with `type: 'customer'`, persist hashed session).
- [ ] Implement `refresh` (session validation, reuse detection via `tokenFamilyId`, transactional rotation).
- [ ] Implement `logout` and `logoutAll`.
- [ ] Implement `getMe`.

## Phase 5: Passport Strategies & Guards

- [ ] Create `src/customer-auth/strategies/customer-local.strategy.ts`.
- [ ] Create `src/customer-auth/strategies/access-token.strategy.ts` (`Authorization: Bearer`, verifies `JWT_ACCESS_SECRET` & `type === 'customer'`).
- [ ] Create `src/customer-auth/strategies/refresh-token.strategy.ts` (`Authorization: Bearer`, verifies `JWT_REFRESH_SECRET` & `type === 'customer'`).
- [ ] Create `src/customer-auth/guards/customer-local-auth.guard.ts`.
- [ ] Create `src/customer-auth/guards/access-token.guard.ts`.
- [ ] Create `src/customer-auth/guards/refresh-token.guard.ts`.

## Phase 6: Controller & Module Wiring

- [ ] Create `src/customer-auth/customer-auth.controller.ts` with endpoints:
  - `POST /customer-auth/register` (`@Public()`, `@Throttle()`)
  - `POST /customer-auth/login` (`@Public()`, `CustomerLocalAuthGuard`, `@Throttle()`)
  - `POST /customer-auth/refresh` (`@Public()`, `RefreshTokenGuard`, `@Throttle()`)
  - `POST /customer-auth/logout` (`@Public()`, `RefreshTokenGuard`)
  - `POST /customer-auth/logout-all` (`AccessTokenGuard`)
  - `GET /customer-auth/me` (`AccessTokenGuard`)
- [ ] Create `src/customer-auth/customer-auth.module.ts` and register it in `src/app.module.ts`.

## Phase 7: Testing & Verification

- [ ] Unit tests (`customer-auth.service.spec.ts`): hashing, login, duplicates, refresh rotation, reuse detection, safe responses.
- [ ] Controller tests (`customer-auth.controller.spec.ts`): route guards, DTO validation, response shape.
- [ ] Integration tests: Drizzle unique constraints, transaction rollback, SQL injection safety.
- [ ] E2E tests (Supertest): full `register → login → me → refresh → logout` flow, `409`/`401` handling, customer/admin token isolation.
- [ ] Run Jest tests and TypeScript type-check / build.
