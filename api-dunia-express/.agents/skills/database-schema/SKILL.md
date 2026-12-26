---
name: database-schema
description: Create and update database schemas using NestJS, Drizzle ORM, and PostgreSQL.
---

# Database Schema Skill

## Technology
- NestJS
- Drizzle ORM
- PostgreSQL

## Schema Rules
- Use Drizzle ORM for all database schemas.
- Use numeric for monetary values.
- Use camelCase for TypeScript properties.
- Use snake_case for PostgreSQL table and column names.
- Create relations properly using foreign keys and indexes.
- Use singular names for tables and plural names for relations.
- Define relations and foreign keys properly.
- Use indexes for frequently queried columns.
- Follow the existing project schema conventions.
- Every table primary key or id is unique, not null, and if id is integer then it is auto-incremented.

## Migration Rules
- Do not modify schema unless explicitly requested.
- Do not generate migrations unless explicitly requested.
- Do not run database migrations without permission.
- Only modify the requested schema.
- Preserve existing database tables and relations.
