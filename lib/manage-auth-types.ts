export interface AuthStatus {
  storageReady: boolean;
  configured: boolean;
  authenticated: boolean;
  recoverySession: boolean;
  enrollmentPending: boolean;
  csrfToken: string | null;
  sessionExpired: boolean;
}
