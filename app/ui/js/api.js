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
    throw new Error(await readErrorMessage(response));
  }

  if (response.status === 204) return null;

  return response.json();
}

async function readErrorMessage(response) {
  const text = await response.text();

  try {
    const data = JSON.parse(text);

    if (typeof data?.message === "string") return data.message;

    if (Array.isArray(data?.detail)) {
      const details = data.detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join(" ");

      if (details) return details;
    }

    if (typeof data?.detail === "string") return data.detail;
  } catch {}

  return text || `API error: ${response.status}`;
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
