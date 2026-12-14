// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Provider } from 'react-redux';

import { getFiles } from '@/firebase/database';
import { getImg } from '@/firebase/storage';
import { makeStore } from '@/redux/store';
import { userActions } from '@/redux/userSlice';
import routes from '@/router/routes';

vi.mock('@/firebase/database', () => ({
  createFileId: vi.fn(),
  getFile: vi.fn(),
  saveFile: vi.fn(),
  getFiles: vi.fn(),
  deleteFile: vi.fn(),
}));
vi.mock('@/firebase/storage', () => ({
  uploadImg: vi.fn(),
  deleteImg: vi.fn(),
  getImg: vi.fn(),
}));

const renderRoute = (url, user = null) => {
  const store = makeStore();
  store.dispatch(userActions.authStateChanged(user));

  const logout = () => {
    store.dispatch(userActions.authStateChanged(null));
  };

  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );

  return { logout };
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getFiles).mockResolvedValue({
    ok: true,
    data: [
      {
        createTime: 1797167979418,
        updateTime: 1797167979418,
        fileId: 'file-1',
        data: [],
        title: '測試檔案',
      },
    ],
    error: null,
  });
  vi.mocked(getImg).mockResolvedValue({
    ok: false,
    error: { code: 'storage/unknown', message: 'An unknown error occurred.' },
  });
});

describe('Files', () => {
  it('登入後進到 Files 再登出，登出後不會用 undefined 讀縮圖，並導回首頁', async () => {
    const { logout } = renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });
    await waitFor(() => {
      expect(getFiles).toHaveBeenNthCalledWith(1, 'abc');
      expect(screen.getByRole('heading', { level: 1, name: 'Files' })).toBeInTheDocument();
      expect(screen.getByText('測試檔案')).toBeInTheDocument();
      expect(getImg).toHaveBeenCalledWith('abc', 'file-1');
    });

    logout();

    expect(await screen.findByRole('heading', { level: 1, name: /draw a flowchart/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Files' })).not.toBeInTheDocument();
    expect(getImg).not.toHaveBeenCalledWith(undefined, expect.anything());
  });
});
