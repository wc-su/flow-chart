import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router';
import { isMobile } from 'react-device-detect';

import { useLoading } from '@/components/Loading/LoadingContext';
import { useToast } from '@/components/Toast/ToastContext';
import { getFiles, deleteFile } from '@/firebase/database';
import { deleteImg } from '@/firebase/storage';
import { USER_STATUS } from '@/redux/userSlice';
import FileItem from './components/FileItem';

import './Files.scss';

const Files = () => {
  const { status, user } = useSelector((state) => state.user);
  const uid = user?.uid;
  const email = user?.email;

  const [files, setFiles] = useState(null);
  const { showLoading, hideLoading } = useLoading();
  const { showToast, hideToast } = useToast();

  const navigate = useNavigate();

  async function handleDeleteFile(fileId) {
    const loadingMessage = '刪除中，請稍候...';
    showLoading(loadingMessage);
    hideToast();
    const dbResult = await deleteFile(uid, fileId);
    if (dbResult.ok) {
      const result = await deleteImg(uid, fileId); // 失敗不特別處理
      if (!result.ok) console.error(result);
      setFiles((preData) => {
        return preData.filter((item) => item.fileId !== fileId);
      });
    } else {
      console.error(dbResult);
      if (dbResult.error.code === 'timeout') {
        showToast('刪除失敗，請確認網路連線後再試');
      } else {
        showToast('刪除失敗，請稍後再試');
      }
    }
    hideLoading(loadingMessage);
  }

  useEffect(() => {
    let ignore = false;
    const loadingMessage = '載入中，請稍候...';

    async function getFilesFromDB() {
      const result = await getFiles(uid);
      if (ignore) return;
      if (result.ok) {
        setFiles(result.data);
      } else {
        console.error(result);
        showToast('載入失敗，請稍後再試');
      }
      hideLoading(loadingMessage);
    }

    if (status === USER_STATUS.UNKNOWN) {
      showLoading(loadingMessage);
    } else if (status === USER_STATUS.LOGGED_IN) {
      showLoading(loadingMessage);
      getFilesFromDB();
    } else if (status === USER_STATUS.GUEST) {
      navigate('/');
      hideLoading(loadingMessage);
    }

    return () => {
      ignore = true;
      hideLoading(loadingMessage);
    };
  }, [status, uid, navigate, showLoading, hideLoading, showToast, hideToast]);

  return (
    <>
      <title>我的檔案 | FlowChart</title>
      <div className="files">
        <div className="files__banner">
          <div className="files__bannerWrap">
            <h1 className="files__title">Files</h1>
            <p className="files__userEmail">{status === USER_STATUS.LOGGED_IN && email}</p>
          </div>
        </div>
        {isMobile && status === USER_STATUS.LOGGED_IN && files?.length === 0 && (
          <p className="files__nodata">檔案沒有資料</p>
        )}
        <div className="files__content">
          {!isMobile && (
            <Link to="/chart" className="files__itemAdd" aria-label="新增檔案">
              <span className="files__itemAddImg" aria-hidden="true"></span>
            </Link>
          )}
          {status === USER_STATUS.LOGGED_IN &&
            files?.map((item) => {
              return <FileItem key={item.fileId} uid={uid} item={item} onDelete={handleDeleteFile} />;
            })}
        </div>
      </div>
    </>
  );
};

export default Files;
