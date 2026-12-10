import { describe, it, expect } from 'vitest';

import { formatDateTime } from './date';

function getDate(year, month, day, hour, minutes, seconds) {
  return new Date(year, month - 1, day, hour, minutes, seconds);
}

describe('formatDateTime: 日期整理成想要的格式', () => {
  it('整理日期', () => {
    const result = formatDateTime(getDate(2026, 12, 5, 1, 54, 11));

    expect(result).toBe('2026/12/05 01:54:11');
  });

  it('分、秒為個位數', () => {
    const result = formatDateTime(getDate(2026, 12, 31, 19, 1, 6));

    expect(result).toBe('2026/12/31 19:01:06');
  });
});
