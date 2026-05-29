// ESC/POS command builder + receipt/ticket formatters.
// Pure (no I/O) so it can be unit-tested and reused regardless of how the
// bytes ultimately reach the printer (direct TCP, local agent, or CloudPRNT).

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

// 32 chars is safe for 58mm paper; 80mm printers simply leave more right margin.
export const LINE_WIDTH = 32;

export class EscPos {
  private chunks: Buffer[] = [];

  init() { this.chunks.push(Buffer.from([ESC, 0x40])); return this; }

  align(a: 'left' | 'center' | 'right') {
    const n = a === 'center' ? 1 : a === 'right' ? 2 : 0;
    this.chunks.push(Buffer.from([ESC, 0x61, n]));
    return this;
  }

  bold(on: boolean) { this.chunks.push(Buffer.from([ESC, 0x45, on ? 1 : 0])); return this; }

  // width/height multipliers 1..8 (GS ! n)
  size(w: number, h: number) {
    const cw = Math.max(1, Math.min(8, w)) - 1;
    const ch = Math.max(1, Math.min(8, h)) - 1;
    const n = ((cw << 4) | ch) & 0xff;
    this.chunks.push(Buffer.from([GS, 0x21, n]));
    return this;
  }

  text(s: string) { this.chunks.push(Buffer.from(s, 'ascii')); return this; }
  line(s = '') { this.text(s); this.chunks.push(Buffer.from([LF])); return this; }
  rule(ch = '-') { return this.line(ch.repeat(LINE_WIDTH)); }
  feed(n = 1) { this.chunks.push(Buffer.from([ESC, 0x64, n & 0xff])); return this; }
  cut() { this.chunks.push(Buffer.from([GS, 0x56, 66, 0])); return this; } // partial cut + feed

  build() { return Buffer.concat(this.chunks); }
}

// Left/right justify two strings within a fixed width (truncates if too long).
export function twoCol(left: string, right: string, width = LINE_WIDTH): string {
  if (left.length + right.length >= width) {
    const keep = Math.max(0, width - right.length - 1);
    return `${left.slice(0, keep)} ${right}`;
  }
  return left + ' '.repeat(width - left.length - right.length) + right;
}

interface TicketItem { name: string; quantity: number; }

// Kitchen/bar ticket: large, no prices — what cooks need.
export function buildStationTicket(o: {
  restaurantName: string;
  tableName: string;
  orderId: string;
  station: string;
  orderType: string;
  pax: number;
  createdAt: string;
  items: TicketItem[];
}): Buffer {
  const p = new EscPos();
  p.init().align('center').size(2, 2).bold(true).line(o.station.toUpperCase());
  p.size(1, 1).bold(false).line(o.restaurantName).rule();
  p.align('left')
    .line(twoCol(`Order #${o.orderId.slice(-6)}`, o.tableName))
    .line(twoCol(o.orderType, `${o.pax} pax`))
    .line(o.createdAt)
    .rule();
  p.size(1, 2);
  for (const it of o.items) p.line(`${it.quantity} x ${it.name}`);
  p.size(1, 1).rule().feed(2).cut();
  return p.build();
}

interface ReceiptItem { name: string; quantity: number; price: number; }

// Cashier receipt: itemised with prices, tax and total.
export function buildReceipt(o: {
  restaurantName: string;
  tableName: string;
  orderId: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  createdAt: string;
}): Buffer {
  const p = new EscPos();
  p.init().align('center').size(2, 2).bold(true).line(o.restaurantName);
  p.size(1, 1).bold(false).line('RECEIPT').rule();
  p.align('left')
    .line(twoCol(`Order #${o.orderId.slice(-6)}`, o.tableName))
    .line(o.createdAt)
    .rule();
  for (const it of o.items) {
    p.line(twoCol(`${it.quantity} x ${it.name}`, `$${(it.price * it.quantity).toFixed(2)}`));
  }
  p.rule()
    .line(twoCol('Subtotal', `$${o.subtotal.toFixed(2)}`))
    .line(twoCol('Tax', `$${o.tax.toFixed(2)}`));
  p.bold(true).size(1, 2).line(twoCol('TOTAL', `$${o.total.toFixed(2)}`)).size(1, 1).bold(false);
  p.rule()
    .line(twoCol('Paid via', o.paymentMethod))
    .align('center').feed(1).line('Thank you!').feed(3).cut();
  return p.build();
}
