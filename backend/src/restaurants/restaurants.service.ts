import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RestaurantsService {
  constructor(private prisma: PrismaService) {}

  findAll(countryId?: string) {
    return this.prisma.restaurant.findMany({
      where: countryId ? { countryId } : undefined,
      orderBy: { name: 'asc' },
    });
  }

  findOne(id: string) {
    return this.prisma.restaurant.findUnique({ where: { id } });
  }

  create(data: any) {
    return this.prisma.restaurant.create({ data });
  }

  update(id: string, data: any) {
    return this.prisma.restaurant.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.restaurant.delete({ where: { id } });
  }
}
