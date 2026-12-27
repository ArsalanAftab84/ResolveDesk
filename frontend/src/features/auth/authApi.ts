import { apiRequest } from "../../shared/api/client";
import type { TokenPairResponse, User } from "../../shared/types";

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<TokenPairResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false
    ),

  me: () => apiRequest<User>("/auth/me"),

  logout: (refreshToken: string) =>
    apiRequest<void>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    }),
};