/**
 * Date utility functions for commission and withdrawal tracking
 * Handles weekly periods (Wednesday to Wednesday)
 */

/**
 * Get the Wednesday of the current week (or previous Wednesday)
 * @param date - The date to get the Wednesday for
 * @returns Date object set to the Wednesday of that week at 00:00:00
 */
export function getWeekStartDate(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  
  const day = d.getDay();
  // 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
  
  // Calculate days to subtract to get to Wednesday (3)
  let daysToSubtract = 0;
  if (day === 3) {
    // Already Wednesday
    daysToSubtract = 0;
  } else if (day > 3) {
    // Thursday to Saturday - go back to this week's Wednesday
    daysToSubtract = day - 3;
  } else {
    // Sunday to Tuesday - go back to last week's Wednesday
    daysToSubtract = day + 4; // e.g., Monday(1) + 4 = 5 days back
  }
  
  d.setDate(d.getDate() - daysToSubtract);
  return d;
}

/**
 * Get the next Wednesday after the given date
 * @param date - The date to get the next Wednesday for
 * @returns Date object set to the next Wednesday at 00:00:00
 */
export function getWeekEndDate(date: Date = new Date()): Date {
  const weekStart = getWeekStartDate(date);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  return weekEnd;
}

/**
 * Check if today is Wednesday
 * @returns boolean indicating if today is Wednesday
 */
export function isWednesday(date: Date = new Date()): boolean {
  return date.getDay() === 3;
}

/**
 * Get the start of yesterday
 * @returns Date object for yesterday at 00:00:00
 */
export function getYesterdayStart(): Date {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);
  return yesterday;
}

/**
 * Get the end of yesterday
 * @returns Date object for yesterday at 23:59:59
 */
export function getYesterdayEnd(): Date {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(23, 59, 59, 999);
  return yesterday;
}

/**
 * Get the start of the current month
 * @returns Date object for the first day of current month at 00:00:00
 */
export function getCurrentMonthStart(): Date {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * Get the date 30 days ago
 * @returns Date object for 30 days ago at 00:00:00
 */
export function get30DaysAgoStart(): Date {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * Format date to readable string
 * @param date - Date to format
 * @returns Formatted date string
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

