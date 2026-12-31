import {
  isAuthenticated,
  logout,
  fetchCurrentUser,
  updateCurrentUser,
  changeCurrentUserPassword,
  deleteCurrentUser,
  clearLocalSession
} from "./auth.js";
import { LOGIN_PAGE } from "./constants.js";
import { formatDate } from "./ui.js";

if (!isAuthenticated()) {
  window.location.replace(LOGIN_PAGE);
} else {
  init();
}

async function init() {
  document.getElementById("logoutBtn").addEventListener("click", logout);

  const userEmail = document.getElementById("userEmail");
  const loading = document.getElementById("profileLoading");
  const profileForm = document.getElementById("profileForm");
  const emailInput = document.getElementById("profileEmail");
  const nameInput = document.getElementById("profileName");
  const meta = document.getElementById("profileMeta");
  const saveProfileButton = document.getElementById("saveProfileButton");
  const profileInfoError = document.getElementById("profileInfoError");
  const profileInfoErrorText = document.getElementById("profileInfoErrorText");
  const retryProfileButton = document.getElementById("retryProfileBtn");
  const profileInfoSuccess = document.getElementById("profileInfoSuccess");

  const passwordForm = document.getElementById("passwordForm");
  const currentPasswordInput = document.getElementById("currentPassword");
  const newPasswordInput = document.getElementById("newPassword");
  const confirmPasswordInput = document.getElementById("confirmPassword");
  const changePasswordButton = document.getElementById("changePasswordButton");
  const passwordError = document.getElementById("passwordError");
  const passwordSuccess = document.getElementById("passwordSuccess");

  const deleteAccountButton = document.getElementById("deleteAccountButton");
  const deleteAccountError = document.getElementById("deleteAccountError");

  function showMessage(element, message) {
    element.textContent = message;
    element.classList.remove("d-none");
  }

  function hideMessage(element) {
    element.textContent = "";
    element.classList.add("d-none");
  }

  function clearProfileError() {
    profileInfoErrorText.textContent = "";
    profileInfoError.classList.add("d-none");
    retryProfileButton.classList.add("d-none");
  }

  function showProfileError(message, showRetry = false) {
    profileInfoErrorText.textContent = message;
    profileInfoError.classList.remove("d-none");
    retryProfileButton.classList.toggle("d-none", !showRetry);
  }

  function renderMeta(user) {
    const details = [];
    if (user.created_at) {
      details.push(`Member since ${formatDate(user.created_at)}`);
    }
    if (user.updated_at) {
      details.push(`Last updated ${formatDate(user.updated_at)}`);
    }
    meta.textContent = details.join(" · ");
  }

  function setLoading(button, isLoading, loadingText, defaultText) {
    button.disabled = isLoading;
    button.textContent = isLoading ? loadingText : defaultText;
  }

  async function loadProfile() {
    clearProfileError();
    hideMessage(profileInfoSuccess);
    loading.classList.remove("d-none");
    profileForm.classList.add("d-none");

    try {
      const user = await fetchCurrentUser();

      emailInput.value = user.email ?? "";
      nameInput.value = user.name ?? "";
      renderMeta(user);

      if (userEmail) {
        userEmail.textContent = user.name || user.email || "Account";
      }

      profileForm.classList.remove("d-none");
    } catch (err) {
      showProfileError(err?.message || "Unable to load profile.", true);
    } finally {
      loading.classList.add("d-none");
    }
  }

  retryProfileButton.addEventListener("click", loadProfile);

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (saveProfileButton.disabled) return;

    clearProfileError();
    hideMessage(profileInfoSuccess);

    const email = emailInput.value.trim();
    const name = nameInput.value.trim();

    if (!profileForm.reportValidity()) return;

    const payload = { email, name: name || null };

    setLoading(saveProfileButton, true, "Saving…", "Save changes");

    try {
      const updated = await updateCurrentUser(payload);
      emailInput.value = updated.email ?? email;
      nameInput.value = updated.name ?? "";
      renderMeta(updated);
      if (userEmail) {
        userEmail.textContent = updated.name || updated.email || "Account";
      }
      showMessage(profileInfoSuccess, "Profile updated successfully.");
    } catch (err) {
      showProfileError(err?.message || "Unable to update profile.");
    } finally {
      setLoading(saveProfileButton, false, "Saving…", "Save changes");
    }
  });

  for (const input of [emailInput, nameInput]) {
    input.addEventListener("input", () => {
      clearProfileError();
      hideMessage(profileInfoSuccess);
    });
  }

  passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (changePasswordButton.disabled) return;

    hideMessage(passwordError);
    hideMessage(passwordSuccess);

    if (!passwordForm.reportValidity()) return;

    const currentPassword = currentPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (newPassword !== confirmPassword) {
      showMessage(passwordError, "New passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      showMessage(passwordError, "New password must be different from the current password.");
      return;
    }

    setLoading(changePasswordButton, true, "Changing…", "Change password");

    try {
      await changeCurrentUserPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword
      });

      passwordForm.reset();
      showMessage(passwordSuccess, "Password changed successfully. Please sign in again.");
      clearLocalSession();
      setLoading(changePasswordButton, true, "Signing out…", "Change password");
      window.setTimeout(() => window.location.replace(LOGIN_PAGE), 1500);
    } catch (err) {
      showMessage(passwordError, err?.message || "Unable to change password.");
      setLoading(changePasswordButton, false, "Changing…", "Change password");
    }
  });

  for (const input of [currentPasswordInput, newPasswordInput, confirmPasswordInput]) {
    input.addEventListener("input", () => {
      hideMessage(passwordError);
      hideMessage(passwordSuccess);
    });
  }

  deleteAccountButton.addEventListener("click", async () => {
    if (deleteAccountButton.disabled) return;

    const confirmed = window.confirm(
      "Delete your account? You will be signed out and will no longer be able to log in."
    );
    if (!confirmed) return;

    hideMessage(deleteAccountError);
    setLoading(deleteAccountButton, true, "Deleting…", "Delete account");

    try {
      await deleteCurrentUser();
      clearLocalSession();
      window.location.replace(LOGIN_PAGE);
    } catch (err) {
      setLoading(deleteAccountButton, false, "Deleting…", "Delete account");
      showMessage(deleteAccountError, err?.message || "Unable to delete account.");
    }
  });

  await loadProfile();
}
