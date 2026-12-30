import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import clsx from 'clsx';

import { getImg } from '@/firebase/storage';
import { formatDateTime } from '@/utils/date';

import iconDelete from '../images/delete.png';
import iconYes from '../images/yes.png';
import iconNo from '../images/no.png';

import './FileItem.scss';

const IMG_STATUS = Object.freeze({
  LOADING: 'LOADING',
  SUCCESS: 'SUCCESS',
  FAIL: 'FAIL',
});

const FileItem = ({ uid, item, onDelete }) => {
  const [imgUrl, setImgUrl] = useState(null);
  const [imgStatus, setImgStatus] = useState(IMG_STATUS.LOADING);
  const [modalMsg, setModalMsg] = useState('');

  const { fileId, title, createTime, updateTime } = item;

  function openModal() {
    setModalMsg('確認要刪除檔案?');
  }

  function closeModal(e) {
    if (e.target === e.currentTarget) setModalMsg('');
  }

  async function handleModalAns(deleteFlag) {
    if (deleteFlag) {
      await onDelete(fileId);
    }
    setModalMsg('');
  }

  useEffect(() => {
    let ignore = false;

    async function getImgUrl() {
      const result = await getImg(uid, fileId);
      if (ignore) return;
      if (result.ok) {
        setImgUrl(result.data.downloadURL); // 只拿到網址，圖片還沒下載，狀態維持 LOADING
      } else {
        setImgStatus(IMG_STATUS.FAIL);
      }
    }

    getImgUrl();

    return () => {
      ignore = true;
    };
  }, [uid, fileId]);

  const displayTitle = title || '未命名';

  return (
    <>
      <div className="fileItem">
        <div className="fileItem__imgWrap">
          {imgUrl && imgStatus !== IMG_STATUS.FAIL && (
            <img
              className={clsx('fileItem__img', imgStatus === IMG_STATUS.SUCCESS && 'fileItem__img--loaded')}
              loading="lazy"
              src={imgUrl}
              alt={`${displayTitle} 的預覽圖`}
              onLoad={() => setImgStatus(IMG_STATUS.SUCCESS)}
              onError={() => setImgStatus(IMG_STATUS.FAIL)}
            />
          )}
          {imgStatus !== IMG_STATUS.SUCCESS && (
            <p
              className={clsx(
                'fileItem__imgText',
                imgStatus === IMG_STATUS.LOADING && 'fileItem__imgText--loading',
                imgStatus === IMG_STATUS.FAIL && 'fileItem__imgText--fail'
              )}
            >
              {imgStatus === IMG_STATUS.LOADING && '圖片讀取中...'}
              {imgStatus === IMG_STATUS.FAIL && '無預覽圖'}
            </p>
          )}
        </div>
        <div className="fileItem__container">
          <div className="fileItem__info">
            <Link to={`/chart/${fileId}`} className="fileItem__link">
              <p className="fileItem__title">{displayTitle}</p>
            </Link>
            <p className="fileItem__time">建立時間：{formatDateTime(createTime)}</p>
            <p className="fileItem__time">修改時間：{formatDateTime(updateTime)}</p>
          </div>
          <button type="button" className="fileItem__btn" onClick={openModal}>
            <img className="fileItem__btnImg" src={iconDelete} alt={`刪除流程圖 ${displayTitle}`} />
          </button>
        </div>
      </div>
      {modalMsg && (
        <div className="fileItem-modal" onClick={closeModal}>
          <div className="fileItem-modal__container">
            <div className="fileItem-modal__msg">{modalMsg}</div>
            <div className="fileItem-modal__btn">
              <button type="button" onClick={() => handleModalAns(true)}>
                <img className="fileItem-modal__btnImg" src={iconYes} alt="確認刪除"></img>
              </button>
              <button type="button" onClick={() => handleModalAns(false)}>
                <img className="fileItem-modal__btnImg" src={iconNo} alt="取消"></img>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FileItem;
