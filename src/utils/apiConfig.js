/**
 * apiConfig.js - Centralized API Endpoint Configuration
 *
 * Automatically detects environment:
 * - When running in production (deployed on Render, Vercel, Railway, etc.), uses relative '/api' routes.
 * - When running locally on Vite dev server (port 5173), targets 'http://localhost:5000' or Vite proxy.
 */

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

export const API_BASE_URL = isLocalhost && window.location.port === '5173'
  ? 'http://localhost:5000'
  : '';

export default API_BASE_URL;
