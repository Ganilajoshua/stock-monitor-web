import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type DashboardPosition = {
  instrument_id: number;
  symbol: string;
  name: string;
  exchange: string;
  currency: string;
  sector: string | null;
  quantity: string;
  average_cost: string;
  last_price: string;
  market_value: string;
  unrealized_gain: string;
  price_provider: string | null;
  price_observed_at: string | null;
};

export type DashboardTrade = {
  id: number;
  symbol: string;
  name: string;
  side: 'BUY' | 'SELL';
  quantity: string;
  price: string;
  fees: string;
  traded_at: string;
  source: string;
};

export type DashboardResponse = {
  portfolio: {
    id: number;
    name: string;
    base_currency: string;
    cash_balance: string;
    holdings_value: string;
    total_value: string;
    cost_basis: string;
    unrealized_gain: string;
    realized_gain: string;
    return_percent: string;
  };
  positions: DashboardPosition[];
  recent_trades: DashboardTrade[];
  data_notice: string;
};

export type CreateTrade = {
  portfolio_id: number;
  instrument_id: number;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  fees: number;
  traded_at: string;
};

@Injectable({ providedIn: 'root' })
export class PortfolioApi {
  private readonly http = inject(HttpClient);

  getDashboard(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>('/api/v1/dashboard');
  }

  createTrade(trade: CreateTrade): Observable<{ data: DashboardTrade }> {
    return this.http.post<{ data: DashboardTrade }>('/api/v1/trades', trade);
  }
}