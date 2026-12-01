import { describe, expect, test } from 'vitest';
import { apiFieldErrors, email, matches, password, phone, required } from './form';

describe('rules', () => {
  test('messages follow the copy table', () => {
    expect(required('phone number')('  ', {})).toBe('Enter your phone number.');
    expect(email('ada@', {})).toBe('Enter a valid email, like name@example.com');
    expect(email('ada@example.com', {})).toBeNull();
    expect(password('short', {})).toBe('Use at least 8 characters.');
    expect(phone('abc', {})).toBe('Enter a phone number, like 0803 555 0142.');
    expect(phone('0803 555 0142', {})).toBeNull();
    expect(matches('next')('a', { next: 'b' })).toBe("Passwords don't match.");
  });
});

describe('apiFieldErrors', () => {
  test('maps field and code to our copy, falling back for unknown codes', () => {
    const body = {
      errors: [
        { field: 'email', code: 'email_taken', message: 'x' },
        { field: 'phone', code: 'required', message: 'x' },
        { field: 'currentPassword', code: 'current_password_wrong' },
        { field: 'lastName', code: 'something_new' },
        { field: 'unknown', code: 'required' },
      ],
    };
    expect(
      apiFieldErrors(body, {
        email: ['email', 'email'],
        phone: ['phone', 'phone number'],
        currentPassword: ['current', 'current password'],
        lastName: ['lastName', 'last name'],
      }),
    ).toEqual({
      email: 'This email already has an account.',
      phone: 'Enter your phone number.',
      current: "That's not your current password.",
      lastName: 'Check this and try again.',
    });
  });
});
