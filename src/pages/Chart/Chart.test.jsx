// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import * as rdd from 'react-device-detect';
import { saveSvgAsPng } from 'save-svg-as-png';

import routes from '@/router/routes';
import { makeStore } from '@/redux/store';
import { userActions } from '@/redux/userSlice';
import { chartActions, openChart } from '@/redux/chartSlice';
import { saveFile, getFile, getFiles, createFileId } from '@/firebase/database';
import { getImg } from '@/firebase/storage';
import { SHAPE_TYPE } from '@/utils/shape';
import { logout } from '@/firebase/auth';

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
vi.mock('@/firebase/auth', () => ({
  logout: vi.fn(),
}));

const generateShape = ({ startX, startY, endX, endY, x, y, type, ...rest }) => ({
  id: 'test-uuid',
  startX: startX,
  startY: startY,
  endX: endX,
  endY: endY,
  x: x,
  y: y,
  width: Math.abs(endX - startX),
  height: Math.abs(endY - startY),
  type: type,
  style: {
    fill: '#FFFFFF',
    fillOpacity: '0',
    stroke: '#000000',
    strokeWidth: '1.3',
    strokeMiterlimit: 10,
    strokeDasharray: '0',
  },
  cursor: 'move',
  pointerEvents: 'all',
  display: 'block',
  ...rest,
});

// 模擬要離開頁面，回傳有沒有被擋下來
const isLeaveBlocked = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

// 用指定的網址畫出整個 App
const renderRoute = (url, { user = null, isMobile = false, isAuthPending = false } = {}) => {
  vi.spyOn(rdd, 'isMobile', 'get').mockReturnValue(isMobile);
  vi.mocked(saveSvgAsPng).mockResolvedValueOnce(undefined);

  const store = makeStore();
  if (!isAuthPending) store.dispatch(userActions.authStateChanged(user));

  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const { container } = render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );

  return { container, store, router };
};

// 開舊檔並改名稱，讓畫面上有沒存的變更
const renderWithUnsavedChanges = async () => {
  const { store, router } = renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
  expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

  fireEvent.change(screen.getByRole('textbox', { name: '檔案名稱' }), { target: { value: 'test' } });

  return { store, router };
};

