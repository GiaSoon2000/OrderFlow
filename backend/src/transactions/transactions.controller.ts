import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { TransactionsService } from './transactions.service';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly svc: TransactionsService) {}

  @Get()
  findAll(
    @Query('restaurantId') restaurantId?: string,
    @Query('countryId') countryId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.svc.findAll({ restaurantId, countryId, startDate, endDate });
  }

  @Post()
  create(@Body() body: any) { return this.svc.create(body); }
}
