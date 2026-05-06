// API URL configuration for production
// Uses environment variable VITE_API_URL or defaults to relative path for local development
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export default API_BASE_URL;
