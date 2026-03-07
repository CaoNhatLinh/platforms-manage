import { Response } from 'express';

import {
  IGetCalendarEventsUseCase,
  CalendarOptions,
  CalendarResponse,
} from '../../../application/use-cases/calendar/GetCalendarEventsUseCase';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class CalendarController extends BaseController {
  private getCalendarEventsUseCase?: IGetCalendarEventsUseCase;

  setUseCases(useCases: { getCalendarEvents?: IGetCalendarEventsUseCase }): void {
    this.getCalendarEventsUseCase = useCases.getCalendarEvents;
  }
  public getCalendarEvents = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      let startDate: Date | undefined = req.query.startDate
        ? new Date(req.query.startDate as string)
        : undefined;
      let endDate: Date | undefined = req.query.endDate
        ? new Date(req.query.endDate as string)
        : undefined;
      if (!startDate && req.query.month && req.query.year) {
        const month = parseInt(req.query.month as string); // 1-12
        const year = parseInt(req.query.year as string);

        if (!isNaN(month) && !isNaN(year)) {
          startDate = new Date(year, month - 1, 1);
          endDate = new Date(year, month, 0, 23, 59, 59);
        }
      }

      const options: CalendarOptions = {
        startDate,
        endDate,
        accountIds: req.query.accountIds ? (req.query.accountIds as string).split(',') : undefined,
        platform: req.query.platform as string | undefined,
        search: req.query.search as string | undefined,
        includePublished: req.query.includePublished !== 'false',
        includeScheduled: req.query.includeScheduled !== 'false',
      };

      if (!this.getCalendarEventsUseCase) {
        res.json({ success: true, data: { events: [], meta: { total: 0 } } });
        return;
      }

      const result = await this.getCalendarEventsUseCase.execute(userId, options);
      res.json({ success: true, data: result });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getEventsByRange = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { start, end } = req.query;
      if (!start || !end) {
        this.sendBadRequest(res, 'Start and end dates are required');
        return;
      }

      const options: CalendarOptions = {
        startDate: new Date(start as string),
        endDate: new Date(end as string),
        includePublished: req.query.includePublished !== 'false',
        includeScheduled: req.query.includeScheduled !== 'false',
      };

      if (!this.getCalendarEventsUseCase) {
        res.json({ success: true, data: { events: [], meta: { total: 0 } } });
        return;
      }

      const result = await this.getCalendarEventsUseCase.execute(userId, options);
      res.json({ success: true, data: result });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const calendarController = new CalendarController();
