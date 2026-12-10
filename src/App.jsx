import { RouterProvider } from 'react-router/dom';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import router from './router';
import { watchAuthState } from './firebase/auth';
import { userActions } from './redux/userSlice';

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => dispatch(userActions.authStateChanged(user)));

    return unsubscribe;
  }, [dispatch]);

  return <RouterProvider router={router} />;
}

export default App;
