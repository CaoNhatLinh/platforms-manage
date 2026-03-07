const API_ROOT = 'api';

const normalizeSegment = (segment) => String(segment).replace(/^\/+|\/+$/g, '');

export const apiPath = (...segments) => {
    const cleaned = [API_ROOT, ...segments]
        .filter((segment) => segment !== undefined && segment !== null && segment !== '')
        .map(normalizeSegment);

    return `/${cleaned.join('/')}`;
};

export const appendPath = (basePath, ...segments) => {
    const base = String(basePath).replace(/\/+$/g, '');
    const suffix = segments
        .filter((segment) => segment !== undefined && segment !== null && segment !== '')
        .map(normalizeSegment)
        .join('/');

    return suffix ? `${base}/${suffix}` : base;
};

export const withQuery = (path, query) => {
    if (!query) return path;

    const queryString = typeof query === 'string'
        ? query.replace(/^\?/, '')
        : new URLSearchParams(query).toString();

    return queryString ? `${path}?${queryString}` : path;
};
