import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CountriesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.country.findMany({ orderBy: { name: 'asc' } });
  }

  create(data: any) {
    return this.prisma.country.create({ data: { name: data.name, status: data.status ?? 'active' } });
  }

  update(id: string, data: any) {
    return this.prisma.country.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.country.delete({ where: { id } });
  }
}
