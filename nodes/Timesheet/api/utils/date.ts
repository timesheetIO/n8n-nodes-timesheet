import { formatDateTime } from '../../helpers/dateTimeHelper';

export const DateUtils = {
  /**
   * Formats a timestamp the way the Timesheet API expects (e.g. 2025-05-31T16:45:51+02:00).
   * Defaults to the current time.
   */
  formatTimestamp(input?: Date | string): string {
    return formatDateTime(input || new Date()) as string;
  },
};
