import { useState, useRef, useEffect, useEffectEvent } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useParams, useNavigate } from 'react-router';
import { isMobile } from 'react-device-detect';
import { saveSvgAsPng, svgAsPngUri } from 'save-svg-as-png';
import { flushSync } from 'react-dom';

import { USER_STATUS } from '@/redux/userSlice';
import { openChart, selectShapes } from '@/redux/chartSlice';
import { createFileId, getFile, saveFile } from '@/firebase/database';
import { uploadImg } from '@/firebase/storage';
import { useLoading } from '@/components/Loading/LoadingContext';
import CanvasToolBar from './components/CanvasToolBar/CanvasToolBar';
import Canvas from './components/Canvas/Canvas';
import ToolProvider from './components/Tool/ToolProvider';

import './Chart.scss';

const MIN_ZOOM = 50;
const MAX_ZOOM = 300;
const ZOOM_STEP = 10;

const Chart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { chartId } = useParams();

  const { showLoading, hideLoading } = useLoading();

  const canvasRef = useRef(null);
  // 建立的 fileId
  const createdFileIdRef = useRef('');
  // 是否正在新增檔案
  const isAddingFileRef = useRef(false);
  // 是否正在儲存檔案
  const isSavingFileRef = useRef(false);
  // 元件是否已被移除 (離開頁面)，新增完成後用來判斷要不要跳頁
  const isUnmountedRef = useRef(false);

  const [zoom, setZoom] = useState(100);
  const [title, setTitle] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const { status, user } = useSelector((state) => state.user);
  const isLoggedIn = status === USER_STATUS.LOGGED_IN;
  const uid = user?.uid;

  const shapes = useSelector(selectShapes);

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
    if (isSavingFileRef.current) return;
    isSavingFileRef.current = true;

    const loadingMessage = '資料儲存中，請稍候...';
    showLoading(loadingMessage);

    // 存檔
    const today = new Date();
    const result = await saveFile(uid, chartId, {
      title,
      data: shapes,
      updateTime: today.getTime(),
    });
    if (!result.ok) {
      // TODO: 失敗，是否要顯示錯誤訊息？
      hideLoading(loadingMessage);
      isSavingFileRef.current = false;
      return;
    }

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
    saveSvgAsPng(canvasRef.current, title ? title : '未命名', options).finally(() => setIsExporting(false));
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
    const fileId = createFileId(uid);
    createdFileIdRef.current = fileId;

    // 存檔
    const today = new Date();
    const result = await saveFile(uid, fileId, {
      title,
      data: shapes,
      createTime: today.getTime(),
      updateTime: today.getTime(),
    });
    if (!result.ok) {
      // TODO: 失敗，是否要顯示錯誤訊息？
      isAddingFileRef.current = false;
      hideLoading(loadingMessage);
      return;
    }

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
    if (status !== USER_STATUS.LOGGED_IN || isMobile) return;

    let ignore = false;
    const loadingMessage = '資料讀取中，請稍候...';

    async function loadFile() {
      showLoading(loadingMessage);
      const result = await getFile(uid, chartId);
      if (ignore) return; // 已經換檔案或離開頁面，不用這次的結果
      if (result.ok) {
        setTitle(result.data.title);
        dispatch(openChart(result.data.data));
      } else {
        navigate('/files', { replace: true });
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
  }, [status, uid, chartId, showLoading, hideLoading, dispatch, navigate]);

  useEffect(() => {
    if (status !== USER_STATUS.GUEST) return;

    function resetChart() {
      dispatch(openChart([]));
      setTitle('');
      navigate('/chart', { replace: true });
    }

    if (chartId) {
      resetChart();
    }
  }, [chartId, status, dispatch, navigate]);

  return (
    <main className="chart">
      {isMobile ? (
        <div className="chart-prompt">
          <div className="chart-prompt__container">
            <p className="chart-prompt__title">Sorry!</p>
            <p className="chart-prompt__message">手機及平板尚不支援該功能，請改於電腦上操作，謝謝。</p>
            <Link to={isLoggedIn ? '/files' : '/'} className="chart-prompt__link">
              {isLoggedIn ? '回到檔案列表' : '回到首頁'}
            </Link>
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
  );
};

export default Chart;
