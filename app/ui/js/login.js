import { login, isAuthenticated } from "./auth.js";
import { UI_ROOT } from "./constants.js";

// Don't show login if a token is already present.
if (isAuthenticated()) {
  window.location.replace(UI_ROOT);
}

const form = document.getElementById("loginForm");
const button = document.getElementById("loginButton");
const error = document.getElementById("loginError");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  error.classList.add("d-none");
  button.disabled = true;
  button.textContent = "Signing in...";

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    await login(email, password);
    window.location.replace(UI_ROOT);
  } catch (err) {
    error.textContent = err.message || "Unable to sign in.";
    error.classList.remove("d-none");

    button.disabled = false;
    button.textContent = "Sign in";
  }
});
