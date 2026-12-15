import { Navigate, type RouteObject } from 'react-router';
import { LoginPage } from '../features/auth/components/LoginPage';
import { TransportsPage } from '../features/transports/components/TransportsPage';
import { App } from './App';
import { AppPath } from './app.constants';
import { HomePage } from './HomePage';
import { RequireNoSession } from './RequireNoSession';
import { RequireSession } from './RequireSession';

const ANY_PATH = '*';

export const appRoutes: RouteObject[] = [
  {
    element: <App />,
    children: [
      {
        element: <RequireNoSession />,
        children: [{ path: AppPath.Login, element: <LoginPage /> }],
      },
      {
        element: <RequireSession />,
        children: [
          { path: AppPath.Home, element: <HomePage /> },
          { path: AppPath.Transports, element: <TransportsPage /> },
        ],
      },
      { path: ANY_PATH, element: <Navigate to={AppPath.Home} replace /> },
    ],
  },
];
