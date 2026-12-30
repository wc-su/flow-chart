// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Provider } from 'react-redux';

import { getFiles, deleteFile } from '@/firebase/database';
import { getImg, deleteImg } from '@/firebase/storage';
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
  vi.mocked(deleteFile).mockResolvedValue({
    ok: true,
    error: null,
  });
  vi.mocked(getImg).mockResolvedValue({
    ok: false,
    error: { code: 'storage/unknown', message: 'An unknown error occurred.' },
  });
  vi.mocked(deleteImg).mockResolvedValue({
    ok: true,
    error: null,
  });
});

describe('Files', () => {
  it('登入後進到 Files 再登出，登出後不會用 undefined 讀縮圖，並導回首頁', async () => {
    const { logout } = renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });
    await waitFor(() => {
      expect(getFiles).toHaveBeenNthCalledWith(1, 'abc');
      expect(screen.getByRole('heading', { level: 1, name: '我的檔案' })).toBeInTheDocument();
      expect(screen.getByText('測試檔案')).toBeInTheDocument();
      expect(getImg).toHaveBeenCalledWith('abc', 'file-1');
    });

    logout();

    expect(await screen.findByRole('heading', { level: 1, name: /draw a flowchart/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: '我的檔案' })).not.toBeInTheDocument();
    expect(getImg).not.toHaveBeenCalledWith(undefined, expect.anything());
  });

  it('讀列表失敗，顯示「載入失敗，請稍後再試」', async () => {
    vi.mocked(getFiles).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Server returned an error.' },
    });

    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('載入失敗，請稍後再試');
    });
  });

  it('刪除逾時，顯示逾時的訊息', async () => {
    vi.mocked(deleteFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'timeout', message: '操作超過 15000 毫秒沒有回應' },
    });

    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    fireEvent.click(await screen.findByRole('button', { name: '刪除流程圖 測試檔案' }));
    fireEvent.click(screen.getByRole('button', { name: '確認刪除' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('刪除失敗，請確認網路連線後再試');
    });
  });

  it('刪除一般失敗，顯示「刪除失敗，請稍後再試」', async () => {
    vi.mocked(deleteFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Server returned an error.' },
    });

    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    fireEvent.click(await screen.findByRole('button', { name: '刪除流程圖 測試檔案' }));
    fireEvent.click(screen.getByRole('button', { name: '確認刪除' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('刪除失敗，請稍後再試');
    });
  });

  it('刪除失敗後再刪一次，再次按下刪除時，舊的錯誤訊息被清掉', async () => {
    vi.mocked(deleteFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Server returned an error.' },
    });

    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    fireEvent.click(await screen.findByRole('button', { name: '刪除流程圖 測試檔案' }));
    fireEvent.click(screen.getByRole('button', { name: '確認刪除' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('刪除失敗，請稍後再試');
    });

    fireEvent.click(screen.getByRole('button', { name: '刪除流程圖 測試檔案' }));
    fireEvent.click(screen.getByRole('button', { name: '確認刪除' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    });
  });

  it('刪除成功，檔案從列表消失', async () => {
    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    fireEvent.click(await screen.findByRole('button', { name: '刪除流程圖 測試檔案' }));
    fireEvent.click(screen.getByRole('button', { name: '確認刪除' }));

    await waitFor(() => {
      expect(deleteFile).toHaveBeenCalledWith('abc', 'file-1');
      expect(deleteImg).toHaveBeenCalledWith('abc', 'file-1');
      expect(screen.queryByText('測試檔案')).not.toBeInTheDocument();
    });
  });

  it('縮圖下載完成後，才拿掉「圖片讀取中...」', async () => {
    vi.mocked(getImg).mockResolvedValueOnce({
      ok: true,
      data: { downloadURL: 'https://example.com/file-1.png' },
      error: null,
    });

    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    const img = await screen.findByAltText('測試檔案 的預覽圖');
    expect(screen.getByText('圖片讀取中...')).toBeInTheDocument(); // 有網址了，但還沒下載完

    fireEvent.load(img);
    expect(screen.queryByText('圖片讀取中...')).not.toBeInTheDocument();
  });

  it('縮圖下載失敗，出現「無預覽圖」', async () => {
    vi.mocked(getImg).mockResolvedValueOnce({
      ok: true,
      data: { downloadURL: 'https://example.com/file-1.png' },
      error: null,
    });

    renderRoute('/files', { uid: 'abc', email: 'abc@example.com' });

    const img = await screen.findByAltText('測試檔案 的預覽圖');

    fireEvent.error(img);
    expect(screen.getByText('無預覽圖')).toBeInTheDocument();
    expect(screen.queryByAltText('測試檔案 的預覽圖')).not.toBeInTheDocument();
  });
});
