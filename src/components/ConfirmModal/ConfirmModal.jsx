import './ConfirmModal.scss';

import warningIcon from './images/warning.png';

const ConfirmModal = ({ message, confirmText, cancelText, onConfirm, onCancel }) => {
  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onCancel();
  }

  return (
    <div
      className="confirmModal"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmModalMsg"
    >
      <div className="confirmModal__container">
        <img className="confirmModal__img" src={warningIcon} alt="" />
        <p id="confirmModalMsg" className="confirmModal__msg">
          {message}
        </p>
        <div className="confirmModal__btnWrap">
          <button type="button" className="confirmModal__btn confirmModal__btn--confirm" onClick={onConfirm}>
            {confirmText}
          </button>
          <button type="button" className="confirmModal__btn confirmModal__btn--cancel" onClick={onCancel} autoFocus>
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
