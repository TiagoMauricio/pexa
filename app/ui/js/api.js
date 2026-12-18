const BASE_URL = ""; // Same origin as FastAPI. Example: "http://localhost:8000"

const AUTH_PATHS = ["/api/auth/login", "/api/auth/register", "/api/auth/refresh"];

let refreshPromise = null;
let redirecting = false;

function isAuthPath(path) {
  const pathname = path.split("?")[0];
  return AUTH_PATHS.some(
    (authPath) => pathname === authPath || pathname.startsWith(`${authPath}/`)
  );
}

function isAuthPage() {
  const pathname = window.location.pathname;
  return pathname.endsWith("/login.html") || pathname.endsWith("/signup.html");
}

async function performRefresh() {
  const refreshToken = localStorage.getItem("refresh_token");

  if (!refreshToken) {
    throw new Error("No refresh token available");
  }

  const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      refresh_token: refreshToken
    })
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const tokens = await response.json();

  if (!tokens?.access_token || !tokens?.refresh_token) {
    throw new Error("Invalid refresh response");
  }

  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);

  return tokens;
}

export function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

function expireSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");

  if (!redirecting && !isAuthPage()) {
    redirecting = true;
    window.location.replace("/ui/login.html");
  }

  // Callers stop here so the redirect does not surface as an uncaught rejection.
  return new Promise(() => {});
}

async function request(path, options = {}, retried = false) {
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
    if (isAuthPath(path) || isAuthPage()) {
      throw new Error(await readErrorMessage(response));
    }

    if (retried) {
      return expireSession();
    }

    try {
      await refreshAccessToken();
    } catch {
      return expireSession();
    }

    return request(path, options, true);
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
