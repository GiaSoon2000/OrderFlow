import { OrderType, PaymentMethod, Status, OrderStatus, PaymentStatus } from '@prisma/client';

export function toOrderType(v: string): OrderType {
  if (v === 'dine-in') return OrderType.dine_in;
  if (v === 'take-away') return OrderType.take_away;
  return v as OrderType;
}

export function toPaymentMethod(v: string): PaymentMethod {
  if (v === 'e-wallet') return PaymentMethod.e_wallet;
  return v as PaymentMethod;
}

export function toStatus(v: string): Status {
  return v as Status;
}

export function toOrderStatus(v: string): OrderStatus {
  return v as OrderStatus;
}

export function toPaymentStatus(v: string): PaymentStatus {
  return v as PaymentStatus;
}
