import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { PrintersService } from './printers.service';
import { PrintService } from './print.service';

@Controller('printers')
export class PrintersController {
  constructor(
    private readonly svc: PrintersService,
    private readonly print: PrintService,
  ) {}

  @Get() findAll(@Query('restaurantId') restaurantId: string) { return this.svc.findAll(restaurantId); }
  @Post() create(@Body() body: any) { return this.svc.create(body); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.svc.update(id, body); }
  @Delete(':id') remove(@Param('id') id: string) { return this.svc.remove(id); }

  // Send a test page to a configured printer.
  @Post(':id/test') test(@Param('id') id: string) { return this.print.testPrint(id); }
}
