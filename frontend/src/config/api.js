const configuredUrl = (process.env.REACT_APP_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL =
    configuredUrl ||
    (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '');
