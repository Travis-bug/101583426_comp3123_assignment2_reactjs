import { apiClient } from './client';

export async function loginUser(credentials) {
  const { data } = await apiClient.post('/api/v1/user/login', credentials);
  return data;
}

export async function signupUser(payload) {
  const { data } = await apiClient.post('/api/v1/user/signup', payload);
  return data;
}

export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}
