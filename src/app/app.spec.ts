import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    http.expectOne('/api/v1/dashboard').flush({
      portfolio: {
        id: 1,
        name: 'PSE Sample Portfolio',
        base_currency: 'PHP',
        cash_balance: '1000.00000000',
        holdings_value: '0.00',
        total_value: '1000.00',
        cost_basis: '0.00',
        unrealized_gain: '0.00',
        realized_gain: '0.00',
        return_percent: '0.00',
      },
      positions: [],
      recent_trades: [],
      data_notice: 'Sample data',
    });
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the portfolio dashboard', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    http.expectOne('/api/v1/dashboard').flush({
      portfolio: {
        id: 1,
        name: 'PSE Sample Portfolio',
        base_currency: 'PHP',
        cash_balance: '1000.00000000',
        holdings_value: '0.00',
        total_value: '1000.00',
        cost_basis: '0.00',
        unrealized_gain: '0.00',
        realized_gain: '0.00',
        return_percent: '0.00',
      },
      positions: [],
      recent_trades: [],
      data_notice: 'Sample data',
    });
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Your portfolio');
  });
});
