import { InsightType, GetInsightsOptions, InsightData } from '../../types/dtos/insights.dto';

interface IInsightProviderPort {
  getInsights(type: InsightType, options: GetInsightsOptions): Promise<InsightData | null>;
  getSupportedInsightTypes(): InsightType[];
}

export * from '../../types/dtos/insights.dto';
export { IInsightProviderPort };
