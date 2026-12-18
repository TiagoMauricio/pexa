import { isAuthenticated, signup } from "./auth.js";
import { LOGIN_PAGE, UI_ROOT } from "./constants.js";

if (isAuthenticated()) {
  window.location.replace(UI_ROOT);
}

const form = document.getElementById("signupForm");
const button = document.getElementById("signupButton");
const error = document.getElementById("signupError");

const MIN_PASSWORD_LENGTH = 8;

function showError(message) {
  error.textContent = message;
  error.classList.remove("d-none");
}

function setLoading(isLoading) {
  button.disabled = isLoading;
  button.textContent = isLoading ? "Creating account..." : "Sign Up";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Prevents double submit
  if (button.disabled) return;

  error.classList.add("d-none");

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const passwordConfirm = document.getElementById("passwordConfirm").value;

  if (password.length < MIN_PASSWORD_LENGTH) {
    showError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    return;
  }

  if (password !== passwordConfirm) {
    showError("Passwords do not match.");
    return;
  }

  setLoading(true);

  try {
    await signup(email, password);
    window.location.replace(LOGIN_PAGE);
  } catch (err) {
    showError(err.message || "Unable to create account.");
    setLoading(false);
  }
});
