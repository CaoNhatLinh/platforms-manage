import { Request, Response } from 'express';
import { soundsService } from '../../../services/music/search.service';

export const soundsController = {
    search: async (req: Request, res: Response) => {
        try {
            const query = req.query.q as string || 'pop';
            const tracks = await soundsService.searchTracks(query);
            res.json({ success: true, data: tracks });
        } catch (error: any) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};
