import { fetchCurrentUser } from "./auth.js";

export async function loadUserEmail(target = "userEmail") {
  const element = typeof target === "string"
    ? document.getElementById(target)
    : target;

  if (!element) return;

  try {
    const user = await fetchCurrentUser();
    element.textContent = user?.name || user?.email || "Account";
  } catch {
    element.textContent = "Account";
  }
}

export function renderRoleBadge(element, isOwner) {
  if (!element) return;

  element.classList.add("role-badge");
  element.classList.remove("role-badge--owner", "role-badge--member");

  if (isOwner !== true && isOwner !== false) {
    element.textContent = "";
    element.classList.add("d-none");
    return;
  }

  element.textContent = isOwner ? "Owner" : "Member";
  element.classList.add(isOwner ? "role-badge--owner" : "role-badge--member");
  element.classList.remove("d-none");
}

export function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}
