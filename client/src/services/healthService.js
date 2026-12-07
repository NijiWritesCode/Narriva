import { apiRequest } from './apiClient.js';

export async function fetchBackendHealth(signal) {
  const response = await apiRequest('/health', { signal });
  return response.data;
}
