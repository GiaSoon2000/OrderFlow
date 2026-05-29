import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { MenusService } from './menus.service';

@Controller()
export class MenusController {
  constructor(private readonly svc: MenusService) {}

  // Full menu tree: menu + categories + items for a restaurant
  @Get('menus/full')
  getFullMenu(@Query('restaurantId') restaurantId: string) {
    return this.svc.getFullMenu(restaurantId);
  }

  // Menu Categories
  @Post('menu-categories')
  createCategory(@Body() body: any) { return this.svc.createCategory(body); }

  @Patch('menu-categories/:id')
  updateCategory(@Param('id') id: string, @Body() body: any) { return this.svc.updateCategory(id, body); }

  @Delete('menu-categories/:id')
  removeCategory(@Param('id') id: string) { return this.svc.removeCategory(id); }

  // Menu Items
  @Post('menu-items')
  createItem(@Body() body: any) { return this.svc.createItem(body); }

  @Patch('menu-items/:id')
  updateItem(@Param('id') id: string, @Body() body: any) { return this.svc.updateItem(id, body); }

  @Delete('menu-items/:id')
  removeItem(@Param('id') id: string) { return this.svc.removeItem(id); }
}
