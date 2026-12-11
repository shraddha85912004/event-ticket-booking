export const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export type LoginErrors = Partial<Record<'email' | 'password', string>>;
export type RegistrationErrors = Partial<Record<'name' | 'email' | 'password', string>>;

function emailError(email: string): string | undefined {
  if (!email.trim()) return 'Enter your email address';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return undefined;
}

export function validateLogin(input: { email: string; password: string }): LoginErrors {
  const errors: LoginErrors = {};
  const email = emailError(input.email);
  if (email) errors.email = email;
  if (!input.password) errors.password = 'Enter your password';
  return errors;
}

export function validateRegistration(input: {
  name: string;
  email: string;
  password: string;
}): RegistrationErrors {
  const errors: RegistrationErrors = {};
  if (!input.name.trim()) errors.name = 'Enter your name';
  const email = emailError(input.email);
  if (email) errors.email = email;
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  return errors;
}
