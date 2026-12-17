import { api } from "./api.js";
import { CATEGORIES_ENDPOINT } from "./constants.js"

export async function getAllCategories() {
  const response = await api.get(CATEGORIES_ENDPOINT);
  return Array.isArray(response) ? response : response.items ?? [];
}

export async function renderFormCategories() {
  const categories = await getAllCategories();

  const select = document.getElementById("category");
  select.replaceChildren();
  for (const cat of categories) {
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
