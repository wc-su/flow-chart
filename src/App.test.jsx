// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';

import { makeStore } from '@/redux/store';
import App from './App';
import { watchAuthState } from './firebase/auth';
import { USER_STATUS } from './redux/userSlice';

vi.mock('react-router/dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    RouterProvider: () => null,
  };
});

vi.mock('./firebase/auth', () => ({
  watchAuthState: vi.fn(),
}));

const renderApp = () => {
  const store = makeStore();

  const getUser = () => store.getState().user;

  let interceptedCallback; // 測試用的變數
  const unsubscribe = vi.fn(); // 假的取消函式
  vi.mocked(watchAuthState).mockImplementation((callback) => {
    interceptedCallback = callback; // 收到 callback 時，存到變數
    return unsubscribe; // 回傳假的取消函式
  });

  const { unmount } = render(
    <Provider store={store}>
      <App />
    </Provider>
  );

  return { getUser, interceptedCallback, unsubscribe, unmount };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('App', () => {
  it('載入時開始監聽，狀態是 unknown', () => {
    const { getUser } = renderApp();
    expect(getUser()).toEqual({ status: USER_STATUS.UNKNOWN, user: null });
    expect(watchAuthState).toHaveBeenCalledTimes(1);
  });

  it('收到登入、登出的通知，store 跟著更新', () => {
    const { getUser, interceptedCallback } = renderApp();
    interceptedCallback({ uid: 'abc', email: 'test@example.com' });
    expect(getUser()).toEqual({ status: USER_STATUS.LOGGED_IN, user: { uid: 'abc', email: 'test@example.com' } });

    interceptedCallback(null);
    expect(getUser()).toEqual({ status: USER_STATUS.GUEST, user: null });
  });

  it('卸載時取消監聽', () => {
    const { unsubscribe, unmount } = renderApp();
    expect(unsubscribe).not.toHaveBeenCalled();

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
