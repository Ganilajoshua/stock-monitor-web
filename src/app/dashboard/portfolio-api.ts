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

export type GraphPoint = {
  timestamp: string;
  value: string;
};

export type PortfolioHistory = {
  portfolio_id: number;
  currency: string;
  range: string;
  interval: string;
  data_status: 'sample' | 'live' | 'delayed' | 'stale';
  provider: string;
  latest_observed_at: string;
  change: string;
  points: GraphPoint[];
  data_notice: string;
};

export type AllocationItem = {
  label: string;
  value: string;
  percentage: string;
};

export type InstrumentHistory = {
  instrument_id: number;
  symbol: string;
  name: string;
  sector: string | null;
  currency: string;
  exchange: string;
  range: string;
  interval: string;
  data_status: 'sample' | 'live' | 'delayed' | 'stale';
  provider: string | null;
  latest_observed_at: string | null;
  latest_price: string;
  change: string;
  percent_change: string | null;
  volume: string | null;
  points: GraphPoint[];
  data_notice: string;
};

export type PortfolioAllocation = {
  portfolio_id: number;
  currency: string;
  holdings_value: string;
  items: AllocationItem[];
  data_status: 'sample' | 'live' | 'delayed' | 'stale';
  data_notice: string;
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

  getPortfolioHistory(portfolioId: number): Observable<PortfolioHistory> {
    return this.http.get<PortfolioHistory>(`/api/v1/portfolios/${portfolioId}/history`);
  }

  getInstrumentHistory(symbol: string, range: '1D' | '1W' | '1M' | '1Y' = '1D'): Observable<InstrumentHistory> {
    return this.http.get<InstrumentHistory>(`/api/v1/instruments/${encodeURIComponent(symbol)}/history?range=${range}`);
  }

  getPortfolioAllocation(portfolioId: number): Observable<PortfolioAllocation> {
    return this.http.get<PortfolioAllocation>(`/api/v1/portfolios/${portfolioId}/allocation`);
  }
}