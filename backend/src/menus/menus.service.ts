import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MenuItemStation } from '@prisma/client';

@Injectable()
export class MenusService {
  constructor(private prisma: PrismaService) {}

  async getFullMenu(restaurantId: string) {
    const menus = await this.prisma.menu.findMany({
      where: { restaurantId },
      include: {
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: { items: true },
        },
      },
    });
    return menus;
  }

  createCategory(data: any) {
    return this.prisma.menuCategory.create({ data });
  }

  updateCategory(id: string, data: any) {
    return this.prisma.menuCategory.update({ where: { id }, data });
  }

  removeCategory(id: string) {
    return this.prisma.menuCategory.delete({ where: { id } });
  }

  createItem(data: any) {
    const { consumedItems, ...rest } = data;
    return this.prisma.menuItem.create({
      data: {
        ...rest,
        station: rest.station as MenuItemStation,
        recipe: consumedItems ?? rest.recipe ?? undefined,
      },
    });
  }

  updateItem(id: string, data: any) {
    const { consumedItems, id: _id, ...rest } = data;
    const update: any = { ...rest };
    if (consumedItems !== undefined) update.recipe = consumedItems;
    if (update.price !== undefined) update.price = Number(update.price);
    return this.prisma.menuItem.update({ where: { id }, data: update });
  }

  removeItem(id: string) {
    return this.prisma.menuItem.delete({ where: { id } });
  }
}
