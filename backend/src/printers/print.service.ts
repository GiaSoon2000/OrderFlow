import { Injectable } from '@nestjs/common';
import * as net from 'net';
import { PrismaService } from '../prisma/prisma.service';
import { buildStationTicket, buildReceipt, EscPos } from './escpos';

const DEFAULT_PORT = 9100; // standard raw ESC/POS / JetDirect port
const CONNECT_TIMEOUT_MS = 4000;
const TAX_RATE = 0.10;

// Prisma stores enums with underscores (dine_in, take_away, e_wallet);
// printed tickets should show the hyphenated display form.
const display = (v: string) => String(v ?? '').replace(/_/g, '-');

@Injectable()
export class PrintService {
  constructor(private prisma: PrismaService) {}

  // ipAddress may be "host" or "host:port"
  private parseTarget(ipAddress: string): { host: string; port: number } {
    const [host, port] = (ipAddress || '').split(':');
    return { host, port: port ? parseInt(port, 10) : DEFAULT_PORT };
  }

  /**
   * Opens a raw TCP socket to the printer and writes the byte buffer.
   * Resolves { ok, error } — never throws — so callers can fire-and-forget.
   */
  async sendBytes(ipAddress: string, data: Buffer): Promise<{ ok: boolean; error?: string }> {
    const { host, port } = this.parseTarget(ipAddress);
    return new Promise(resolve => {
      const socket = new net.Socket();
      let done = false;
      const finish = (ok: boolean, error?: string) => {
        if (done) return;
        done = true;
        socket.destroy();
        resolve({ ok, error });
      };
      socket.setTimeout(CONNECT_TIMEOUT_MS);
      socket.once('error', e => finish(false, e.message));
      socket.once('timeout', () => finish(false, 'connection timed out'));
      socket.connect(port, host, () => {
        socket.write(data, () => finish(true));
      });
    });
  }

  private async tableName(tableId: string): Promise<string> {
    const t = await this.prisma.qrTable.findUnique({ where: { id: tableId } });
    return t?.tableName || tableId;
  }

  private pickPrinter(printers: any[], station: string) {
    return printers.find(p => p.station === station && p.status === 'online')
      || printers.find(p => p.station === station)
      || null;
  }

  /** Print kitchen/bar tickets, routing each item to its station's printer. */
  async printStationTickets(order: any): Promise<void> {
    try {
      const items: any[] = Array.isArray(order.items) ? order.items : [];
      if (!items.length) return;

      const [restaurant, printers, tableName] = await Promise.all([
        this.prisma.restaurant.findUnique({ where: { id: order.restaurantId } }),
        this.prisma.printer.findMany({ where: { restaurantId: order.restaurantId } }),
        this.tableName(order.tableId),
      ]);

      const byStation: Record<string, any[]> = {};
      for (const it of items) {
        const st = it.station || 'kitchen';
        (byStation[st] ||= []).push(it);
      }

      for (const [station, stationItems] of Object.entries(byStation)) {
        const printer = this.pickPrinter(printers, station);
        if (!printer) {
          console.warn(`[print] no '${station}' printer for restaurant ${order.restaurantId}`);
          continue;
        }
        const bytes = buildStationTicket({
          restaurantName: restaurant?.name || '',
          tableName,
          orderId: order.id,
          station,
          orderType: display(order.orderType),
          pax: order.pax,
          createdAt: new Date(order.createdAt).toLocaleString(),
          items: stationItems.map(i => ({ name: i.name, quantity: i.quantity })),
        });
        const res = await this.sendBytes(printer.ipAddress, bytes);
        console.log(`[print] ${station} ticket -> ${printer.name} (${printer.ipAddress}): ${res.ok ? 'OK' : 'FAILED - ' + res.error}`);
      }
    } catch (err) {
      console.error('[print] printStationTickets error', err);
    }
  }

  /** Print the cashier receipt for a completed transaction. */
  async printReceipt(transaction: any): Promise<void> {
    try {
      const items: any[] = Array.isArray(transaction.items) ? transaction.items : [];
      const [restaurant, printers, tableName] = await Promise.all([
        this.prisma.restaurant.findUnique({ where: { id: transaction.restaurantId } }),
        this.prisma.printer.findMany({ where: { restaurantId: transaction.restaurantId } }),
        this.tableName(transaction.tableId),
      ]);

      const printer = this.pickPrinter(printers, 'cashier');
      if (!printer) {
        console.warn(`[print] no 'cashier' printer for restaurant ${transaction.restaurantId}`);
        return;
      }

      const total = Number(transaction.totalAmount);
      const subtotal = total / (1 + TAX_RATE);
      const tax = total - subtotal;
      const bytes = buildReceipt({
        restaurantName: restaurant?.name || '',
        tableName,
        orderId: transaction.orderId,
        items: items.map(i => ({ name: i.name, quantity: i.quantity, price: Number(i.price) })),
        subtotal,
        tax,
        total,
        paymentMethod: display(transaction.paymentMethod),
        createdAt: new Date(transaction.createdAt).toLocaleString(),
      });
      const res = await this.sendBytes(printer.ipAddress, bytes);
      console.log(`[print] receipt -> ${printer.name} (${printer.ipAddress}): ${res.ok ? 'OK' : 'FAILED - ' + res.error}`);
    } catch (err) {
      console.error('[print] printReceipt error', err);
    }
  }

  /** Manual test print (for a "Test Printer" button). Awaited — returns the result. */
  async testPrint(printerId: string): Promise<{ ok: boolean; error?: string }> {
    const printer = await this.prisma.printer.findUnique({ where: { id: printerId } });
    if (!printer) return { ok: false, error: 'printer not found' };

    const bytes = new EscPos()
      .init()
      .align('center').size(2, 2).bold(true).line('TEST PRINT')
      .size(1, 1).bold(false).rule()
      .align('left')
      .line(`Printer: ${printer.name}`)
      .line(`Station: ${printer.station}`)
      .line(`Address: ${printer.ipAddress}`)
      .rule()
      .line('If you can read this,')
      .line('the printer works!')
      .feed(3).cut()
      .build();

    return this.sendBytes(printer.ipAddress, bytes);
  }
}
