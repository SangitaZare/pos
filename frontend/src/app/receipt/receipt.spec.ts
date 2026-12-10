import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../api.service';
import { Sale } from '../models';
import { Receipt } from './receipt';

const sale: Sale = {
  id: 7, createdAt: '2026-12-10T09:00:00Z', totalAmount: 1597, paymentMethod: 'UPI',
  items: [
    { id: 1, productId: 1, product: { id: 1, name: 'Cotton T-Shirt', sku: 'TS-001', price: 499, stockQuantity: 10, lowStockThreshold: 5 }, quantity: 2, unitPrice: 499 },
    { id: 2, productId: 3, product: { id: 3, name: 'Hoodie', sku: 'HD-001', price: 599, stockQuantity: 10, lowStockThreshold: 5 }, quantity: 1, unitPrice: 599 }
  ]
};

describe('Receipt', () => {
  const api = { getSale: vi.fn(), qrUrl: (id: number) => `/api/sales/${id}/qr` };

  function render() {
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: api },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } } }
      ]
    });
    const fixture = TestBed.createComponent(Receipt);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => api.getSale.mockReset());

  it('loads the sale named in the URL and shows its lines, total and QR code', () => {
    api.getSale.mockReturnValue(of(sale));

    const el = render();

    expect(api.getSale).toHaveBeenCalledWith(7);
    expect(el.textContent).toContain('Receipt #7');
    expect(el.textContent).toContain('Cotton T-Shirt');
    expect(el.textContent).toContain('Hoodie');
    expect(el.querySelector('.total')?.textContent).toContain('1,597.00');
    expect(el.querySelector('img.qr')?.getAttribute('src')).toBe('/api/sales/7/qr');
  });

  it('says so when the receipt does not exist', () => {
    api.getSale.mockReturnValue(throwError(() => ({ status: 404 })));

    expect(render().textContent).toContain('Receipt not found.');
  });
});
