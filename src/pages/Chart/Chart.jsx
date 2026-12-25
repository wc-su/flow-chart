import { useState, useRef, useEffect, useEffectEvent } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useParams, useNavigate, useBlocker, NavigationType } from 'react-router';
import { isMobile } from 'react-device-detect';
import { saveSvgAsPng, svgAsPngUri } from 'save-svg-as-png';
import { flushSync } from 'react-dom';

import { USER_STATUS } from '@/redux/userSlice';
import { openChart, selectShapes } from '@/redux/chartSlice';
import { createFileId, getFile, saveFile } from '@/firebase/database';
import { uploadImg } from '@/firebase/storage';
import { useLoading } from '@/components/Loading/LoadingContext';
import { useToast } from '@/components/Toast/ToastContext';
import { useUnsavedChanges } from '@/components/UnsavedChanges/UnsavedChangesContext';
import CanvasToolBar from './components/CanvasToolBar/CanvasToolBar';
import Canvas from './components/Canvas/Canvas';
import ToolProvider from './components/Tool/ToolProvider';
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal';

import './Chart.scss';

const MIN_ZOOM = 50;
const MAX_ZOOM = 300;
const ZOOM_STEP = 10;

// 陣列不同，但裡面的圖形都是同一個時，也算沒有修改 (例如畫了圖形又刪除)
function hasSameShapes(a, b) {
  return a.length === b.length && a.every((shape, i) => shape === b[i]);
}

