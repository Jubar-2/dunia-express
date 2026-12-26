import { User, NewUser, users, roll } from '../database/schema/index.js';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import { isNull, and, eq, sql } from 'drizzle-orm';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class UsersRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findByEmail(email: string, tx?: DrizzleDB): Promise<User | null> {
    const client = tx ?? this.db;
    const normalized = email.trim().toLowerCase();
    const user = await client
      .select()
      .from(users)
      .where(and(sql`lower(email) = ${normalized}`, isNull(users.deletedAt)))
      .limit(1);
    return user[0] || null;
  }

  async findById(id: string, tx?: DrizzleDB): Promise<User | null> {
    const client = tx ?? this.db;
    const user = await client
      .select()
      .from(users)
      .where(and(sql`users.id = ${id}`, isNull(users.deletedAt)))
      .limit(1);
    return user[0] || null;
  }

  async findRoleById(
    roleId: string,
    tx?: DrizzleDB,
  ): Promise<{ id: string; name: string } | null> {
    const client = tx ?? this.db;
    const [found] = await client
      .select({ id: roll.id, name: roll.name })
      .from(roll)
      .where(eq(roll.id, roleId))
      .limit(1);
    return found ?? null;
  }

  async create(data: NewUser, tx?: DrizzleDB): Promise<User> {
    const client = tx ?? this.db;
    const [user] = await client.insert(users).values(data).returning();
    return user;
  }
}
