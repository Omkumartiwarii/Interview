/**
 * API Configuration & Centralized URL resolution
 */
const API_BASE =
  window.APP_API_URL ||
  (window.location.port === '3003' ? '' : 'http://localhost:3003');

window.API_BASE = API_BASE;
