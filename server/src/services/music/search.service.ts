import axios from 'axios';
import { EXTERNAL_API } from '../../constants/api.constants';

export const soundsService = {
    
    searchTracks: async (query: string = 'pop') => {
        try {
            const response = await axios.get(EXTERNAL_API.ITUNES_SEARCH, {
                params: {
                    term: query,
                    entity: 'song',
                    limit: 20
                }
            });

            return response.data.results.map((track: any) => ({
                id: track.trackId,
                title: track.trackName,
                artist: track.artistName,
                duration: formatDuration(track.trackTimeMillis),
                cover: track.artworkUrl100,
                previewUrl: track.previewUrl
            }));
        } catch (error) {
            console.error('Error fetching sounds:', error);
            return [];
        }
    }
};


const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(0);
    return minutes + ":" + (Number(seconds) < 10 ? '0' : '') + seconds;
};