import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 35000,
});

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The request timed out. Please check your connection and try again.';
  }
  if (error?.message === 'Network Error') {
    return 'Unable to connect to the backend server. Make sure the server is running.';
  }
  return fallback;
}

export async function fetchApplications(params = {}) {
  const response = await api.get('/applications', { params });
  return response.data;
}

export async function fetchApplicationById(id) {
  const response = await api.get(`/applications/${encodeURIComponent(id)}`);
  return response.data;
}

export async function createApplication(originalText) {
  const response = await api.post('/applications', { originalText });
  return response.data;
}

export async function updateApplicationDecision(id, decision) {
  const response = await api.patch(`/applications/${encodeURIComponent(id)}/decision`, {
    decision,
  });
  return response.data;
}

export async function retryApplicationAnalysis(id) {
  const response = await api.post(`/applications/${encodeURIComponent(id)}/analyze`);
  return response.data;
}

export async function matchJobRequirements(id, requirements) {
  const response = await api.post(`/applications/${encodeURIComponent(id)}/match`, {
    requirements,
  });
  return response.data;
}

export async function deleteApplication(id) {
  const response = await api.delete(`/applications/${encodeURIComponent(id)}`);
  return response.data;
}

export async function fetchHealth() {
  const response = await api.get('/health');
  return response.data;
}

export default api;
