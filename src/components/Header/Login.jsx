import { useState } from 'react';

import { authWithGoogle, loginWithEmail } from '@/firebase/auth';
import { useLoading } from '@/components/Loading/LoadingContext';
import { AUTH_VIEWS } from './authViews';

import './AuthForm.scss';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'DqOMc4GjYt8ui03u';

const Login = ({ setAuthView, setFormMessage, setIsMenuOpen, changeView }) => {
  const { showLoading, hideLoading } = useLoading();

  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);

  function handleEmailChange(e) {
    setEmail(e.target.value);
  }

  function handlePasswordChange(e) {
    setPassword(e.target.value);
  }

  async function loginByGoogle() {
    setFormMessage({});
    const loadingMessage = '請操作跳出視窗進行登入';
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

  async function loginByEmail() {
    setFormMessage({});
    const loadingMessage = '登入中，請稍候...';
    showLoading(loadingMessage);
    const result = await loginWithEmail(email, password);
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
        value="使用 Google 登入"
        onClick={loginByGoogle}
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
      <p className="authForm__info">已填入測試帳號，可以直接登入</p>
      <input className="authForm__input authForm__input--submit" type="button" value="登入" onClick={loginByEmail} />
      <button type="button" className="authForm__textBtn" onClick={() => changeView(AUTH_VIEWS.FORGOT_PWD)}>
        忘記密碼？
      </button>
      <p className="authForm__info">
        還沒有帳號？{' '}
        <button type="button" className="authForm__textBtn" onClick={() => changeView(AUTH_VIEWS.SIGNUP)}>
          註冊
        </button>
      </p>
    </div>
  );
};

export default Login;