// 畫一個圖形，回傳它的 id
const drawShape = (store) => {
  store.dispatch(chartActions.startDraw(200, 200, SHAPE_TYPE.DECISION));
  const id = store.getState().chart.present.shapes.at(-1).id;
  store.dispatch(chartActions.draw({ x: 260, y: 270 }));
  store.dispatch(chartActions.endDraw({ id }));
  return id;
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
  vi.mocked(getFile).mockResolvedValue({
    ok: true,
    data: {
      title: '測試資料',
      data: [
        generateShape({ startX: 100, startY: 200, endX: 150, endY: 400, x: 100, y: 200, type: SHAPE_TYPE.PROCESS }),
      ],
    },
    error: null,
  });
  vi.mocked(getImg).mockResolvedValue({
    ok: false,
    error: { code: 'storage/unknown', message: 'An unknown error occurred.' },
  });
  vi.mocked(logout).mockResolvedValue({ ok: true, error: null });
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

  it('手機版還在確認登入狀態：先不顯示連結，確認後才顯示', async () => {
    const { store } = renderRoute('/chart', { isMobile: true, isAuthPending: true });
    expect(await screen.findByText('Sorry!')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^回到/ })).not.toBeInTheDocument();

    act(() => {
      store.dispatch(userActions.authStateChanged({ uid: 'abc', email: 'test@example.com' }));
    });

    expect(screen.getByRole('link', { name: '回到檔案列表' })).toHaveAttribute('href', '/files');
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
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('我的檔案');
    expect(screen.getByRole('alert')).toHaveTextContent('檔案不存在');
  });

  it('開舊檔其他錯誤', async () => {
    vi.mocked(getFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'abc@example.com' }, isMobile: false });

    expect(await screen.findByText('測試檔案')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('我的檔案');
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

describe('Chart 關閉或重新整理頁面前提醒', () => {
  it('訪客，畫布是空的', async () => {
    const { store } = renderRoute('/chart');
    expect(await screen.findByRole('textbox', { name: '檔案名稱' })).toHaveValue('');

    expect(store.getState().chart.present.shapes).toHaveLength(0);

    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('訪客，畫布上有圖形', async () => {
    const { store } = renderRoute('/chart');
    expect(await screen.findByRole('textbox', { name: '檔案名稱' })).toHaveValue('');

    act(() => {
      store.dispatch(
        openChart([
          generateShape({ startX: 100, startY: 200, endX: 150, endY: 400, x: 100, y: 200, type: SHAPE_TYPE.PROCESS }),
        ])
      );
    });
    expect(store.getState().chart.present.shapes).toHaveLength(1);

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });

  it('已登入，開舊檔還在讀取 (getFile 一直不回傳)', async () => {
    vi.mocked(getFile).mockReturnValueOnce(new Promise(() => {}));
    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByRole('textbox', { name: '檔案名稱' })).toHaveValue('');

    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('已登入，開舊檔完成，沒有修改', async () => {
    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('已登入，開舊檔後只改名稱', async () => {
    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: '檔案名稱' }), { target: { value: 'test' } });
    expect(screen.getByRole('textbox', { name: '檔案名稱' })).toHaveValue('test');

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });

  it('已登入，開有圖形的舊檔，把圖形全部清掉', async () => {
    const { store } = renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    act(() => {
      store.dispatch(chartActions.setSelection({ selectedId: 'test-uuid', activeHandle: '' }));
      store.dispatch(chartActions.deleteShape());
    });
    expect(store.getState().chart.present.shapes).toHaveLength(0);

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });

  it('已登入，改名稱後存檔成功', async () => {
    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: '檔案名稱' }), { target: { value: 'test' } });
    expect(screen.getByRole('textbox', { name: '檔案名稱' })).toHaveValue('test');

    fireEvent.click(screen.getByRole('button', { name: 'upload' }));

    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('已登入，名稱前後加空白後存檔：saveFile 收到的是 trim 過的名稱', async () => {
    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: '檔案名稱' }), { target: { value: '   test   ' } });

    fireEvent.click(screen.getByRole('button', { name: 'upload' }));
    await waitFor(() =>
      expect(saveFile).toHaveBeenCalledWith('abc', '123', expect.objectContaining({ title: 'test' }))
    );

    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('已登入，改名稱後存檔失敗', async () => {
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: '檔案名稱' }), { target: { value: 'test' } });
    expect(screen.getByRole('textbox', { name: '檔案名稱' })).toHaveValue('test');

    fireEvent.click(screen.getByRole('button', { name: 'upload' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('儲存失敗，請稍後再試');
    });

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });

  it('已登入，進 /chart 新增成功後改名稱', async () => {
    renderRoute('/chart', { user: { uid: 'abc', email: 'test@example.com' } });
    await waitFor(() => expect(saveFile).toHaveBeenCalled());

    fireEvent.change(await screen.findByRole('textbox', { name: '檔案名稱' }), { target: { value: 'test' } });

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });

  it('已登入，新增失敗，畫布是空的', async () => {
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    const { store } = renderRoute('/chart', { user: { uid: 'abc', email: 'test@example.com' } });
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('新增失敗，請稍後按儲存再試一次');
    });
    expect(store.getState().chart.present.shapes).toHaveLength(0);

    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('已登入，新增失敗後畫布上有圖形', async () => {
    vi.mocked(saveFile).mockResolvedValueOnce({
      ok: false,
      error: { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    });

    const { store } = renderRoute('/chart', { user: { uid: 'abc', email: 'test@example.com' } });
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('新增失敗，請稍後按儲存再試一次');
    });

    act(() => {
      store.dispatch(chartActions.startDraw(100, 100, SHAPE_TYPE.DECISION));
      const shapes = store.getState().chart.present.shapes;
      const id = shapes[shapes.length - 1].id;
      store.dispatch(chartActions.draw({ x: 150, y: 200 }));
      store.dispatch(chartActions.endDraw({ id }));
    });

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });

  it('已登入，開舊檔後畫圖形再刪除', async () => {
    const { store } = renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    let shapeId;
    act(() => {
      shapeId = drawShape(store);
    });
    await waitFor(() => expect(isLeaveBlocked()).toBe(true));

    act(() => {
      store.dispatch(chartActions.setSelection({ selectedId: shapeId, activeHandle: '' }));
      store.dispatch(chartActions.deleteShape());
    });
    await waitFor(() => expect(isLeaveBlocked()).toBe(false));
  });

  it('已登入，開舊檔後刪掉原本的圖形，再畫一個', async () => {
    const { store } = renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    act(() => {
      store.dispatch(chartActions.setSelection({ selectedId: 'test-uuid', activeHandle: '' }));
      store.dispatch(chartActions.deleteShape());

      drawShape(store);
    });

    await waitFor(() => expect(isLeaveBlocked()).toBe(true));
  });
});

