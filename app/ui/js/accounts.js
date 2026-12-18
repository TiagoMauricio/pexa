import { api } from "./api.js"
import { ACCOUNTS_ENDPOINT, USERS_ENDPOINT } from "./constants.js"

export async function getUserAccouts(user) {
const response = await api.get(`${USERS_ENDPOINT}/${user}/accounts`);
  return await response;
}

export async function createAccount(account) {
  return api.post(ACCOUNTS_ENDPOINT, account);
}

export function getCurrentAccount() {
  return JSON.parse(localStorage.getItem("current_account"));
}

export function setCurrentAccount(account) {
  localStorage.setItem("current_account", JSON.stringify(account));
  return account;
}
