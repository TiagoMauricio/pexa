import { api, refreshAccessToken } from "./api.js";
import {
  BASE_URL,
  AUTH_LOGIN_ENDPOINT,
  AUTH_REGISTER_ENDPOINT,
  AUTH_LOGOUT_ENDPOINT,
  USERS_ENDPOINT,
  LOGIN_PAGE
} from "./constants.js";

export function isAuthenticated() {
  const accessToken = localStorage.getItem("access_token");
  return Boolean(accessToken)
}

export async function login(email, password) {
  const body = new URLSearchParams();

  body.set("username", email);
  body.set("password", password);

  const response = await fetch(`${BASE_URL}${AUTH_LOGIN_ENDPOINT}`, {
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
  const response = await fetch(`${BASE_URL}${AUTH_REGISTER_ENDPOINT}`, {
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
  try {
    return await refreshAccessToken();
  } catch {
    logout();
    throw new Error("Session expired");
  }
}

export async function logout() {
  const refreshToken = localStorage.getItem("refresh_token");
  const accessToken = localStorage.getItem("access_token");

  try {
    if (refreshToken && accessToken) {
      await fetch(`${BASE_URL}${AUTH_LOGOUT_ENDPOINT}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          refresh_token: refreshToken
        })
      });
    }
  } finally {
    clearLocalSession();
    window.location.href = LOGIN_PAGE;
  }
}

export function getCurrentUser() {
  return parseJwt(localStorage.getItem("access_token")).sub;}

export async function fetchCurrentUser() {
  return api.get(`${USERS_ENDPOINT}/me`);
}

export async function updateCurrentUser(userData) {
  return api.patch(`${USERS_ENDPOINT}/me`, userData);
}

export async function changeCurrentUserPassword(passwordData) {
  return api.post(`${USERS_ENDPOINT}/me/change-password`, passwordData);
}

export async function deleteCurrentUser() {
  return api.delete(`${USERS_ENDPOINT}/me`);
}

export function clearLocalSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("current_account");
}

function parseJwt (token) {
    var base64Url = token.split('.')[1];
    var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    var jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    return JSON.parse(jsonPayload);
}
