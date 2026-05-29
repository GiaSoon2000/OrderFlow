import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { QrTablesService } from './qr-tables.service';

@Controller('qr-tables')
export class QrTablesController {
  constructor(private readonly svc: QrTablesService) {}

  @Get() findAll(@Query('restaurantId') restaurantId: string) { return this.svc.findAll(restaurantId); }
  @Post() create(@Body() body: any) { return this.svc.create(body); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.svc.update(id, body); }
  @Delete(':id') remove(@Param('id') id: string) { return this.svc.remove(id); }
}
