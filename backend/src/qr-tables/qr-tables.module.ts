import { Module } from '@nestjs/common';
import { QrTablesController } from './qr-tables.controller';
import { QrTablesService } from './qr-tables.service';

@Module({ controllers: [QrTablesController], providers: [QrTablesService] })
export class QrTablesModule {}
