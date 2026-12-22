# API Development Rules — AGENTS.md

## 1. Architecture
- Follow Controller → Service → Repository architecture.
- Controllers handle HTTP requests, validation, and responses.
- Services contain business logic.
- Repositories contain all database queries and Drizzle ORM operations.
- Never execute database queries directly inside Controllers or Services.
- Keep responsibilities separated.

## 2. Database & Drizzle ORM
- Use Drizzle ORM for all database operations.
- Follow the existing Drizzle schema and relations.
- Use proper joins, relational queries, and transactions.
- Avoid raw SQL unless Drizzle ORM cannot reasonably support the operation.
- Do not duplicate database queries unnecessarily.
- Prevent N+1 query problems.
- Handle nullable fields and relations correctly.

## 3. Schema & Migration Rules
- Do not modify database schema or migration files unless explicitly requested.
- The developer/user is responsible for schema changes and migrations.
- Never execute database migrations, schema push, database reset, or destructive DB operations without explicit permission.
- If a feature requires a schema change, explain the requirement before implementing it.
- Never silently work around missing database columns by excluding them from queries.

## 4. DTO & Validation
- Use DTOs for API request and response validation.
- Use `class-validator` and `class-transformer` according to existing project conventions.
- Validate all user inputs.
- Avoid using `any`.
- Use proper TypeScript types and enums.
- Do not trust frontend-provided IDs or values without validation.

## 5. Authentication & Authorization
- Follow the existing authentication and authorization system.
- Use existing guards and decorators.
- Never bypass authentication unless the endpoint is explicitly public.
- Never expose access tokens, refresh tokens, passwords, or sensitive user information in API responses or logs.

## 6. Business Logic
- Keep business logic inside Services.
- Do not duplicate business logic across multiple endpoints.
- Ensure Create, Update, Delete, and Preview APIs use consistent business rules.
- Handle duplicate records correctly.
- Respect existing foreign key relationships and unique constraints.
- Use transactions for operations involving multiple related database writes.
- Ensure transaction rollback on failure.

## 7. API Design
- Follow existing endpoint naming and response conventions.
- Use appropriate HTTP methods and status codes.
- Keep request and response structures consistent.
- Return meaningful error messages.
- Do not expose internal database errors directly to clients.
- Implement pagination for list endpoints where appropriate.

## 8. Repository Rules
- All database queries must be inside the corresponding Repository.
- Repositories should not contain business logic.
- Use clear and descriptive method names.
- Reuse existing repository methods when appropriate.
- Avoid unnecessary query duplication.

## 9. Error Handling
- Use NestJS exceptions appropriately.
- Handle database errors and constraint violations.
- Do not swallow exceptions silently.
- Do not return success responses when an operation fails.
- Log errors appropriately without exposing sensitive data.

## 10. Code Quality
- Follow existing project coding conventions.
- Use strict TypeScript typing.
- Keep methods small and focused.
- Avoid unnecessary refactoring.
- Do not introduce new dependencies without explicit approval.
- Do not leave TODOs, mock data, or placeholder implementations in production APIs.

## 11. Testing
- Add or update tests for changed functionality.
- Test success and failure cases.
- Test validation, authorization, and transaction rollback where applicable.
- Test duplicate handling and edge cases.
- Run relevant tests and TypeScript checks after implementation.

## 12. Existing Code First
- Inspect the existing implementation before making changes.
- Reuse existing modules, services, repositories, DTOs, and utilities.
- Do not create duplicate implementations.
- Do not assume schema, relations, or API contracts; verify them from the actual codebase.

## 13. Final Report
After completing a task, report:
- Files changed
- APIs modified or created
- Business logic implemented
- Tests executed and their results
- Any unresolved issues or schema requirements