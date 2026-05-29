import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class QrTablesService {
  constructor(private prisma: PrismaService) {}

  findAll(restaurantId: string) {
    return this.prisma.qrTable.findMany({ where: { restaurantId }, orderBy: { tableName: 'asc' } });
  }

  create(data: any) {
    return this.prisma.qrTable.create({ data: { ...data, qrUrl: data.qrUrl ?? '', status: data.status ?? 'active' } });
  }

  update(id: string, data: any) {
    return this.prisma.qrTable.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.qrTable.delete({ where: { id } });
  }
}
