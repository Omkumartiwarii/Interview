/**
 * Interview Platform - Central API Service & Cloud Deployment Resolver
 * Supports Localhost, Render Backend, and Vercel Deployment out-of-the-box
 */

// Default Render Backend URL (update this if your Render service has a specific URL)
const DEFAULT_RENDER_API = 'https://interview-assessment-backend.onrender.com';

/**
 * Dynamically resolves API Base URL
 */
function getApiBaseUrl() {
  // 1. Explicit window override
  if (window.APP_API_URL) {
    return window.APP_API_URL.replace(/\/$/, '');
  }

  // 2. Custom URL saved by user in browser
  const savedUrl = localStorage.getItem('INTERVIEW_API_URL');
  if (savedUrl && savedUrl.trim()) {
    return savedUrl.trim().replace(/\/$/, '');
  }

  // 3. Localhost development detection
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  if (isLocal) {
    return window.location.port === '3003' ? '' : 'http://localhost:3003';
  }

  // 4. Production on Vercel or cloud
  return DEFAULT_RENDER_API;
}

const API_BASE = getApiBaseUrl();

/**
 * Universal API Request Wrapper
 * @param {string} endpoint - API path (e.g. '/api/admin/login')
 * @param {object} options - fetch options
 * @returns {Promise<any>}
 */
async function apiRequest(endpoint, options = {}) {
  const currentBase = getApiBaseUrl();
  const url = endpoint.startsWith('http') ? endpoint : `${currentBase}${endpoint}`;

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
      `Cannot connect to backend server at ${currentBase || 'http://localhost:3003'}. ` +
      `If deploying on Render, please note that free instances spin down after inactivity and may take ~50s to wake up.`
    );
  }

  let data = {};
  try {
    data = await res.json();
  } catch (jsonErr) {
    // Non-JSON response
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

/**
 * Helper to allow updating the backend URL directly from the UI
 */
function configureApiUrl() {
  const current = getApiBaseUrl();
  const nextUrl = prompt(
    'Enter Render Backend API URL (e.g. https://your-backend.onrender.com):\nLeave empty to reset to default.',
    current
  );

  if (nextUrl !== null) {
    if (nextUrl.trim()) {
      localStorage.setItem('INTERVIEW_API_URL', nextUrl.trim());
      alert(`Backend API updated to: ${nextUrl.trim()}`);
    } else {
      localStorage.removeItem('INTERVIEW_API_URL');
      alert('Backend API reset to default.');
    }
    window.location.reload();
  }
}

// Expose globally
window.API_BASE = API_BASE;
window.getApiBaseUrl = getApiBaseUrl;
window.apiRequest = apiRequest;
window.configureApiUrl = configureApiUrl;
