import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

const ENUM_MAP: Record<string, Record<string, string>> = {
  orderType: { dine_in: 'dine-in', take_away: 'take-away' },
  paymentMethod: { e_wallet: 'e-wallet' },
};

function deepTransform(value: any, key?: string): any {
  if (value === null || value === undefined) return value;
  if (typeof value === 'bigint') return Number(value);
  if (Array.isArray(value)) return value.map(item => deepTransform(item));
  if (value !== null && typeof value === 'object' && typeof value.toNumber === 'function') {
    return value.toNumber();
  }
  if (value instanceof Date) return value;
  if (value !== null && typeof value === 'object') {
    const result: Record<string, any> = {};
    for (const k of Object.keys(value)) {
      const child = deepTransform(value[k], k);
      result[k] = typeof child === 'string' && ENUM_MAP[k] ? (ENUM_MAP[k][child] ?? child) : child;
    }
    return result;
  }
  return value;
}

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(map(data => deepTransform(data)));
  }
}
