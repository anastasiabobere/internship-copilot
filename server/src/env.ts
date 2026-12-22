import 'dotenv/config';

export const isProduction = process.env['NODE_ENV'] === 'production';

/** Where the app is opened in the browser. Links in emails start with this. */
export const APP_URL = (process.env['APP_URL']?.trim() || 'http://localhost:5173').replace(/\/$/, '');
