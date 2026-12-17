import { api } from "./api.js";

const BASE_URL = "";

export function isAuthenticated() {
  const accessToken = localStorage.getItem("access_token");
  return Boolean(accessToken)
}

export async function login(email, password) {
  const body = new URLSearchParams();

  body.set("username", email);
  body.set("password", password);

  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    body
  });

  if (!response.ok) {
    console.log(response)
    throw new Error("Invalid email or password");
  }

  const tokens = await response.json();

  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);

  return tokens;
}

export async function signup(email, password) {
  const response = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Unable to create account."));
  }

  return response.json();
}

async function readErrorMessage(response, fallback) {
  try {
    const data = await response.json();

    if (typeof data?.message === "string") return data.message;

    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join(" ") || fallback;
    }

    if (typeof data?.detail === "string") return data.detail;
  } catch {}

  return fallback;
}

export async function refreshSession() {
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
    logout();
    throw new Error("Session expired");
  }

  const tokens = await response.json();

  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);

  return tokens;
}

export async function logout() {
  const refreshToken = localStorage.getItem("refresh_token");
  const accessToken = localStorage.getItem("access_token");

  try {
    if (refreshToken && accessToken) {
      const params = new URLSearchParams({
        refresh_token: refreshToken
      });

      await fetch(`${BASE_URL}/api/auth/logout?${params}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
    }
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/ui/login.html";
  }
}

export function getCurrentUser() {
  return parseJwt(localStorage.getItem("access_token")).sub;}

export async function fetchCurrentUser() {
  return api.get("/api/users/me");
}

function parseJwt (token) {
    var base64Url = token.split('.')[1];
    var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    var jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    return JSON.parse(jsonPayload);
}
