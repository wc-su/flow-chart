import { useState } from 'react';

import { AUTH_VIEWS } from './authViews';
import { authWithGoogle, signupWithEmail } from '@/firebase/auth';
import { useLoading } from '@/components/Loading/LoadingContext';

import './AuthForm.scss';

const Signup = ({ setAuthView, setFormMessage, setIsMenuOpen, changeView }) => {
  const { showLoading, hideLoading } = useLoading();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleEmailChange(e) {
    setEmail(e.target.value);
  }
  function handlePasswordChange(e) {
    setPassword(e.target.value);
  }

  async function signUpByGoogle() {
    setFormMessage({});
    const loadingMessage = '請操作跳出視窗進行註冊';
    showLoading(loadingMessage);
    const result = await authWithGoogle();
    if (result.ok) {
      setAuthView(AUTH_VIEWS.NOT_DISPLAY);
      setIsMenuOpen(false);
    } else {
      if (result.error.code !== 'auth/popup-closed-by-user') {
        setFormMessage({ type: 'error', text: result.error.message });
      }
    }
    hideLoading(loadingMessage);
  }

  async function signUpByEmail() {
    setFormMessage({});
    const loadingMessage = '註冊中，請稍候...';
    showLoading(loadingMessage);
    const result = await signupWithEmail(email, password);
    if (result.ok) {
      setAuthView(AUTH_VIEWS.NOT_DISPLAY);
      setIsMenuOpen(false);
    } else {
      setFormMessage({ type: 'error', text: result.error.message });
    }
    hideLoading(loadingMessage);
  }

  return (
    <div className="authForm">
      <input
        className="authForm__input authForm__input--google"
        type="button"
        value="使用 Google 註冊"
        onClick={signUpByGoogle}
      />
      <p className="authForm__info">或</p>
      <input className="authForm__input" type="email" placeholder="信箱" value={email} onChange={handleEmailChange} />
      <input
        className="authForm__input"
        type="password"
        placeholder="密碼"
        value={password}
        onChange={handlePasswordChange}
      />
      <input
        className="authForm__input authForm__input--submit"
        type="button"
        value="註冊帳號"
        onClick={signUpByEmail}
      />
      <p className="authForm__info">
        已經有帳號？{' '}
        <button type="button" className="authForm__textBtn" onClick={() => changeView(AUTH_VIEWS.LOGIN)}>
          登入
        </button>
      </p>
    </div>
  );
};

export default Signup;
