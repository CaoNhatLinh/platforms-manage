
export type MetricType =
  | 'views'
  | 'interactions'
  | 'engagement'
  | 'threeSecondViews'
  | 'watchTime'
  | 'reach'
  | 'impressions'
  | 'follows'
  | 'followers'
  | 'profileViews';

export type ContentType = 'all' | 'posts' | 'reels' | 'stories' | 'video';
export interface MetricChartRequest {
  readonly accountId: string;
  readonly metric: MetricType;
  readonly since?: number; // Unix timestamp
  readonly until?: number; // Unix timestamp
  readonly contentType?: ContentType;
}
export interface ChartDataPoint {
  readonly date: string; // YYYY-MM-DD
  readonly value: number;
}
export interface MetricChartDTO {
  readonly metric: MetricType;
  readonly total: number;
  readonly trend?: number; // Percentage change
  readonly chartData: ChartDataPoint[];
  readonly breakdowns?: {
    readonly gender?: { label: string; value: number }[];
    readonly age?: { label: string; value: number }[];
    readonly country?: { label: string; value: number }[];
    readonly city?: { label: string; value: number }[];
    readonly fromFollowers?: ChartDataPoint[];
    readonly fromAds?: ChartDataPoint[];
    readonly organic?: ChartDataPoint[];
    readonly likes?: ChartDataPoint[];
    readonly comments?: ChartDataPoint[];
    readonly shares?: ChartDataPoint[];
    readonly saves?: ChartDataPoint[];
    readonly paid?: ChartDataPoint[];
    readonly reels?: ChartDataPoint[];
    readonly posts?: ChartDataPoint[];
    readonly gained?: ChartDataPoint[];
    readonly lost?: ChartDataPoint[];
    readonly generic?: { label: string; value: number }[];
  };
  readonly period?: {
    readonly since: string; // ISO date
    readonly until: string; // ISO date
    readonly days: number;
  };
  readonly _raw?: unknown;
}
