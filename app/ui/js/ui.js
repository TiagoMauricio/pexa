import { fetchCurrentUser } from "./auth.js";

export async function loadUserEmail(target = "userEmail") {
  const element = typeof target === "string"
    ? document.getElementById(target)
    : target;

  if (!element) return;

  try {
    const user = await fetchCurrentUser();
    element.textContent = user?.email || "Account";
  } catch {
    element.textContent = "Account";
  }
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
