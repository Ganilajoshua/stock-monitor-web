import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  AllocationItem,
  DashboardResponse,
  GraphPoint,
  InstrumentHistory,
  PortfolioApi,
} from './portfolio-api';

type Position = {
  instrumentId: number;
  symbol: string;
  company: string;
  shares: number;
  averageCost: number;
  lastPrice: number;
  change: number;
  sector: string;
};

type Trade = {
  symbol: string;
  company: string;
  side: 'BUY' | 'SELL';
  shares: number;
  price: number;
  time: string;
};

@Component({
  selector: 'stock-dashboard',
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly portfolioApi = inject(PortfolioApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly apiStatus = signal<'loading' | 'connected' | 'offline'>('loading');
  protected readonly portfolioId = signal(1);
  protected readonly searchTerm = signal('');
  protected readonly showTradeForm = signal(false);
  protected readonly formError = signal('');
  protected readonly cashBalance = signal(182400);
  protected readonly positions = signal<Position[]>([
    { instrumentId: 1, symbol: 'BDO', company: 'BDO Unibank, Inc.', shares: 1200, averageCost: 132.4, lastPrice: 151.2, change: 1.42, sector: 'Financials' },
    { instrumentId: 2, symbol: 'SMPH', company: 'SM Prime Holdings, Inc.', shares: 3800, averageCost: 29.8, lastPrice: 31.7, change: 0.63, sector: 'Property' },
    { instrumentId: 3, symbol: 'JFC', company: 'Jollibee Foods Corporation', shares: 600, averageCost: 228.5, lastPrice: 252.4, change: -0.28, sector: 'Consumer' },
    { instrumentId: 4, symbol: 'AC', company: 'Ayala Corporation', shares: 950, averageCost: 548.0, lastPrice: 572.0, change: 0.88, sector: 'Conglomerates' },
  ]);
  protected readonly trades = signal<Trade[]>([
    { symbol: 'BDO', company: 'BDO Unibank', side: 'BUY', shares: 200, price: 149.1, time: 'Dec 12, 10:42 AM' },
    { symbol: 'JFC', company: 'Jollibee Foods', side: 'SELL', shares: 100, price: 254.0, time: 'Dec 11, 2:16 PM' },
    { symbol: 'SMPH', company: 'SM Prime Holdings', side: 'BUY', shares: 500, price: 31.2, time: 'Dec 10, 9:34 AM' },
  ]);
  protected readonly filteredPositions = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();

    if (!query) {
      return this.positions();
    }

    return this.positions().filter((position) =>
      `${position.symbol} ${position.company} ${position.sector}`.toLowerCase().includes(query),
    );
  });
  protected readonly holdingsValue = computed(() =>
    this.positions().reduce((total, position) => total + position.shares * position.lastPrice, 0),
  );
  protected readonly portfolioValue = computed(() => this.holdingsValue() + this.cashBalance());
  protected readonly unrealizedGain = computed(() =>
    this.positions().reduce(
      (total, position) => total + position.shares * (position.lastPrice - position.averageCost),
      0,
    ),
  );
  protected readonly returnPercent = computed(() => {
    const costBasis = this.holdingsValue() - this.unrealizedGain();
    return costBasis ? (this.unrealizedGain() / costBasis) * 100 : 0;
  });
  protected readonly chartPoints = signal<GraphPoint[]>([]);
  protected readonly chartChange = signal(0);
  protected readonly allocationItems = signal<AllocationItem[]>([]);
  protected readonly allocationHoldingsValue = signal(0);
  protected readonly showStockChart = signal(false);
  protected readonly stockRange = signal<'1D' | '1W' | '1M' | '1Y'>('1D');
  protected readonly selectedStock = signal<InstrumentHistory | null>(null);
  protected readonly watchlist = [
    { symbol: 'ALI', name: 'Ayala Land', price: 27.15, change: 0.74 },
    { symbol: 'GLO', name: 'Globe Telecom', price: 2_184, change: -0.36 },
    { symbol: 'URC', name: 'Universal Robina', price: 91.8, change: 1.12 },
  ];
  protected draft = { symbol: 'BDO', side: 'BUY' as 'BUY' | 'SELL', shares: 100, price: 151.2 };

  constructor() {
    this.portfolioApi.getDashboard().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (dashboard) => {
        this.applyDashboard(dashboard);
        this.loadGraphs(dashboard.portfolio.id);
      },
      error: () => this.apiStatus.set('offline'),
    });
  }

  protected formatMoney(value: number | string): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      maximumFractionDigits: 0,
    }).format(Number(value));
  }

  protected openStockChart(symbol: string): void {
    this.selectedStock.set(null);
    this.showStockChart.set(true);

    this.stockRange.set('1D');
    this.loadStockHistory(symbol);
  }

  protected selectStockRange(range: '1D' | '1W' | '1M' | '1Y'): void {
    this.stockRange.set(range);
    const symbol = this.selectedStock()?.symbol;
    if (symbol) this.loadStockHistory(symbol);
  }

  protected loadStockHistory(symbol: string): void {
    this.portfolioApi.getInstrumentHistory(symbol, this.stockRange()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (stock) => this.selectedStock.set(stock),
      error: () => this.showStockChart.set(false),
    });
  }

  protected stockChangeIsPositive(value: number | string): boolean {
    return Number(value) >= 0;
  }

  protected stockChartPolyline(): string {
    const points = this.selectedStock()?.points ?? [];
    if (points.length === 0) return '';

    const values = points.map((item) => Number(item.value));
    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const range = maximum - minimum || 1;

    return points.map((point, index) => {
      const x = 52 + (index / Math.max(points.length - 1, 1)) * 652;
      const y = 190 - ((Number(point.value) - minimum) / range) * 150;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(' ');
  }

  protected stockChartAreaPolyline(): string {
    const line = this.stockChartPolyline();
    if (!line) return '';

    return `52,190 ${line} 704,190`;
  }

  protected stockChartPoint(index: number): { x: number; y: number } {
    const points = this.selectedStock()?.points ?? [];
    if (points.length === 0) return { x: 52, y: 190 };

    const values = points.map((item) => Number(item.value));
    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const range = maximum - minimum || 1;
    const x = 52 + (index / Math.max(points.length - 1, 1)) * 652;
    const y = 190 - ((Number(points[index].value) - minimum) / range) * 150;

    return { x, y };
  }

  protected stockChartYLabels(): number[] {
    const points = this.selectedStock()?.points ?? [];
    if (points.length === 0) return [100, 75, 50, 25];

    const values = points.map((item) => Number(item.value));
    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const padding = (maximum - minimum || maximum * 0.1) * 0.12;
    const upper = maximum + padding;
    const lower = Math.max(0, minimum - padding);

    return [upper, lower + (upper - lower) * 0.75, lower + (upper - lower) * 0.25, lower];
  }

  protected stockChartLabel(index: number): string {
    const points = this.selectedStock()?.points ?? [];
    if (!points[index]) return '';

    return new Date(points[index].timestamp).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
    });
  }

  protected formatPrice(value: number | string): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value));
  }

  protected recordTrade(): void {
    const current = this.positions().find((position) => position.symbol === this.draft.symbol);

    if (!current || this.draft.shares <= 0 || this.draft.price <= 0) {
      this.formError.set('Enter a valid quantity and execution price.');
      return;
    }

    if (this.draft.side === 'SELL' && this.draft.shares > current.shares) {
      this.formError.set('The sell quantity is greater than the shares held.');
      return;
    }

    if (this.apiStatus() === 'connected') {
      this.portfolioApi.createTrade({
        portfolio_id: this.portfolioId(),
        instrument_id: current.instrumentId,
        side: this.draft.side,
        quantity: this.draft.shares,
        price: this.draft.price,
        fees: 0,
        traded_at: new Date().toISOString(),
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.commitTrade(current),
        error: () => this.formError.set('The API could not record this trade. Please check the server and try again.'),
      });
      return;
    }

    this.commitTrade(current);
  }

  protected chartHeight(point: GraphPoint): number {
    const points = this.chartPoints();
    if (points.length === 0) return 0;

    const values = points.map((item) => Number(item.value));
    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const range = maximum - minimum;

    return range === 0 ? 50 : 18 + ((Number(point.value) - minimum) / range) * 82;
  }

  protected chartLabel(index: number): string {
    const points = this.chartPoints();
    if (!points[index]) return '';

    return new Date(points[index].timestamp).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
    });
  }

  protected allocationConicGradient(): string {
    const items = this.allocationItems();
    if (items.length === 0) return 'conic-gradient(#dfe6df 0 100%)';

    const colors = ['#4c8765', '#b4c97a', '#df9b63', '#b8c5bd', '#7a9ca8', '#9b82a8'];
    let start = 0;
    const segments = items.map((item, index) => {
      const end = start + Number(item.percentage);
      const segment = `${colors[index % colors.length]} ${start}% ${end}%`;
      start = end;
      return segment;
    });

    return `conic-gradient(${segments.join(', ')})`;
  }

  private loadGraphs(portfolioId: number): void {
    this.portfolioApi.getPortfolioHistory(portfolioId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (history) => {
        this.chartPoints.set(history.points);
        this.chartChange.set(Number(history.change));
      },
    });

    this.portfolioApi.getPortfolioAllocation(portfolioId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (allocation) => {
        this.allocationItems.set(allocation.items);
        this.allocationHoldingsValue.set(Number(allocation.holdings_value));
      },
    });
  }

  private applyDashboard(dashboard: DashboardResponse): void {
    this.portfolioId.set(dashboard.portfolio.id);
    this.cashBalance.set(Number(dashboard.portfolio.cash_balance));
    this.positions.set(dashboard.positions.map((position) => ({
      instrumentId: position.instrument_id,
      symbol: position.symbol,
      company: position.name,
      shares: Number(position.quantity),
      averageCost: Number(position.average_cost),
      lastPrice: Number(position.last_price),
      change: 0,
      sector: position.sector ?? 'Other',
    })));
    this.trades.set(dashboard.recent_trades.map((trade) => ({
      symbol: trade.symbol,
      company: trade.name,
      side: trade.side,
      shares: Number(trade.quantity),
      price: Number(trade.price),
      time: new Date(trade.traded_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }),
    })));
    this.apiStatus.set('connected');
  }

  private commitTrade(current: Position): void {
    this.positions.update((positions) =>
      positions.map((position) => {
        if (position.symbol !== this.draft.symbol) {
          return position;
        }

        if (this.draft.side === 'SELL') {
          return { ...position, shares: position.shares - this.draft.shares };
        }

        const newShares = position.shares + this.draft.shares;
        const newAverageCost =
          (position.shares * position.averageCost + this.draft.shares * this.draft.price) / newShares;

        return { ...position, shares: newShares, averageCost: newAverageCost };
      }),
    );
    this.trades.update((trades) => [
      {
        symbol: this.draft.symbol,
        company: current.company,
        side: this.draft.side,
        shares: this.draft.shares,
        price: this.draft.price,
        time: new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }),
      },
      ...trades,
    ]);
    const gross = this.draft.shares * this.draft.price;
    this.cashBalance.update((balance) => balance + (this.draft.side === 'SELL' ? gross : -gross));
    this.formError.set('');
    this.showTradeForm.set(false);
  }
}