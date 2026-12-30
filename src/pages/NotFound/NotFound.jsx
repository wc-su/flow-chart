import { Link } from 'react-router';

import './NotFound.scss';

const NotFound = () => {
  return (
    <>
      <title>找不到頁面 | FlowChart</title>
      <main className="notFound">
        <span className="notFound__code">404</span>
        <h1 className="notFound__title">找不到頁面</h1>
        <p className="notFound__message">網址可能輸入錯誤，或頁面已經移除。</p>
        <Link to="/" className="notFound__link">
          回到首頁
        </Link>
      </main>
    </>
  );
};

export default NotFound;
