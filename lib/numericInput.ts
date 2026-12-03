import type React from 'react';

/**
 * Helpers that keep numeric form fields numeric.
 *
 * - `numberOnlyProps()` — spread onto <input type="number"> (or a text input).
 *   Blocks letters, "e", "+", "-" (browsers allow these in number fields) and
 *   cleans pasted text such as "1,200,000" into "1200000".
 * - `toDigits()` / `toPhoneNumber()` — sanitise values in onChange for text
 *   fields that should only hold numbers.
 */

const MAX_PHONE_DIGITS = 15; // longest international number (E.164)

/** Keeps only 0-9. */
export const toDigits = (value: string): string => value.replace(/\D/g, '');

/** Keeps digits and a single decimal point. */
export const toDecimal = (value: string): string => {
  const cleaned = value.replace(/[^\d.]/g, '');
  const firstDot = cleaned.indexOf('.');
  return firstDot === -1
    ? cleaned
    : cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
};

/** Digits only, with an optional leading "+" for the country code. */
export const toPhoneNumber = (value: string): string => {
  const hasPlus = value.trimStart().startsWith('+');
  const digits = toDigits(value).slice(0, MAX_PHONE_DIGITS);
  return hasPlus ? `+${digits}` : digits;
};

/** Sets an input's value so React's onChange fires, as if the user typed it. */
const setNativeValue = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

export const numberOnlyProps = ({ decimal = false }: { decimal?: boolean } = {}) => ({
  inputMode: (decimal ? 'decimal' : 'numeric') as React.HTMLAttributes<HTMLInputElement>['inputMode'],

  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Let shortcuts (copy, paste, select all) and keys like Backspace/Tab/arrows through
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (/\d/.test(e.key)) return;
    if (decimal && e.key === '.') return;
    e.preventDefault();
  },

  onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    const cleaned = decimal ? toDecimal(pasted) : toDigits(pasted);
    if (cleaned === pasted) return;
    e.preventDefault();
    if (cleaned) setNativeValue(e.currentTarget, cleaned);
  },

  // Stop the mouse wheel from silently changing the value while scrolling the page
  onWheel: (e: React.WheelEvent<HTMLInputElement>) => e.currentTarget.blur(),
});
