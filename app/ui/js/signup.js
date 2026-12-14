import {  isAuthenticated } from "./auth.js";

if (isAuthenticated()) {
  window.location.replace("/ui");
}

const form = document.getElementById("signupForm");
const button = document.getElementById("signupButton");
const error = document.getElementById("signupError");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  error.classList.add("d-none");
  button.disabled = true;
  button.textContent = "Creating account...";

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const passwordConfirm = document.getElementById("passwordConfirm").value;

  try {
    await signup(email, password, passwordConfirm);
    window.location.replace("/ui/login.html");
  } catch (err) {
    error.textContent = err.message || "Unable to create account.";
    error.classList.remove("d-none");

    button.disabled = false;
    button.textContent = "Sign Up";
  }
})
