import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';
import { CountriesModule } from './countries/countries.module';
import { RestaurantsModule } from './restaurants/restaurants.module';
import { UsersModule } from './users/users.module';
import { MenusModule } from './menus/menus.module';
import { OrdersModule } from './orders/orders.module';
import { TransactionsModule } from './transactions/transactions.module';
import { QrTablesModule } from './qr-tables/qr-tables.module';
import { PrintersModule } from './printers/printers.module';
import { InventoryModule } from './inventory/inventory.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CountriesModule,
    RestaurantsModule,
    UsersModule,
    MenusModule,
    OrdersModule,
    TransactionsModule,
    QrTablesModule,
    PrintersModule,
    InventoryModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
