import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PrinterStation } from '@prisma/client';

@Injectable()
export class PrintersService {
  constructor(private prisma: PrismaService) {}

  findAll(restaurantId: string) {
    return this.prisma.printer.findMany({ where: { restaurantId } });
  }

  create(data: any) {
    return this.prisma.printer.create({
      data: { ...data, station: data.station as PrinterStation, status: data.status ?? 'offline' },
    });
  }

  update(id: string, data: any) {
    const { id: _id, ...rest } = data;
    if (rest.station) rest.station = rest.station as PrinterStation;
    return this.prisma.printer.update({ where: { id }, data: rest });
  }

  remove(id: string) {
    return this.prisma.printer.delete({ where: { id } });
  }
}
