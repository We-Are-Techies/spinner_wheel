export interface AuthenticatedUser {
  userId: number;
  email?: string;
  role: string;
}

export interface AuthenticatedRequest {
  user?: AuthenticatedUser;
}
