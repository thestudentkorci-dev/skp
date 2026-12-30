export const PHONE_PATTERN = /01[3-9]\d{8}/g;
export const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s]+/gi;
export const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export interface FilterOptions {
  blockPhones: boolean;
  blockUrls: boolean;
  blockEmails: boolean;
  blockBadWords: boolean;
  customWords: string[];
}

export function scanContent(text: string, opts: FilterOptions): string[] {
  const violations: string[] = [];
  const value = text || '';
  if (opts.blockPhones && new RegExp(PHONE_PATTERN.source).test(value)) violations.push('phone number');
  if (opts.blockUrls && new RegExp(URL_PATTERN.source).test(value)) violations.push('external link');
  if (opts.blockEmails && new RegExp(EMAIL_PATTERN.source).test(value)) violations.push('email address');
  if (opts.blockBadWords) {
    const lower = value.toLowerCase();
    const words = ['sex', 'xxx', 'porn', 'fuck', ' slut', 'nude', 'কাম', 'চুদ'];
    opts.customWords
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean)
      .concat(words)
      .forEach((word) => {
        if (word && lower.includes(word)) violations.push(`blocked word "${word.trim()}"`);
      });
  }
  return Array.from(new Set(violations));
}
