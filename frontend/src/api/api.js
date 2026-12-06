const API_BASE_URL = 'http://localhost:5001/api';
const MEMBER_API_URL = 'http://localhost:5002/api';

function getToken() {
  return localStorage.getItem('token');
}

async function makeRequest(baseUrl, endpoint, options = {}) {
  const token = getToken();

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid server response: ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`);
  }

  return data;
}

export function apiRequest(endpoint, options = {}) {
  return makeRequest(API_BASE_URL, endpoint, options);
}

export function memberApiRequest(endpoint, options = {}) {
  return makeRequest(MEMBER_API_URL, endpoint, options);
}

export async function loginUser(email, password) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));

  return data;
}

export function logoutUser() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}