describe('Chart 在網站內換頁前確認', () => {
  it('有變更時點 Header 的 Files，出現確認框', async () => {
    await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('link', { name: '我的檔案' }));

    expect(screen.getByRole('dialog', { name: /確定要離開嗎/ })).toBeInTheDocument();
  });

  it('確認框按取消，留在 Chart', async () => {
    const { router } = await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('link', { name: '我的檔案' }));
    expect(screen.getByRole('dialog', { name: /確定要離開嗎/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '取消' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.navigation.state).toBe('idle'); // 沒有正在換頁
    expect(router.state.location.pathname).toBe('/chart/123');
  });

  it('確認框點背景，留在 Chart', async () => {
    const { router } = await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('link', { name: '我的檔案' }));
    expect(screen.getByRole('dialog', { name: /確定要離開嗎/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('dialog'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.navigation.state).toBe('idle');
    expect(router.state.location.pathname).toBe('/chart/123');
  });

  it('有變更時按工具列的回到 Files，出現確認框', async () => {
    await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('button', { name: 'back Files' }));

    expect(screen.getByRole('dialog', { name: /確定要離開嗎/ })).toBeInTheDocument();
  });

  it('沒修改時點 Header 的 Files，直接換頁', async () => {
    const { router } = renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: '我的檔案' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/files'));
  });
});

describe('Chart 登出前確認', () => {
  it('有變更時按登出，出現確認框，還沒登出', async () => {
    await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('button', { name: '登出' }));

    expect(screen.getByRole('dialog', { name: /確定要登出嗎/ })).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('確認框按取消，不登出', async () => {
    await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('button', { name: '登出' }));
    expect(screen.getByRole('dialog', { name: /確定要登出嗎/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '取消' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('確認框按確定，登出後不再出現確認框', async () => {
    const { store, router } = await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('button', { name: '登出' }));
    expect(screen.getByRole('dialog', { name: /確定要登出嗎/ })).toBeInTheDocument();

    vi.mocked(logout).mockImplementationOnce(async () => {
      store.dispatch(userActions.authStateChanged(null));
      return { ok: true, error: null };
    });

    fireEvent.click(screen.getByRole('button', { name: '確定' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/chart'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('沒修改時按登出，直接登出', async () => {
    renderRoute('/chart/123', { user: { uid: 'abc', email: 'test@example.com' } });
    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '登出' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
  });

  it('有變更時離開到 Files，再按登出，直接登出', async () => {
    const { router } = await renderWithUnsavedChanges();

    fireEvent.click(screen.getByRole('button', { name: 'back Files' }));
    fireEvent.click(screen.getByRole('button', { name: '確定' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/files'));
    expect(await screen.findByText('測試檔案')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '登出' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
  });
});

describe('Chart 確認登入狀態時的載入畫面', () => {
  it('開舊檔，確認後是已登入：載入畫面顯示到檔案讀取完成', async () => {
    const { store } = renderRoute('/chart/123', { isAuthPending: true });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('資料讀取中，請稍候...'));
    expect(getFile).not.toHaveBeenCalled();

    act(() => {
      store.dispatch(userActions.authStateChanged({ uid: 'abc', email: 'test@example.com' }));
    });

    expect(await screen.findByDisplayValue('測試資料')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('開舊檔，確認後是訪客：載入畫面消失，網址變成 /chart', async () => {
    const { store, router } = renderRoute('/chart/123', { isAuthPending: true });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('資料讀取中，請稍候...'));

    act(() => {
      store.dispatch(userActions.authStateChanged(null));
    });

    await waitFor(() => expect(router.state.location.pathname).toBe('/chart'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
