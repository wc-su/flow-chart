import RootLayout from '@/layouts/RootLayout';
import Home from '@/pages/Home/Home';
import NotFound from '@/pages/NotFound/NotFound';
import RootErrorBoundary from '@/components/RootErrorBoundary';

const routes = [
  {
    path: '/',
    ErrorBoundary: RootErrorBoundary,
    Component: RootLayout,
    HydrateFallback: () => null,
    children: [
      {
        index: true,
        Component: Home,
      },
      {
        path: 'files',
        lazy: async () => {
          const mod = await import('@/pages/Files/Files');
          return { Component: mod.default };
        },
      },
      {
        path: 'chart/:chartId?',
        lazy: async () => {
          const mod = await import('@/pages/Chart/Chart');
          return { Component: mod.default };
        },
      },
      {
        path: '*',
        Component: NotFound,
      },
    ],
  },
];

export default routes;
