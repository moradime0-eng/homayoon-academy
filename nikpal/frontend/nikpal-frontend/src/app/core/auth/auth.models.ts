export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  mobile: string;
  username: string;
  merchantId?: string;
  role: string;
  status: string;
  avatar?: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
  totpCode?: string;
}

export interface InitialSetupRequest {
  fullName: string;
  email: string;
  mobile: string;
  username: string;
  password: string;
  passwordConfirmation: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    accessToken?: string;
    user?: AuthUser;
    initialized?: boolean;
    setupRequired?: boolean;
  };
}
