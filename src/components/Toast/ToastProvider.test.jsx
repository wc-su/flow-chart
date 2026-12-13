// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import { useToast } from './ToastContext';
import ToastProvider from './ToastProvider';

// 測試用：在 Provider 裡面呼叫 useToast，用按鈕觸發顯示、清掉
const TestButtons = () => {
  const { showToast, hideToast } = useToast();
  return (
    <>
      <button type="button" onClick={() => showToast('第一則')}>
        顯示第一則
      </button>
      <button type="button" onClick={() => showToast('第二則')}>
        顯示第二則
      </button>
      <button type="button" onClick={hideToast}>
        清掉
      </button>
    </>
  );
};

const renderToast = () => {
  render(
    <ToastProvider>
      <TestButtons />
    </ToastProvider>
  );
};

describe('ToastProvider', () => {
  it('一開始沒有訊息', () => {
    renderToast();

    const toast = screen.getByRole('alert');
    expect(toast).toBeEmptyDOMElement();
  });

  it('showToast 後顯示訊息', () => {
    renderToast();

    fireEvent.click(screen.getByRole('button', { name: '顯示第一則' }));

    expect(screen.getByRole('alert')).toHaveTextContent('第一則');
    expect(screen.getByRole('button', { name: '關閉錯誤訊息' })).toBeInTheDocument();
  });

  it('按關閉按鈕後訊息消失', () => {
    renderToast();

    fireEvent.click(screen.getByRole('button', { name: '顯示第一則' }));

    const closeBtn = screen.getByRole('button', { name: '關閉錯誤訊息' });
    fireEvent.click(closeBtn);

    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect(closeBtn).not.toBeInTheDocument();
  });

  it('hideToast 清掉訊息', () => {
    renderToast();

    fireEvent.click(screen.getByRole('button', { name: '顯示第一則' }));
    fireEvent.click(screen.getByRole('button', { name: '清掉' }));

    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect(screen.queryByRole('button', { name: '關閉錯誤訊息' })).not.toBeInTheDocument();
  });

  it('新的訊息會取代舊的', () => {
    renderToast();

    fireEvent.click(screen.getByRole('button', { name: '顯示第一則' }));

    const toast = screen.getByRole('alert');
    expect(toast).toHaveTextContent('第一則');

    fireEvent.click(screen.getByRole('button', { name: '顯示第二則' }));

    expect(toast).not.toHaveTextContent('第一則');
    expect(toast).toHaveTextContent('第二則');
  });

  it('在 Provider 外使用 useToast 會丟出錯誤', () => {
    expect(() => render(<TestButtons />)).toThrow('useToast 必須在 ToastProvider 裡面使用');
  });
});
