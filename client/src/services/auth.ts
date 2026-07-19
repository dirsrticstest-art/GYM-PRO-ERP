import { api } from "./api";

export interface LoginResponse {
  success: boolean;
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    phone?: string;
    avatar?: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  branchId?: string;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post("/auth/login", { email, password });
    return data;
  },

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) {
    const { data: res } = await api.post("/auth/register", data);
    return res;
  },

  async refreshToken(token: string) {
    const { data } = await api.post("/auth/refresh", { refreshToken: token });
    return data;
  },

  async logout() {
    await api.post("/auth/logout");
  },

  async getMe(): Promise<{ success: boolean; data: UserProfile }> {
    const { data } = await api.get("/auth/me");
    return data;
  },

  async updateProfile(profile: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    avatar?: string;
  }) {
    const { data } = await api.put("/auth/profile", profile);
    return data;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const { data } = await api.put("/auth/change-password", {
      currentPassword,
      newPassword,
    });
    return data;
  },

  async forgotPassword(email: string) {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data;
  },

  async resetPassword(email: string, token: string, newPassword: string) {
    const { data } = await api.post("/auth/reset-password", {
      email,
      token,
      newPassword,
    });
    return data;
  },
};
