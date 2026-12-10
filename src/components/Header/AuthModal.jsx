import { useRef, useState } from 'react';

import './AuthModal.scss';
import Signup from './Signup';
import Login from './Login';
import ForgotPwd from './ForgotPwd';
import { AUTH_VIEWS } from './authViews';

const AuthModal = ({ authView, setAuthView, setIsMenuOpen }) => {
  const clickAction = useRef(false);

  const [formMessage, setFormMessage] = useState({});

  function handleMouseDown() {
    clickAction.current = true;
  }

  function handleMouseUp() {
    if (clickAction.current) {
      clickAction.current = false;
      setAuthView(AUTH_VIEWS.NOT_DISPLAY);
    }
  }

  function changeView(authView) {
    setAuthView(authView);
    setFormMessage({});
  }

  return (
    <div className="authModal" onMouseDown={handleMouseDown} onMouseUp={handleMouseUp}>
      <div className="authModal__container" onMouseDown={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="authModal__closeBtn"
          aria-label="Close"
          onClick={() => setAuthView(AUTH_VIEWS.NOT_DISPLAY)}
        ></button>
        <p className="authModal__msg authModal__msg--success" role="status">
          {formMessage.type === 'success' && formMessage.text}
        </p>
        <p className="authModal__msg authModal__msg--error" role="alert">
          {formMessage.type === 'error' && formMessage.text}
        </p>
        {authView === AUTH_VIEWS.LOGIN && (
          <Login
            setAuthView={setAuthView}
            setFormMessage={setFormMessage}
            setIsMenuOpen={setIsMenuOpen}
            changeView={changeView}
          />
        )}
        {authView === AUTH_VIEWS.SIGNUP && (
          <Signup
            setAuthView={setAuthView}
            setFormMessage={setFormMessage}
            setIsMenuOpen={setIsMenuOpen}
            changeView={changeView}
          />
        )}
        {authView === AUTH_VIEWS.FORGOT_PWD && <ForgotPwd setFormMessage={setFormMessage} changeView={changeView} />}
      </div>
    </div>
  );
};

export default AuthModal;
