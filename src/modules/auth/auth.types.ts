import type { AdminSessionFlow, ProfileRole } from "../../core/types/database.js";

export type AdminIdentity = {
  id: string;
  email: string;
  fullName: string;
  role: ProfileRole;
};

export type AuthContext = {
  identity: AdminIdentity;
  flow: AdminSessionFlow;
};

export type SessionTokenPayload = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
  flow: AdminSessionFlow;
};
