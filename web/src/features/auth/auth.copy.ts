import { LoginFailure } from './types/loginFailure';
import { Role } from './types/role';

export const LOGIN_COPY = {
  screen: 'Sign in',
  title: 'Welcome',
  titleKeyWord: 'back',
  productLine: 'Transport operations',
  email: 'Email',
  emailPlaceholder: 'name@company.com',
  password: 'Password',
  passwordPlaceholder: 'Your password',
  submit: 'Sign in',
  submitting: 'Signing in…',
  sessionEnded: 'Your session has ended. Please sign in again.',
} as const;

export const LOGOUT_COPY = {
  logOut: 'Log out',
  loggingOut: 'Logging out…',
} as const;

export const AUTH_ERRORS = {
  invalidCredentials: 'Invalid email or password.',
  tooManyAttempts: 'Too many attempts. Try again in a minute.',
  generic: 'Something went wrong. Please try again.',
} as const;

export const LOGIN_FAILURE_MESSAGE: Record<LoginFailure, string> = {
  [LoginFailure.InvalidCredentials]: AUTH_ERRORS.invalidCredentials,
  [LoginFailure.TooManyAttempts]: AUTH_ERRORS.tooManyAttempts,
  [LoginFailure.Unknown]: AUTH_ERRORS.generic,
};

export const ROLE_LABEL: Record<Role, string> = {
  [Role.Admin]: 'Admin',
  [Role.Viewer]: 'Viewer',
};
