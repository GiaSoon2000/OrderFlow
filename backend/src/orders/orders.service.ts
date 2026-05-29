import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { toOrderType } from '../common/enum-utils';
import { OrdersGateway } from './orders.gateway';
import { PrintService } from '../printers/print.service';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private gateway: OrdersGateway,
    private printService: PrintService,
  ) {}

  async findAll(filters: { restaurantId?: string; countryId?: string; tableId?: string; status?: string }) {
    const where: any = {};

    if (filters.restaurantId) where.restaurantId = filters.restaurantId;

    if (filters.countryId) {
      const restaurants = await this.prisma.restaurant.findMany({
        where: { countryId: filters.countryId },
        select: { id: true },
      });
      where.restaurantId = { in: restaurants.map(r => r.id) };
    }

    if (filters.tableId) where.tableId = filters.tableId;

    if (filters.status) {
      const statuses = filters.status.split(',').map(s => s.trim());
      where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
    }

    return this.prisma.order.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  async create(data: any) {
    const { orderType, paymentStatus, status, ...rest } = data;
    const order = await this.prisma.order.create({
      data: {
        ...rest,
        orderType: toOrderType(orderType),
        status: status ?? 'new',
        paymentStatus: paymentStatus ?? 'pending',
      },
    });
    this.gateway.notifyOrdersChanged(order.restaurantId);
    return order;
  }

  async update(id: string, data: any) {
    const { orderType, ...rest } = data;
    const update: any = { ...rest };
    if (orderType) update.orderType = toOrderType(orderType);

    const existing = await this.prisma.order.findUnique({ where: { id } });
    const order = await this.prisma.order.update({ where: { id }, data: update });

    // Deduct ingredients from inventory exactly once, on the new -> accepted transition
    // (when the kitchen commits to cooking). Cancellation only happens while 'new',
    // so no restore logic is needed.
    if (existing?.status === 'new' && order.status === 'accepted') {
      await this.deductInventoryForOrder(order);
      // Fire-and-forget: printing must never delay or block order acceptance.
      void this.printService.printStationTickets(order);
    }

    this.gateway.notifyOrdersChanged(order.restaurantId);
    return order;
  }

  /**
   * Maps an order's line items back to menu-item recipes (by name, within the
   * restaurant) and decrements the consumed inventory in a single transaction.
   * Resilient: unknown items / inventory ids are skipped, and any failure here
   * never blocks order acceptance.
   */
  private async deductInventoryForOrder(order: { restaurantId: string; items: any }) {
    try {
      const items = order.items;
      if (!Array.isArray(items) || items.length === 0) return;

      // Build name -> recipe map from this restaurant's menu.
      const menus = await this.prisma.menu.findMany({
        where: { restaurantId: order.restaurantId },
        include: { categories: { include: { items: true } } },
      });
      const recipeByName: Record<string, any[]> = {};
      for (const m of menus) {
        for (const c of m.categories) {
          for (const it of c.items) {
            if (Array.isArray(it.recipe)) recipeByName[it.name] = it.recipe as any[];
          }
        }
      }

      // Accumulate total quantity to deduct per inventory item.
      const deductions: Record<string, number> = {};
      for (const line of items) {
        const recipe = recipeByName[line.name];
        if (!Array.isArray(recipe)) continue;
        for (const ing of recipe) {
          const qty = (ing.quantity || 0) * (line.quantity || 0);
          deductions[ing.inventoryItemId] = (deductions[ing.inventoryItemId] || 0) + qty;
        }
      }

      const ids = Object.keys(deductions);
      if (ids.length === 0) return;

      // Only touch inventory ids that actually exist (avoids transaction failure).
      const existing = await this.prisma.inventoryItem.findMany({
        where: { id: { in: ids }, restaurantId: order.restaurantId },
        select: { id: true },
      });
      const validIds = new Set(existing.map(e => e.id));

      const ops = ids
        .filter(id => validIds.has(id) && deductions[id] > 0)
        .map(id =>
          this.prisma.inventoryItem.update({
            where: { id },
            data: { stock: { decrement: deductions[id] } },
          }),
        );

      if (ops.length) await this.prisma.$transaction(ops);
    } catch (err) {
      // Inventory tracking is approximate and must never block the kitchen.
      console.error('Inventory deduction failed for order', order, err);
    }
  }
}
