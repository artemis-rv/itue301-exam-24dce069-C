const API_URL = import.meta.env.VITE_API_URL;

// One helper for every API call.
// Returns the parsed JSON on success. On failure it throws an Error that
// carries the HTTP status (err.status) and any validation messages (err.errors).
export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    error.errors = data.errors || [];
    throw error;
  }

  return data;
}
