import { Outlet, useMatch } from 'react-router';
import clsx from 'clsx';

import Header from '@/components/Header/Header';
import LoadingProvider from '@/components/Loading/LoadingProvider';
import ToastProvider from '@/components/Toast/ToastProvider';
import UnsavedChangesProvider from '@/components/UnsavedChanges/UnsavedChangesProvider';

import './RootLayout.scss';

const RootLayout = () => {
  const isChartPage = !!useMatch('chart/:chartId?');

  return (
    <LoadingProvider>
      <ToastProvider>
        <UnsavedChangesProvider>
          <div className={clsx('rootLayout', isChartPage && 'rootLayout--fixedHeight')}>
            <Header />
            <Outlet />
          </div>
        </UnsavedChangesProvider>
      </ToastProvider>
    </LoadingProvider>
  );
};

export default RootLayout;
