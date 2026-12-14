// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import * as rdd from 'react-device-detect';
import { saveSvgAsPng } from 'save-svg-as-png';

import routes from '@/router/routes';
import { makeStore } from '@/redux/store';
import { userActions } from '@/redux/userSlice';
import { saveFile, getFile, getFiles, createFileId } from '@/firebase/database';
import { getImg } from '@/firebase/storage';

vi.mock('react-device-detect', () => ({
  get isMobile() {
    return false;
  },
}));
vi.mock('save-svg-as-png', () => ({
  saveSvgAsPng: vi.fn(),
  svgAsPngUri: vi.fn(),
}));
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
const renderRoute = (url, { user = null, isMobile = false } = {}) => {
  vi.spyOn(rdd, 'isMobile', 'get').mockReturnValue(isMobile);
  vi.mocked(saveSvgAsPng).mockResolvedValueOnce(undefined);

  const store = makeStore();
  store.dispatch(userActions.authStateChanged(user));

  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const { container } = render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );

  return { container };
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveFile).mockResolvedValue({ ok: true, error: null });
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

describe('Chart 手機版測試', () => {
  it('手機版沒登入：連結回到首頁', async () => {
    renderRoute('/chart', { isMobile: true });
    expect(await screen.findByRole('link', { name: '回到首頁' })).toHaveAttribute('href', '/');
  });

  it('手機版已登入：連結回到檔案列表', async () => {
    renderRoute('/chart', { user: { uid: 'abc', email: 'test@example.com' }, isMobile: true });
    expect(await screen.findByRole('link', { name: '回到檔案列表' })).toHaveAttribute('href', '/files');
  });

  it('手機時出現提示，沒有工具列', async () => {
    renderRoute('/chart', { isMobile: true });
    expect(await screen.findByText('Sorry!')).toBeInTheDocument(); // 先確認畫面畫出來了
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument(); // 標題輸入框不在
  });
});

describe('Chart 匯出測試', () => {
  it('直接按匯出主按鈕', async () => {
    const { container } = renderRoute('/chart');

    const mainBtn = await screen.findByRole('button', { name: 'PNG' });
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const svgElement = container.querySelector('.canvas svg');
    const titleInput = screen.getByRole('textbox');

    // 點擊圖片匯出功能
    fireEvent.click(mainBtn);

    expect(titleInput).toHaveValue('');
    expect(saveSvgAsPng).toHaveBeenCalledTimes(1);
    expect(saveSvgAsPng).toHaveBeenCalledWith(svgElement, '未命名', { scale: 1 });
  });

  it('從選單選 JPG 再按主按鈕', async () => {
    const { container } = renderRoute('/chart');
    const selectBtn = await screen.findByRole('button', { name: '匯出選單' });

    // 點擊圖片匯出下拉按鈕
    fireEvent.click(selectBtn);

    const optionBtn = screen.getByRole('button', { name: 'JPG' });

    // 點擊選項 JPG
    fireEvent.click(optionBtn);

    const mainBtn = await screen.findByRole('button', { name: 'JPG' });
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const svgElement = container.querySelector('.canvas svg');

    // 點擊圖片匯出功能
    fireEvent.click(mainBtn);

    expect(saveSvgAsPng).toHaveBeenCalledTimes(1);
    expect(saveSvgAsPng).toHaveBeenCalledWith(svgElement, '未命名', {
      scale: 1,
      backgroundColor: '#fff',
      encoderOptions: 1,
      encoderType: 'image/jpeg',
    });
  });

  it('輸入標題後匯出', async () => {
    const { container } = renderRoute('/chart');

    const mainBtn = await screen.findByRole('button', { name: 'PNG' });
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const svgElement = container.querySelector('.canvas svg');
    const titleInput = screen.getByRole('textbox');

    // 修改標題
    fireEvent.change(titleInput, { target: { value: 'test' } });

    expect(titleInput).toHaveValue('test');

    // 點擊圖片匯出功能
    fireEvent.click(mainBtn);

    expect(saveSvgAsPng).toHaveBeenCalledTimes(1);
    expect(saveSvgAsPng).toHaveBeenCalledWith(svgElement, 'test', { scale: 1 });
  });

  it('放大一次 (110%) 後匯出', async () => {
    const { container } = renderRoute('/chart');

    const zoomInBtn = await screen.findByRole('button', { name: 'zoomIn' });
    const paragraph = screen.getByRole('paragraph');

    // 點擊放大
    fireEvent.click(zoomInBtn);

    expect(paragraph).toHaveTextContent('110 %');

    const mainBtn = screen.getByRole('button', { name: 'PNG' });
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const svgElement = container.querySelector('.canvas svg');
    const titleInput = screen.getByRole('textbox');

    // 點擊圖片匯出功能
    fireEvent.click(mainBtn);

    expect(titleInput).toHaveValue('');
    expect(saveSvgAsPng).toHaveBeenCalledTimes(1);
    expect(saveSvgAsPng).toHaveBeenCalledWith(svgElement, '未命名', { scale: expect.closeTo(0.909, 3) }); // 100/110
  });
});

