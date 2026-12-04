import { api } from "./api.js"
import { ACCOUNTS_ENDPOINTS, USERS_ENDPOINT } from "./constants.js"

export async function getUserAccouts(user) {
  return api.get(`${USERS_ENDPOINT}/${user}/accounts`)
}
