// Tipos para autenticación

export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  license_number: string;
  is_active: boolean;
  created_at: string;
}

export interface LoginRequest {
  user: string;
  password: string;
}

export interface LoginResponse {
  code: number;
  message: string;
  data: {
    token: string;
    expires_at: string;
    driver: Driver;
  };
}

export interface AuthState {
  token: string | null;
  driver: Driver | null;
  expiresAt: string | null;
  isAuthenticated: boolean;
}
