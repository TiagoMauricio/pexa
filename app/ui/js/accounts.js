import { api } from "./api.js"
import { ACCOUNTS_ENDPOINT, USERS_ENDPOINT } from "./constants.js"

export async function getUserAccouts(user) {
const response = await api.get(`${USERS_ENDPOINT}/${user}/accounts`);
  console.log(await response);
  return await response;
}

export function getCurrentAccount() {
  return JSON.parse(localStorage.getItem("current_account"));
}

export function setCurrentAccount(account) {
  localStorage.setItem("current_account", JSON.stringify(account));
  return account;
}
