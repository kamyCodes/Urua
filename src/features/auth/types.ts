export interface AuthFieldErrors {
  email?: string
  password?: string
  confirmPassword?: string
}

export interface AuthState {
  error?: string
  fieldErrors?: AuthFieldErrors
}
