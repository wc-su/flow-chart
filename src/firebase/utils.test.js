import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { withTimeout } from './utils';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function fakeOperation(timeout, errorFlag = false) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (errorFlag) {
        const error = new Error('操作錯誤');
        error.code = 'operation-error';
        reject(error);
      } else {
        resolve('success');
      }
    }, timeout);
  });
}

describe('withTimeout', () => {
  it('操作在時間內成功', async () => {
    const result = withTimeout(fakeOperation(1000));

    await vi.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toBe('success');
  });

  it('操作在時間內失敗', async () => {
    const result = withTimeout(fakeOperation(1000, true));

    // 失敗的 Promise 沒人接會變成沒有處理的錯誤，Vitest 看到這種錯誤，就會回報失敗，所以要在時間快轉前接住
    // 先接預期的錯誤 (check 為 Promise)
    const check = expect(result).rejects.toMatchObject({ code: 'operation-error', message: '操作錯誤' });

    await vi.advanceTimersByTimeAsync(1000);
    // 等 Promise 檢查完成
    await check;
  });

  it('時間到了操作還沒完成', async () => {
    const result = withTimeout(fakeOperation(20000));

    const check = expect(result).rejects.toMatchObject({
      code: 'timeout',
      message: '操作超過 15000 毫秒沒有回應',
    });

    await vi.advanceTimersByTimeAsync(15000);
    await check;
  });
});
