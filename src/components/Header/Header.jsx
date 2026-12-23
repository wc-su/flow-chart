import clsx from 'clsx';
import { Link, NavLink, useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import { useState } from 'react';

import { USER_STATUS } from '@/redux/userSlice';
import { logout } from '@/firebase/auth';
import { useLoading } from '@/components/Loading/LoadingContext';
import { useToast } from '@/components/Toast/ToastContext';
import { useUnsavedChanges } from '@/components/UnsavedChanges/UnsavedChangesContext';
import AuthModal from './AuthModal';
import { AUTH_VIEWS } from './authViews';
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal';

import './Header.scss';

import menuIcon from './images/menu.png';
import closeIcon from './images/close.png';

const Header = () => {
  const location = useLocation();

  const { showLoading, hideLoading } = useLoading();
  const { showToast, hideToast } = useToast();
  const { hasUnsavedChanges } = useUnsavedChanges();

  const { status } = useSelector((state) => state.user);

  const [authView, setAuthView] = useState(AUTH_VIEWS.NOT_DISPLAY);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  function handleLogoutClick() {
    if (hasUnsavedChanges) {
      setIsLogoutModalOpen(true);
    } else {
      handleLogout();
    }
  }

  async function handleLogout() {
    const loadingMessage = '登出中，請稍候...';
    showLoading(loadingMessage);
    hideToast();
    const result = await logout();
    if (result.ok) {
      setAuthView(AUTH_VIEWS.NOT_DISPLAY);
      setIsMenuOpen(false);
    } else {
      console.error(result);
      showToast('登出失敗，請稍後再試');
    }
    hideLoading(loadingMessage);
  }

  function handleLogin() {
    setAuthView(AUTH_VIEWS.LOGIN);
  }

  function handleSignup() {
    setAuthView(AUTH_VIEWS.SIGNUP);
  }

  return (
    <header className="header">
      <div className="header__container">
        <Link
          to="/"
          className={clsx('header-logo', location.pathname === '/' && 'header-logo--animated')}
          aria-label="FlowChart"
        >
          {'FlowChart'.split('').map((char, i) => (
            <span
              key={i}
              className={clsx('header-logo__letter', i < 4 && 'header-logo__letter--dark')}
              style={{ '--i': i }}
            >
              {char}
            </span>
          ))}
        </Link>
        <button type="button" className="header__menuBtn" onClick={() => setIsMenuOpen(true)}>
          <img className="header__menuIcon" src={menuIcon} alt="Open menu"></img>
        </button>
        <div className={clsx('header-menu', isMenuOpen && 'header-menu--open')}>
          <button type="button" className="header-menu__closeBtn" onClick={() => setIsMenuOpen(false)}>
            <img className="header-menu__closeIcon" src={closeIcon} alt="Close menu"></img>
          </button>
          <ul className="header-menu__list">
            {status === USER_STATUS.UNKNOWN && <li className="header-menu__placeholder"></li>}
            {status === USER_STATUS.LOGGED_IN && (
              <>
                <li className="header-menu__item">
                  <NavLink to="/files" className="header-menu__action" onClick={() => setIsMenuOpen(false)}>
                    Files
                  </NavLink>
                </li>
                <li className="header-menu__item">
                  <button type="button" className="header-menu__action" onClick={handleLogoutClick}>
                    Log Out
                  </button>
                </li>
              </>
            )}
            {status === USER_STATUS.GUEST && (
              <>
                <li className="header-menu__item">
                  <button type="button" className="header-menu__action" onClick={handleLogin}>
                    Log In
                  </button>
                </li>
                <li className="header-menu__item">
                  <button type="button" className="header-menu__action" onClick={handleSignup}>
                    Sign Up
                  </button>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
      {authView !== AUTH_VIEWS.NOT_DISPLAY && (
        <AuthModal authView={authView} setAuthView={setAuthView} setIsMenuOpen={setIsMenuOpen} />
      )}
      {isLogoutModalOpen && (
        <ConfirmModal
          message={'還有沒存的變更，\n確定要登出嗎？'}
          confirmText="確定"
          cancelText="取消"
          onConfirm={() => {
            setIsLogoutModalOpen(false);
            handleLogout();
          }}
          onCancel={() => setIsLogoutModalOpen(false)}
        ></ConfirmModal>
      )}
    </header>
  );
};

export default Header;
