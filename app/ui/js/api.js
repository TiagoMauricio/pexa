import { apiRequest } from "./api.js";

export async function login(email, password) {
  const body = new URLSearchParams();

  body.set("username", email);
  body.set("password", password);

  const tokens = await apiRequest("/auth/login", {
    method: "POST",
    body
  });

  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);

  return tokens;
}

export async function logout() {
  const refreshToken = localStorage.getItem("refresh_token");

  try {
    if (refreshToken) {
      await apiRequest(
        `/auth/logout?${new URLSearchParams({
          refresh_token: refreshToken
        })}`,
        { method: "POST" }
      );
    }
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/ui/login.html";
  }
}
