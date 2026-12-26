import type { Customer } from '../../database/schema/customer.schema.js';

export interface CustomerResponseDto {
  id: string;
  orderAddressId: number | null;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function sanitizeCustomer(customer: Customer): CustomerResponseDto {
  return {
    id: customer.id,
    orderAddressId: customer.orderAddressId,
    fullName: customer.fullName,
    email: customer.email,
    phoneNumber: customer.phoneNumber,
    avatar: customer.avatar,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}
