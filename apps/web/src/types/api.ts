export type UserRole = "owner" | "cashier";

export interface AuthUser {
  id: string;
  full_name: string;
  role: UserRole;
}

export interface ApiErrorBody {
  code: string;
  message: string;
}

export interface ApiMeta {
  timestamp: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: ApiErrorBody;
  meta?: ApiMeta;
}

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "INVALID_TOKEN"
  | "USER_NOT_REGISTERED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "IDEMPOTENCY_CONFLICT"
  | "CASHIER_NOT_OPEN"
  | "DB_DOWN"
  | "INTERNAL_ERROR"
  | "NETWORK_ERROR";
