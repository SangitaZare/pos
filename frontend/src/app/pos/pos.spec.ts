import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../api.service';
import { Product, Sale } from '../models';
import { RealtimeService } from '../realtime.service';
import { Pos } from './pos';

const shirt: Product = { id: 1, name: 'Cotton T-Shirt', sku: 'TS-001', price: 499, stockQuantity: 3, lowStockThreshold: 5 };
const jeans: Product = { id: 2, name: 'Denim Jeans', sku: 'JN-001', price: 1299, stockQuantity: 30, lowStockThreshold: 5 };
const sale: Sale = { id: 41, createdAt: '2026-12-10T09:00:00Z', totalAmount: 998, paymentMethod: 'Cash', items: [] };

describe('Pos (cashier)', () => {
  const api = { getProducts: vi.fn(), createSale: vi.fn(), qrUrl: (id: number) => `/qr/${id}` };
  const realtime = {
    start: vi.fn(),
    stockUpdated$: new Subject<{ productId: number; quantity: number }>(),
    productChanged$: new Subject<Product>(),
    productDeleted$: new Subject<number>()
  };

  function open() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ApiService, useValue: api }, { provide: RealtimeService, useValue: realtime }]
    });
    const fixture = TestBed.createComponent(Pos);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  beforeEach(() => {
    api.getProducts.mockReset().mockReturnValue(of([shirt, jeans]));
    api.createSale.mockReset().mockReturnValue(of(sale));
    realtime.start.mockReset();
  });

  it('loads the products and starts the live connection', () => {
    const pos = open();

    expect(pos.products().map(p => p.name)).toEqual(['Cotton T-Shirt', 'Denim Jeans']);
    expect(realtime.start).toHaveBeenCalled();
  });

  it('adds products to the cart and totals them', () => {
    const pos = open();

    pos.add(shirt);
    pos.add(shirt);
    pos.add(jeans);

    expect(pos.cart().map(l => [l.product.id, l.quantity])).toEqual([[1, 2], [2, 1]]);
    expect(pos.total()).toBe(2 * 499 + 1299);
  });

  it('will not put more in the cart than there is in stock', () => {
    const pos = open();

    for (let i = 0; i < 4; i++) pos.add(shirt);   // only 3 in stock

    expect(pos.cart()[0].quantity).toBe(3);
    expect(pos.error()).toBe('Only 3 of Cotton T-Shirt in stock.');
  });

  it('decreases a line and drops it at zero', () => {
    const pos = open();
    pos.add(shirt);
    pos.add(shirt);

    pos.decrease(pos.cart()[0]);
    expect(pos.cart()[0].quantity).toBe(1);

    pos.decrease(pos.cart()[0]);
    expect(pos.cart()).toEqual([]);
  });

  it('checks out with only product ids and quantities (the server sets the prices), then clears the cart', () => {
    const pos = open();
    pos.add(shirt);
    pos.add(shirt);
    pos.paymentMethod.set('UPI');

    pos.checkout();

    expect(api.createSale).toHaveBeenCalledWith({ paymentMethod: 'UPI', items: [{ productId: 1, quantity: 2 }] });
    expect(pos.lastSale()).toEqual(sale);
    expect(pos.cart()).toEqual([]);
    expect(pos.busy()).toBe(false);
  });

  it('shows the server message when checkout is refused', () => {
    api.createSale.mockReturnValue(throwError(() => ({ error: 'Not enough stock for Cotton T-Shirt. Available: 1.' })));
    const pos = open();
    pos.add(shirt);

    pos.checkout();

    expect(pos.error()).toBe('Not enough stock for Cotton T-Shirt. Available: 1.');
    expect(pos.cart().length).toBe(1);
    expect(pos.busy()).toBe(false);
  });

  it('does nothing when the cart is empty', () => {
    const pos = open();

    pos.checkout();

    expect(api.createSale).not.toHaveBeenCalled();
  });

  it('updates stock and removes deleted products as live events arrive', () => {
    const pos = open();
    pos.add(jeans);

    realtime.stockUpdated$.next({ productId: 1, quantity: 0 });
    realtime.productDeleted$.next(2);

    expect(pos.products().find(p => p.id === 1)?.stockQuantity).toBe(0);
    expect(pos.products().some(p => p.id === 2)).toBe(false);
    expect(pos.cart()).toEqual([]);
  });
});
