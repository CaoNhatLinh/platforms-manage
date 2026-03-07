import React, { Component } from 'react';

import ContentFormatsChart from '../charts/ContentFormatsChart';
import ContentTabs from './ContentTabs';
import EngagementBreakdownChart from '../charts/EngagementBreakdownChart';
import InstagramBreakdownChart from '../charts/InstagramBreakdownChart';
import MetricsRow from '../cards/MetricsRow';
import TopContentGrid from '../cards/TopContentGrid';
import TrendChart from '../charts/TrendChart';
import { Card } from '../../shared/ui';
import {
  getMetricLabel,
  getPeriod,
  getTopContentTitle,
  buildInteractionsChartData,
} from '../utils/insightsUtils';

/**
 * InsightsContentTab — renders the "content" main-tab section of the Insights page.
 *
 * Props:
 *   platform               — 'facebook' | 'instagram' | 'tiktok'
 *   activeContentTab       — 'all' | 'posts' | 'stories' | 'reels'
 *   metrics                — metrics data object
 *   chartData              — array of chart points
 *   topContent             — array of top content items
 *   contentStats           — content stats object
 *   selectedMetric         — currently selected metric key
 *   startDate              — Date
 *   endDate                — Date
 *   isLoadingMetrics       — bool
 *   isLoadingContent       — bool
 *   isLoadingStats         — bool
 *   isLoadingChart         — bool
 *   metricBreakdowns       — breakdowns object
 *   metricTrend            — trend number
 *   engagementBreakdown    — engagement breakdown object
 *   viewsBreakdown         — views breakdown object
 *   onContentTabChange     — (tab) => void
 *   onMetricSelect         — (key) => void
 *   onItemClick            — (post) => void
 */
class InsightsContentTab extends Component {
  render() {
    var props = this.props;
    var platform = props.platform;
    var activeContentTab = props.activeContentTab;
    var metrics = props.metrics;
    var chartData = props.chartData;
    var topContent = props.topContent;
    var contentStats = props.contentStats;
    var selectedMetric = props.selectedMetric;
    var startDate = props.startDate;
    var endDate = props.endDate;
    var isLoadingMetrics = props.isLoadingMetrics;
    var isLoadingContent = props.isLoadingContent;
    var isLoadingStats = props.isLoadingStats;
    var isLoadingChart = props.isLoadingChart;
    var metricBreakdowns = props.metricBreakdowns;
    var metricTrend = props.metricTrend;
    var engagementBreakdown = props.engagementBreakdown;
    var viewsBreakdown = props.viewsBreakdown;

    var period = getPeriod(startDate, endDate);

    return (
      <>
        <ContentTabs
          activeTab={activeContentTab}
          onTabChange={props.onContentTabChange}
          platform={platform}
        />

        <MetricsRow
          platform={platform}
          period={period}
          activeTab={activeContentTab}
          data={metrics}
          loading={isLoadingMetrics}
          selectedMetric={selectedMetric}
          onMetricSelect={props.onMetricSelect}
        />

        {selectedMetric === 'interactions' &&
        platform === 'instagram' &&
        metrics && metrics.dailyInteractions ? (
          <TrendChart
            platform={platform}
            data={buildInteractionsChartData(metrics)}
            loading={isLoadingMetrics}
            title="Interactions Breakdown"
            selectedMetric={selectedMetric}
          />
        ) : (
          <TrendChart
            platform={platform}
            data={chartData}
            loading={isLoadingChart}
            title={'Change in ' + getMetricLabel(selectedMetric)}
            selectedMetric={selectedMetric}
            breakdowns={metricBreakdowns}
            trend={metricTrend}
          />
        )}

        {metricBreakdowns && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            {metricBreakdowns.gender && (
              <Card>
                <InstagramBreakdownChart
                  title="Gender"
                  data={metricBreakdowns.gender.map(function (item) {
                    return {
                      dimension: item.label === 'Male' ? 'POST' : 'STORY',
                      name: item.label === 'Male' ? 'Male' : 'Female',
                      value: item.value || 0,
                    };
                  })}
                  loading={isLoadingMetrics || isLoadingChart}
                />
              </Card>
            )}
            {metricBreakdowns.age && (
              <Card>
                <InstagramBreakdownChart
                  title="Age"
                  data={metricBreakdowns.age.map(function (item) {
                    return {
                      dimension: 'other',
                      name: item.label,
                      value: item.value || 0,
                    };
                  })}
                  loading={isLoadingMetrics || isLoadingChart}
                />
              </Card>
            )}
          </div>
        )}

        <div className="mb-6">
          <TopContentGrid
            platform={platform}
            items={topContent}
            loading={isLoadingContent}
            title={getTopContentTitle(activeContentTab)}
            onItemClick={props.onItemClick}
          />
        </div>

        {platform === 'instagram' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <Card>
                <ContentFormatsChart
                  platform={platform}
                  data={contentStats}
                  loading={isLoadingStats}
                  title="Top content formats"
                />
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <EngagementBreakdownChart
                  data={engagementBreakdown || {}}
                  title="Engagement Breakdown"
                  loading={isLoadingMetrics}
                />
              </Card>

              <Card>
                <InstagramBreakdownChart
                  title="Views by Content Type"
                  data={
                    viewsBreakdown && viewsBreakdown.byContentType
                      ? viewsBreakdown.byContentType.map(function (item) {
                          var dimension = item.type.toUpperCase();
                          if (
                            dimension === 'POST' ||
                            dimension === 'IM%SAME%' ||
                            dimension === 'VIDEO'
                          )
                            dimension = 'POST';
                          if (dimension === 'REEL') dimension = 'REELS';
                          if (dimension === 'STORY') dimension = 'STORY';

                          return {
                            dimension: dimension,
                            name: dimension,
                            value: item.value,
                          };
                        })
                      : []
                  }
                  type="views_by_type"
                  loading={isLoadingMetrics}
                />
              </Card>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            <Card>
              <ContentFormatsChart
                platform={platform}
                data={contentStats}
                loading={isLoadingStats}
                title="Top content formats"
              />
            </Card>
          </div>
        )}
      </>
    );
  }
}

export default InsightsContentTab;
