import { useState, useMemo } from 'react';

import { ToastContext } from './ToastContext';

import './ToastProvider.scss';

import errorIcon from './images/no.png';

const ToastProvider = ({ children }) => {
  const [message, setMessage] = useState('');

  const cachedValue = useMemo(() => {
    function showToast(msg) {
      setMessage(msg);
    }

    function hideToast() {
      setMessage('');
    }
    return { showToast, hideToast };
  }, []);

  return (
    <ToastContext value={cachedValue}>
      {children}
      {/* 給螢幕閱讀器：一直存在，只換文字 */}
      <div role="alert" className="visually-hidden">
        {message}
      </div>
      {/* 給眼睛看：有訊息才出現 */}
      {message && (
        <div className="toast">
          <img className="toast__errorIcon" src={errorIcon} alt="" />
          <p className="toast__msg" aria-hidden="true">
            {message}
          </p>
          <button
            type="button"
            className="toast__closeIcon"
            aria-label="關閉錯誤訊息"
            onClick={cachedValue.hideToast}
          ></button>
        </div>
      )}
    </ToastContext>
  );
};

export default ToastProvider;
