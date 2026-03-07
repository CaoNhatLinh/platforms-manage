/**
 * Shared color palette constants.
 * Import from '@/modules/social/constants/colors' instead of defining locally.
 */

/** Default 10-color palette used by tag pickers, color pickers, etc. */
export const TAG_COLORS = [
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#64748B',
];

export const DEFAULT_TAG_COLOR = '#94a3b8';

/** Insight chart colors */
export const CHART_METRIC_COLORS = {
  primary: '#0ea5e9',
  secondary: '#6366f1',
  tertiary: '#22c55e',
  quaternary: '#f59e0b',
  quinary: '#ec4899',
  senary: '#06b6d4',
};

/** Content format → color mapping for charts */
export const CONTENT_FORMAT_COLORS = {
  photo: '#3b82f6',
  video: '#8b5cf6',
  reel: '#ec4899',
  carousel: '#f59e0b',
  story: '#06b6d4',
  link: '#10b981',
  text: '#64748b',
};

/** Instagram radial gradient stops for SVG */
export const INSTAGRAM_GRADIENT_STOPS = [
  { offset: '0', color: '#fdf497' },
  { offset: '0.05', color: '#fdf497' },
  { offset: '0.45', color: '#fd5949' },
  { offset: '0.6', color: '#d6249f' },
  { offset: '0.9', color: '#285AEB' },
];
