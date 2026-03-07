
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../domain/errors/DomainError';

const BASE_62_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export function generateKeyBetween(a: string | null | any, b: string | null | any): string {
  if (typeof a === 'number') {
    a = a.toString().padStart(10, '0');
  }
  if (typeof b === 'number') {
    b = b.toString().padStart(10, '0');
  }
  if (!a && !b) {
    return 'a0';
  }
  if (!a) {
    return generateKeyBefore(b as string);
  }
  if (!b) {
    return generateKeyAfter(a as string);
  }
  if (a >= b) {
    return generateKeyAfter(a as string);
  }
  return generateKeyMiddle(a as string, b as string);
}
export function generateKeyBefore(key: string): string {
  const BASE_62_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  for (let i = key.length - 1; i >= 0; i--) {
    const char = key[i];
    const index = BASE_62_DIGITS.indexOf(char);

    if (index > 0) {
      const newChar = BASE_62_DIGITS[index - 1];
      const suffix = BASE_62_DIGITS[BASE_62_DIGITS.length - 1].repeat(key.length - 1 - i);
      return key.slice(0, i) + newChar + suffix;
    }
  }
  throw new ValidationError(
    { requestId: '', businessId: 'system', platform: 'utils', action: 'generate_key_before' },
    'Cannot generate key before min value'
  );
}
export function generateKeyAfter(key: string): string {
  const lastChar = key[key.length - 1];
  const lastIndex = BASE_62_DIGITS.indexOf(lastChar);

  if (lastIndex < BASE_62_DIGITS.length - 1) {
    return key.slice(0, -1) + BASE_62_DIGITS[lastIndex + 1];
  }
  return `${key}0`;
}
function generateKeyMiddle(a: string, b: string): string {
  if (a >= b) {
    throw new ValidationError(
      { requestId: '', businessId: 'system', platform: 'utils', action: 'generate_key_middle' },
      `Invalid order: a (${a}) must be < b (${b})`
    );
  }

  let result = '';
  let i = 0;

  while (true) {
    const digitA = i < a.length ? BASE_62_DIGITS.indexOf(a[i]) : 0;
    const digitB = i < b.length ? BASE_62_DIGITS.indexOf(b[i]) : BASE_62_DIGITS.length;

    if (digitA === digitB) {
      result += BASE_62_DIGITS[digitA];
      i++;
      continue;
    }

    if (digitB - digitA > 1) {
      const midDigit = Math.floor((digitA + digitB) / 2);
      return result + BASE_62_DIGITS[midDigit];
    }

    result += BASE_62_DIGITS[digitA];
    i++;

    if (i >= a.length) {
      return result + BASE_62_DIGITS[Math.floor(BASE_62_DIGITS.length / 2)];
    }
  }
}
