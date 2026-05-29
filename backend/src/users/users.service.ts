import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(role?: string, countryId?: string) {
    const where: any = {};
    if (role) where.role = role as UserRole;
    if (countryId) {
      // For RestaurantAdmin scoped to a country, find via restaurants in that country
      if (role === 'RestaurantAdmin') {
        const restaurants = await this.prisma.restaurant.findMany({
          where: { countryId },
          select: { id: true },
        });
        where.restaurantId = { in: restaurants.map(r => r.id) };
        delete where.countryId;
      } else {
        where.countryId = countryId;
      }
    }
    return this.prisma.user.findMany({ where });
  }

  create(data: any) {
    return this.prisma.user.create({ data });
  }

  update(id: string, data: any) {
    return this.prisma.user.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.user.delete({ where: { id } });
  }
}
