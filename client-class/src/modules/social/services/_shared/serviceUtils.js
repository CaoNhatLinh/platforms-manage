import { logError } from '../../utils/logger';

export const normalizeApiData = (response) => response.data;

export const createServiceErrorHandler = (serviceName) => (error, operation) => {
    logError(`[${serviceName}.${operation}]`, error);
    throw error;
};