describe('Chart 錯誤訊息', () => {
  it('新增失敗後按儲存重試', async () => {
    vi.mocked(createFileId).mockReturnValueOnce('file-1');
    vi.mocked(createFileId).mockReturnValueOnce('file-2');
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'timeout', message: '操作超過 15000 毫秒沒有回應' },
    });

    renderRoute('/chart', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    await waitFor(() => {
      expect(saveFile).toHaveBeenNthCalledWith(1, 'abc', 'file-1', expect.anything());
      expect(screen.getByRole('alert')).toHaveTextContent('新增還沒完成，請確認網路連線後按儲存再試一次');
    });

    fireEvent.click(screen.getByRole('button', { name: 'upload' }));

    expect(saveFile).toHaveBeenNthCalledWith(2, 'abc', 'file-1', expect.anything());
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
      expect(screen.queryByRole('button', { name: '關閉錯誤訊息' })).not.toBeInTheDocument();
    });
  });

  it('開舊檔 not-found', async () => {
    vi.mocked(getFile).mockResolvedValueOnce({ ok: false, error: { code: 'not-found', message: '檔案找不到' } });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    expect(await screen.findByText('測試檔案')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Files' })).toHaveTextContent('Files');
    expect(screen.getByRole('alert')).toHaveTextContent('檔案不存在');
  });

  it('開舊檔其他錯誤', async () => {
    vi.mocked(getFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    expect(await screen.findByText('測試檔案')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Files' })).toHaveTextContent('Files');
    expect(screen.getByRole('alert')).toHaveTextContent('開啟檔案失敗，請稍後再試');
  });

  it('存檔失敗後重試成功', async () => {
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    const uploadBtn = await screen.findByRole('button', { name: 'upload' });
    fireEvent.click(uploadBtn);

    expect(saveFile).toHaveBeenNthCalledWith(1, 'abc', '123', expect.anything());
    const toast = screen.getByRole('alert');
    await waitFor(() => {
      expect(toast).toHaveTextContent('儲存失敗，請稍後再試');
      expect(screen.getByRole('button', { name: '關閉錯誤訊息' })).toBeInTheDocument();
    });

    fireEvent.click(uploadBtn);

    expect(saveFile).toHaveBeenNthCalledWith(2, 'abc', '123', expect.anything());
    await waitFor(() => {
      expect(toast).toBeEmptyDOMElement();
      expect(screen.queryByRole('button', { name: '關閉錯誤訊息' })).not.toBeInTheDocument();
    });
  });

  it('存檔逾時', async () => {
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'timeout', message: '操作超過 15000 毫秒沒有回應' },
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    fireEvent.click(await screen.findByRole('button', { name: 'upload' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('儲存還沒完成，請確認網路連線後再儲存一次');
    });
  });

  it('存檔一般失敗的訊息', async () => {
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    fireEvent.click(await screen.findByRole('button', { name: 'upload' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('儲存失敗，請稍後再試');
    });
  });
});

describe('Chart 標題', () => {
  it('沒有名稱時是「未命名」', async () => {
    renderRoute('/chart');

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('未命名');
    expect(screen.getByRole('textbox', { name: '檔案名稱' })).toHaveValue('');
  });

  it('開舊檔後是檔案名稱', async () => {
    vi.mocked(getFile).mockResolvedValue({
      ok: true,
      data: {
        data: [],
        title: '測試檔案',
      },
      error: null,
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' } });

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('測試檔案');
      expect(screen.getByRole('textbox', { name: '檔案名稱' })).toHaveValue('測試檔案');
    });
  });
});