const Chart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { chartId } = useParams();

  const { showLoading, hideLoading } = useLoading();
  const { showToast, hideToast } = useToast();
  const { setHasUnsavedChanges } = useUnsavedChanges();

  const canvasRef = useRef(null);
  // 建立的 fileId
  const createdFileIdRef = useRef('');
  // 是否正在新增檔案
  const isAddingFileRef = useRef(false);
  // 是否正在儲存檔案
  const isSavingFileRef = useRef(false);
  // 元件是否已被移除 (離開頁面)，新增完成後用來判斷要不要跳頁
  const isUnmountedRef = useRef(false);
  // 紀錄新增失敗的 fileId，重試時沿用：Firebase 逾時的寫入可能之後才完成，用同一個 id 才不會多出重複的檔案
  const failedFileIdRef = useRef(null);

  const [zoom, setZoom] = useState(100);
  const [title, setTitle] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [savedData, setSavedData] = useState(null);

  const { status, user } = useSelector((state) => state.user);
  const isLoggedIn = status === USER_STATUS.LOGGED_IN;
  const uid = user?.uid;

  const shapes = useSelector(selectShapes);

  const trimmedTitle = title.trim();
  const displayTitle = trimmedTitle || '未命名';

  const hasUnsavedChanges = !(isLoggedIn && savedData
    ? trimmedTitle === savedData.title && hasSameShapes(shapes, savedData.shapes)
    : shapes.length === 0);

  // Chart 裡程式執行的跳頁都有用 { replace: true }，不需要擋；使用者操作的跳頁不要用 replace，否則會漏擋
  const blocker = useBlocker(({ historyAction }) => hasUnsavedChanges && historyAction !== NavigationType.Replace);

  async function uploadThumbnail(fileId) {
    // 先讓 DOM 拿掉選取框再複製；不用 flushSync 的話，React 會在複製之後才更新
    flushSync(() => setIsExporting(true));
    let dataUrl;
    try {
      // 產生縮圖
      dataUrl = await svgAsPngUri(canvasRef.current, { scale: 100 / zoom });
    } catch (error) {
      console.error(error);
    } finally {
      setIsExporting(false);
    }
    if (dataUrl) {
      // 上傳縮圖
      // 上傳失敗不處理：內容已存好，下次存檔會更新縮圖
      await uploadImg(uid, fileId, dataUrl);
    }
  }

  async function handleUpload() {
    if (!chartId) {
      hideToast();
      addNewFile();
      return;
    }

    if (isSavingFileRef.current) return;
    isSavingFileRef.current = true;

    const loadingMessage = '資料儲存中，請稍候...';
    showLoading(loadingMessage);
    hideToast();

    // 存檔
    const today = new Date();
    const result = await saveFile(uid, chartId, {
      title: trimmedTitle,
      data: shapes,
      updateTime: today.getTime(),
    });
    if (!result.ok) {
      console.error(result);
      if (result.error.code === 'timeout') {
        showToast('儲存還沒完成，請確認網路連線後再儲存一次');
      } else {
        showToast('儲存失敗，請稍後再試');
      }
      hideLoading(loadingMessage);
      isSavingFileRef.current = false;
      return;
    }
    setSavedData({ title: trimmedTitle, shapes });

    await uploadThumbnail(chartId);

    isSavingFileRef.current = false;
    hideLoading(loadingMessage);
  }

  function handleExport(format) {
    setIsExporting(true);
    const options = { scale: 100 / zoom };
    if (format === 'jpg') {
      options.encoderType = 'image/jpeg';
      options.encoderOptions = 1;
      options.backgroundColor = '#fff';
    }
    saveSvgAsPng(canvasRef.current, displayTitle, options).finally(() => setIsExporting(false));
  }

  function handleZoomIn() {
    setZoom((prev) => Math.min(prev + ZOOM_STEP, MAX_ZOOM));
  }
  function handleZoomOut() {
    setZoom((prev) => Math.max(prev - ZOOM_STEP, MIN_ZOOM));
  }

  // 呼叫的 uploadThumbnail 用了 flushSync 後，測試發現 set-state-in-effect 規則不會追蹤這個函式
  // 第一個 await 之前的程式會在 effect 執行當下同步執行，不能呼叫 setState，要設定狀態要放在 await saveFile 之後
  // Loading 訊息可以，因為它表示請求開始，必須一開始就顯示
  async function addNewFile() {
    if (isAddingFileRef.current) return;
    isAddingFileRef.current = true;

    const loadingMessage = '建立檔案中，請稍候...';
    showLoading(loadingMessage);

    // 產生檔案 id
    const fileId = failedFileIdRef.current ?? createFileId(uid);
    createdFileIdRef.current = fileId;

    // 存檔
    const today = new Date();
    const result = await saveFile(uid, fileId, {
      title: trimmedTitle,
      data: shapes,
      createTime: today.getTime(),
      updateTime: today.getTime(),
    });
    if (!result.ok) {
      console.error(result);
      failedFileIdRef.current = fileId;
      if (result.error.code === 'timeout') {
        showToast('新增還沒完成，請確認網路連線後按儲存再試一次');
      } else {
        showToast('新增失敗，請稍後按儲存再試一次');
      }
      isAddingFileRef.current = false;
      hideLoading(loadingMessage);
      return;
    }
    setSavedData({ title: trimmedTitle, shapes });
    failedFileIdRef.current = null;

    await uploadThumbnail(fileId);

    isAddingFileRef.current = false;
    // 跳頁
    if (!isUnmountedRef.current) {
      navigate(`/chart/${fileId}`, { replace: true });
    }
    hideLoading(loadingMessage);
  }

  const onNeedNewFile = useEffectEvent(() => {
    addNewFile(); // 執行當下讀到的都是最新的值
  });

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      // 離開頁面不會自動清掉存在 Redux 的圖形，等到之後進頁面才清除的話，會先看見上一份檔案
      dispatch(openChart([]));
    };
  }, [dispatch]);

  useEffect(() => {
    if (isMobile) return;

    const loadingMessage = '資料讀取中，請稍候...';

    // 在確認登入狀態時顯示載入畫面，擋住畫面，避免操作：
    // 這時舊檔還沒讀取，如果先畫了圖形，讀取完成後畫布會換成舊檔的內容，剛畫的圖形會不見
    if (status === USER_STATUS.UNKNOWN && chartId) {
      showLoading(loadingMessage);
      return () => hideLoading(loadingMessage);
    }

    if (status !== USER_STATUS.LOGGED_IN) return;

    let ignore = false;
    async function loadFile() {
      showLoading(loadingMessage);
      const result = await getFile(uid, chartId);
      if (ignore) return; // 已經換檔案或離開頁面，不用這次的結果
      if (result.ok) {
        setTitle(result.data.title);
        dispatch(openChart(result.data.data));
        setSavedData({ title: result.data.title, shapes: result.data.data });
      } else {
        console.error(result);
        navigate('/files', { replace: true });
        if (result.error.code === 'not-found') {
          showToast('檔案不存在');
        } else {
          showToast('開啟檔案失敗，請稍後再試');
        }
      }
      hideLoading(loadingMessage);
    }

    if (chartId) {
      if (chartId !== createdFileIdRef.current) {
        loadFile();
      }
    } else {
      onNeedNewFile();
    }

    return () => {
      ignore = true;
      hideLoading(loadingMessage);
    };
  }, [status, uid, chartId, showLoading, hideLoading, showToast, hideToast, dispatch, navigate]);

  useEffect(() => {
    if (status !== USER_STATUS.GUEST) return;

    function resetChart() {
      dispatch(openChart([]));
      setTitle('');
      setSavedData(null);
      navigate('/chart', { replace: true });
    }

    if (chartId) {
      resetChart();
    }
  }, [chartId, status, dispatch, navigate]);

  useEffect(() => {
    function handleBeforeUnload(e) {
      e.preventDefault();
    }

    if (hasUnsavedChanges) {
      window.addEventListener('beforeunload', handleBeforeUnload);
    }
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  useEffect(() => {
    setHasUnsavedChanges(hasUnsavedChanges);
    return () => setHasUnsavedChanges(false);
  }, [hasUnsavedChanges, setHasUnsavedChanges]);

  return (
    <>
      <title>{`${displayTitle} | FlowChart`}</title>
      <main className="chart">
        <h1 className="visually-hidden">{displayTitle}</h1>
        {isMobile ? (
          <div className="chart-prompt">
            <div className="chart-prompt__container">
              <p className="chart-prompt__title">Sorry!</p>
              <p className="chart-prompt__message">手機及平板尚不支援該功能，請改於電腦上操作，謝謝。</p>
              <div className="chart-prompt__action">
                {status !== USER_STATUS.UNKNOWN && (
                  <Link to={isLoggedIn ? '/files' : '/'} className="chart-prompt__link">
                    {isLoggedIn ? '回到檔案列表' : '回到首頁'}
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <ToolProvider>
            <CanvasToolBar
              zoom={zoom}
              canZoomIn={zoom < MAX_ZOOM}
              canZoomOut={zoom > MIN_ZOOM}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              title={title}
              onTitleChange={setTitle}
              onUpload={handleUpload}
              onExport={handleExport}
            />
            <div className="chart__main">
              <Canvas canvasRef={canvasRef} zoom={zoom} isExporting={isExporting} />
            </div>
          </ToolProvider>
        )}
      </main>
      {blocker.state === 'blocked' && (
        <ConfirmModal
          message={'還有沒存的變更，\n確定要離開嗎？'}
          confirmText="確定"
          cancelText="取消"
          onConfirm={() => blocker.proceed()}
          onCancel={() => blocker.reset()}
        ></ConfirmModal>
      )}
    </>
  );
};

export default Chart;
