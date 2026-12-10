import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows navigation to the cashier and the dashboard', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('nav a'))
      .map(a => ({ text: a.textContent?.trim(), href: a.getAttribute('href') }));

    expect(links).toEqual([
      { text: 'Cashier', href: '/' },
      { text: 'Dashboard', href: '/dashboard' }
    ]);
  });
});
