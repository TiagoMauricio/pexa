import { api } from "./api.js";
import { CATEGORIES_ENDPOINT } from "./constants.js"

export async function getAllCategories() {
  const response = await api.get(CATEGORIES_ENDPOINT);
  return Array.isArray(response) ? response : response.items ?? [];
}

let categoryRenderRequest = 0;

function renderPlaceholder(select, text) {
  select.replaceChildren();

  const option = document.createElement("option");
  option.value = "";
  option.textContent = text;
  option.disabled = true;
  option.selected = true;
  select.appendChild(option);
}

export async function renderFormCategories(mode) {
  const requestId = ++categoryRenderRequest;
  const select = document.getElementById("category");
  renderPlaceholder(select, "Loading categories…");

  const categories = await getAllCategories();

  if (requestId !== categoryRenderRequest) return;

  const filtered = mode
    ? categories.filter(
        (cat) => Boolean(cat.is_expense) === (mode === "expense")
      )
    : categories;

  if (!filtered.length) {
    renderPlaceholder(
      select,
      mode ? `No ${mode} categories available` : "No categories available"
    );
    return;
  }

  select.replaceChildren();
  for (const cat of filtered) {
    const option = document.createElement("option");
    option.value = cat.id
    option.innerText = cat.name
    select.appendChild(option);
  };

}

export async function getCategoryById(categoryId) {
  const response = await api.get(`${CATEGORIES_ENDPOINT}/${categoryId}`)
  return response
}
