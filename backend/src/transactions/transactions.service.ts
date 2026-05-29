import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { toOrderType, toPaymentMethod } from '../common/enum-utils';
import { PrintService } from '../printers/print.service';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService, private printService: PrintService) {}

  async findAll(filters: { restaurantId?: string; countryId?: string; startDate?: string; endDate?: string }) {
    const where: any = {};

    if (filters.restaurantId) where.restaurantId = filters.restaurantId;

    if (filters.countryId) {
      const restaurants = await this.prisma.restaurant.findMany({
        where: { countryId: filters.countryId },
        select: { id: true },
      });
      where.restaurantId = { in: restaurants.map(r => r.id) };
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt.gte = new Date(filters.startDate);
      if (filters.endDate) where.createdAt.lte = new Date(filters.endDate);
    }

    return this.prisma.transaction.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  async create(data: any) {
    const { orderType, paymentMethod, ...rest } = data;
    const transaction = await this.prisma.transaction.create({
      data: {
        ...rest,
        orderType: toOrderType(orderType),
        paymentMethod: toPaymentMethod(paymentMethod),
      },
    });
    // Fire-and-forget: print the cashier receipt without blocking the response.
    void this.printService.printReceipt(transaction);
    return transaction;
  }
}
