/**
 * Interview Platform - Central API Service
 * Handles base URL detection, headers, serialization & robust error formatting
 */

// Dynamically determine the backend API base URL:
// - If explicitly configured on window, use that
// - If served directly from port 3003 (backend), use relative path ''
// - Otherwise default to http://localhost:3003
const API_BASE =
  window.APP_API_URL ||
  (window.location.port === '3003' ? '' : 'http://localhost:3003');

/**
 * Universal API Request Wrapper
 * @param {string} endpoint - API path (e.g. '/api/admin/login')
 * @param {object} options - fetch options
 * @returns {Promise<any>}
 */
async function apiRequest(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error(
      `Cannot connect to backend server at ${API_BASE || 'http://localhost:3003'}. Please ensure backend is running.`
    );
  }

  let data = {};
  try {
    data = await res.json();
  } catch (jsonErr) {
    // Handled below if status is not OK
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(data.error || 'Unauthorized: Invalid credentials or session expired.');
    } else if (res.status === 403) {
      throw new Error(data.error || 'Forbidden: Access denied.');
    } else if (res.status === 404) {
      throw new Error(`Endpoint not found (404) at ${url}. Check server route.`);
    } else if (res.status >= 500) {
      throw new Error(data.error || `Server error (${res.status}): Please try again later.`);
    } else {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
  }

  return data;
}

// Expose globally for browser scripts
window.API_BASE = API_BASE;
window.apiRequest = apiRequest;
