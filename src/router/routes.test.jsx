// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';

import routes from './routes';
import { makeStore } from '@/redux/store';
import { userActions } from '@/redux/userSlice';
import { getFile, getFiles } from '@/firebase/database';
import { getImg } from '@/firebase/storage';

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

// 用指定的網址畫出整個 App
const renderRoute = (url, user = null) => {
  const store = makeStore();
  store.dispatch(userActions.authStateChanged(user));

  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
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
  vi.mocked(getFile).mockResolvedValue({ ok: true, data: { title: '', data: [] }, error: null });
  vi.mocked(getImg).mockResolvedValue({
    ok: false,
    error: { code: 'storage/unknown', message: 'An unknown error occurred.' },
  });
});

describe('路由', () => {
  it('/ 顯示首頁', async () => {
    renderRoute('/');
    expect(await screen.findByRole('heading', { level: 1, name: /draw a flowchart/i })).toBeInTheDocument();
  });

  it('/files 顯示 Files', async () => {
    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });
    await waitFor(() => {
      expect(getFiles).toHaveBeenNthCalledWith(1, 'abc');
      expect(screen.getByRole('heading', { level: 1, name: 'Files' })).toBeInTheDocument();
      expect(screen.getByText('測試檔案')).toBeInTheDocument();
    });
  });

  it('/chart 顯示 Chart (沒有 id)', async () => {
    renderRoute('/chart');
    expect(await screen.findByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument(); // 桌機有工具列的標題輸入框
  });

  it('/chart/:chartId 顯示 Chart', async () => {
    renderRoute('/chart/b85b459a-c983-d2ee-796c-22f570089bf9', { uid: 'abc', email: 'abc@example.com' });
    await waitFor(() => {
      expect(getFile).toHaveBeenNthCalledWith(1, 'abc', 'b85b459a-c983-d2ee-796c-22f570089bf9');
      expect(screen.getByRole('main')).toBeInTheDocument();
    });
  });

  it('不存在的網址顯示 404 而且有 Header', async () => {
    renderRoute('/123');
    // path: '*' 放在 RootLayout 底下，404 也要有 Header
    expect(await screen.findByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'NotFound' })).toBeInTheDocument();
  });

  it('訪客進 /files 導回首頁', async () => {
    renderRoute('/files');

    expect(await screen.findByRole('heading', { level: 1, name: /draw a flowchart/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Files' })).not.toBeInTheDocument();
  });
});
