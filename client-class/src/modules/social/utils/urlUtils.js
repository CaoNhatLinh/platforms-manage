const isNil = (value) => value === undefined || value === null;

export const toQueryString = (params = {}) => {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (isNil(value) || value === '') return;

        if (Array.isArray(value)) {
            if (value.length > 0) {
                searchParams.append(key, value.join(','));
            }
            return;
        }

        searchParams.append(key, String(value));
    });

    return searchParams.toString();
};

export const withQuery = (baseUrl, params = {}) => {
    const queryString = typeof params === 'string' ? params : toQueryString(params);
    return queryString ? `${baseUrl}?${queryString}` : baseUrl;
};
