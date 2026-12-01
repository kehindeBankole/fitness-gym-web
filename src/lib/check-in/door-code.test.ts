import { describe, expect, test } from 'vitest';
import { extractDoorCode } from './door-code';

const code = 'v1.gym_123.4.AbC-_d9';

describe('extractDoorCode', () => {
  test('reads the code from the printed QR URL', () => {
    expect(extractDoorCode(`https://gym.example/app/check-in?code=${code}`)).toBe(code);
  });

  test('accepts a bare door code', () => {
    expect(extractDoorCode(`  ${code}\n`)).toBe(code);
  });

  test('ignores other QR codes', () => {
    expect(extractDoorCode('https://example.com/menu?code=' + code)).toBeNull();
    expect(extractDoorCode('https://gym.example/app/check-in?code=not-a-code')).toBeNull();
    expect(extractDoorCode('hello')).toBeNull();
  });
});
