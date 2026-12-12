export interface User {
  id: number;
  name: string;
  email: string;
  role: {
    id: number;
    roleName: string;
    slug: string;
  };
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}
