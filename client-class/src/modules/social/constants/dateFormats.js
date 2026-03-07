/**
 * Centralized date format strings.
 * Import from '@/modules/social/constants/dateFormats' instead of inline strings.
 */

export const DATE_FORMATS = {
  /** "Jan 5, 2026" */
  SHORT_DATE: 'MMM d, yyyy',
  /** "Jan 5" */
  SHORT_DATE_NO_YEAR: 'MMM d',
  /** "January 5, 2026" */
  LONG_DATE: 'MMMM d, yyyy',
  /** "Jan 5, 2:30 PM" */
  SHORT_DATETIME: 'MMM d, h:mm a',
  /** "Jan 5, 14:30" */
  SHORT_DATETIME_24H: 'MMM d, HH:mm',
  /** "2026-01-05" */
  ISO_DATE: 'yyyy-MM-dd',
  /** "2026-01-05T14:30" */
  ISO_DATETIME_LOCAL: "yyyy-MM-dd'T'HH:mm",
  /** "14:30" */
  TIME_24H: 'HH:mm',
  /** "2:30 PM" */
  TIME_12H: 'h:mm a',
  /** "Monday, January 5, 2026" */
  FULL_WEEKDAY_DATE: 'EEEE, MMMM d, yyyy',
  /** "Mon Jan 05, 2026 02:30 PM" */
  FULL_DATETIME_12H: 'EEE MMM dd, yyyy hh:mm a',
  /** "Wednesday, Jan 5th • 14:30" */
  WEEKDAY_DATETIME: "EEEE, MMM do • HH:mm",
  /** "January 5, 2026 at 2:30 PM" */
  NARRATIVE_DATETIME: "MMMM d, yyyy 'at' h:mm a",

  // Calendar-specific
  /** "2026-01" */
  YEAR_MONTH: 'yyyy-MM',
  /** "January 2026" */
  MONTH_YEAR: 'MMMM yyyy',
  /** "5" */
  DAY_OF_MONTH: 'd',

  // Composite formats with separators
  /** "Wed, Jan 5, 2:30 PM" */
  WEEKDAY_SHORT_DATETIME: 'EEE, MMM d, h:mm a',
  /** "Jan 5, 2026 · 2:30 PM" */
  SHORT_DATE_TIME_DOT: "MMM d, yyyy · h:mm a",
  /** "Jan 5, 2026 • 2:30 PM" */
  SHORT_DATE_TIME_BULLET: "MMM d, yyyy • h:mm a",
  /** "Jan 5, 2026 14:30" */
  SHORT_DATE_TIME_24H_YEAR: 'MMM d, yyyy HH:mm',
  /** "Jan 5, 2026 • 14:30" */
  SHORT_DATE_24H_BULLET: "MMM d, yyyy • HH:mm",
};
