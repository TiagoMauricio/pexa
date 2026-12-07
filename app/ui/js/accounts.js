import { api } from "./api.js"
import { ACCOUNTS_ENDPOINT, USERS_ENDPOINT } from "./constants.js"

export async function getUserAccouts(user) {
const response = await api.get(`${USERS_ENDPOINT}/${user}/accounts`);
  console.log(await response);
  return await response;
}
