import { api } from "./api.js"
import { ACCOUNTS_ENDPOINT, USERS_ENDPOINT } from "./constants.js"

export async function getUserAccounts(user) {
  return api.get(`${USERS_ENDPOINT}/${user}/accounts`);
}

export async function createAccount(account) {
  return api.post(ACCOUNTS_ENDPOINT, account);
}

export async function getAccountMembers(accountId) {
  return api.get(`${ACCOUNTS_ENDPOINT}/${accountId}/members`);
}

export async function addAccountMember(accountId, email) {
  return api.post(`${ACCOUNTS_ENDPOINT}/${accountId}/members`, { email });
}

export async function removeAccountMember(accountId, userId) {
  return api.delete(`${ACCOUNTS_ENDPOINT}/${accountId}/members/${userId}`);
}

export function isOwnedByUser(account, userId) {
  if (account?.owner === null || account?.owner === undefined) {
    return null;
  }

  if (userId === null || userId === undefined) {
    return null;
  }

  return String(account.owner) === String(userId);
}

export function getCurrentAccount() {
  return JSON.parse(localStorage.getItem("current_account"));
}

export function setCurrentAccount(account) {
  localStorage.setItem("current_account", JSON.stringify(account));
  return account;
}

export function clearCurrentAccount() {
  localStorage.removeItem("current_account");
}
