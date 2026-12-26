import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  customer,
  type Customer,
  type NewCustomer,
} from '../database/schema/customer.schema.js';

@Injectable()
export class CustomerAuthRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findCustomerByEmail(email: string): Promise<Customer | null> {
    const [row] = await this.db
      .select()
      .from(customer)
      .where(eq(customer.email, email))
      .limit(1);
    return row ?? null;
  }

  async findCustomerByPhone(phoneNumber: string): Promise<Customer | null> {
    const [row] = await this.db
      .select()
      .from(customer)
      .where(eq(customer.phoneNumber, phoneNumber))
      .limit(1);
    return row ?? null;
  }

  async findCustomerById(id: string): Promise<Customer | null> {
    const [row] = await this.db
      .select()
      .from(customer)
      .where(eq(customer.id, id))
      .limit(1);
    return row ?? null;
  }

  async createCustomer(data: NewCustomer): Promise<Customer> {
    const [created] = await this.db.insert(customer).values(data).returning();
    return created;
  }

  async updateCustomerProfile(
    id: string,
    data: Partial<Pick<NewCustomer, 'fullName' | 'phoneNumber' | 'avatar'>>,
  ): Promise<Customer | null> {
    const [updated] = await this.db
      .update(customer)
      .set(data)
      .where(eq(customer.id, id))
      .returning();
    return updated ?? null;
  }

  async updateCustomerPassword(
    id: string,
    hashedPassword: string,
  ): Promise<Customer | null> {
    const [updated] = await this.db
      .update(customer)
      .set({ password: hashedPassword })
      .where(eq(customer.id, id))
      .returning();
    return updated ?? null;
  }
}
