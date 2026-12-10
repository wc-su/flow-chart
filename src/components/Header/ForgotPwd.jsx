import { useState } from 'react';

import { resetPassword } from '@/firebase/auth';
import { useLoading } from '@/components/Loading/LoadingContext';
import { AUTH_VIEWS } from './authViews';

import './AuthForm.scss';

const ForgotPwd = ({ setFormMessage, changeView }) => {
  const { showLoading, hideLoading } = useLoading();

  const [email, setEmail] = useState('');

  function handleEmailChange(e) {
    setEmail(e.target.value);
  }

  async function sendResetPwdEmail() {
    setFormMessage({});
    const loadingMessage = '作業處理中，請稍候...';
    showLoading(loadingMessage);
    const result = await resetPassword(email);
    if (result.ok) {
      setFormMessage({ type: 'success', text: '重設密碼的信已寄出\n如果沒收到，請確認信箱是否正確' });
    } else {
      setFormMessage({ type: 'error', text: result.error.message });
    }
    hideLoading(loadingMessage);
  }

  return (
    <div className="authForm">
      <p>Enter your email to reset password</p>
      <input className="authForm__input" type="email" placeholder="Email" value={email} onChange={handleEmailChange} />
      <input
        className="authForm__input authForm__input--submit"
        type="button"
        value="Reset password"
        onClick={sendResetPwdEmail}
      />
      <button type="button" className="authForm__textBtn" onClick={() => changeView(AUTH_VIEWS.LOGIN)}>
        Cancel
      </button>
    </div>
  );
};

export default ForgotPwd;
