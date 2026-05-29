import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryUnit } from '@prisma/client';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  findAll(restaurantId: string) {
    return this.prisma.inventoryItem.findMany({ where: { restaurantId }, orderBy: { name: 'asc' } });
  }

  create(data: any) {
    return this.prisma.inventoryItem.create({
      data: { ...data, unit: data.unit as InventoryUnit },
    });
  }

  update(id: string, data: any) {
    const { id: _id, ...rest } = data;
    if (rest.unit) rest.unit = rest.unit as InventoryUnit;
    if (rest.stock !== undefined) rest.stock = Number(rest.stock);
    if (rest.reorderLevel !== undefined) rest.reorderLevel = Number(rest.reorderLevel);
    return this.prisma.inventoryItem.update({ where: { id }, data: rest });
  }

  remove(id: string) {
    return this.prisma.inventoryItem.delete({ where: { id } });
  }
}
