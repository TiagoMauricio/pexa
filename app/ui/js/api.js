const BASE_URL = ""; // Same origin as FastAPI. Example: "http://localhost:8000"

async function request(path, options = {}) {
  const token = localStorage.getItem("access_token");

  const headers = {
    "Content-Type": "application/json",
    ...options.headers
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    localStorage.removeItem("access_token");
    throw new Error("Session expired. Please log in again.");
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `API error: ${response.status}`);
  }

  if (response.status === 204) return null;

  return response.json();
}

export const api = {
  get: (path) => request(path),

  post: (path, data) => request(path, {
    method: "POST",
    body: JSON.stringify(data)
  }),

  put: (path, data) => request(path, {
    method: "PUT",
    body: JSON.stringify(data)
  }),

  delete: (path) => request(path, {
    method: "DELETE"
  })
};
