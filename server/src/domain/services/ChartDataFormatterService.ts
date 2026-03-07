interface DailyValue {
  date: string;
  value: number;
}

interface DailyValues {
  [metricName: string]: DailyValue[];
}

interface ChartDataPoint {
  date: string;
  [metricName: string]: string | number;
}

class ChartDataFormatterService {
  public formatPageOverviewChart = (
    dailyValues: DailyValues,
    metricMapping?: Record<string, string>
  ): ChartDataPoint[] => {
    const datesSet = new Set<string>();
    Object.values(dailyValues).forEach((arr) => {
      arr.forEach((item) => datesSet.add(item.date));
    });

    const dates = Array.from(datesSet).sort();
    return dates.map((date) => {
      const entry: ChartDataPoint = {
        date: this.formatDate(date),
      };

      Object.entries(dailyValues).forEach(([metricName, values]) => {
        const item = values.find((v) => v.date === date);
        const displayName = metricMapping?.[metricName] || metricName;
        entry[displayName] = item?.value ?? 0;
      });

      return entry;
    });
  };

  public mergeDailyValues = (...arrays: DailyValues[]): DailyValues => {
    const merged: DailyValues = {};

    arrays.forEach((arr) => {
      Object.entries(arr).forEach(([key, values]) => {
        merged[key] = values;
      });
    });

    return merged;
  };

  public getMetricValues = (dailyValues: DailyValues, metricName: string): DailyValue[] => {
    return dailyValues[metricName] || [];
  };

  public sumValues = (values: DailyValue[]): number => {
    return values.reduce((sum, item) => sum + (item.value || 0), 0);
  };

  public maxValue = (values: DailyValue[]): number => {
    if (values.length === 0) return 0;
    return Math.max(...values.map((v) => v.value || 0));
  };

  public latestValue = (values: DailyValue[]): number => {
    if (values.length === 0) return 0;
    return values[values.length - 1]?.value || 0;
  };

  private formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}-${month}`;
  };
}

export { ChartDataFormatterService, ChartDataPoint, DailyValues, DailyValue };
