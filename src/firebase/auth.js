import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';

import { app } from './app';
import { toErrorResult } from './utils';

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
const auth = getAuth(app);

const authErrorMessages = Object.freeze({
  'auth/popup-closed-by-user': '使用者關閉跳出視窗',
  'auth/missing-email': '信箱未輸入，請確認',
  'auth/missing-password': '密碼未輸入，請確認',
  'auth/invalid-email': '信箱不符合規定，請調整',
  'auth/weak-password': '密碼強度太低，請調整',
  'auth/email-already-in-use': '信箱已被註冊，請使用其他信箱',
  'auth/invalid-credential': '帳號、密碼錯誤，請確認',
  'auth/popup-blocked': '瀏覽器封鎖了彈出視窗，請允許後再重試',
  'auth/too-many-requests': '短時間內嘗試太多次，請稍後再試',
  'auth/network-request-failed': '網路斷線，請確認',
});

function authErrorResult(error) {
  return toErrorResult(error, authErrorMessages);
}

async function authWithGoogle() {
  try {
    await signInWithPopup(auth, provider);
    return { ok: true, error: null };
  } catch (error) {
    return authErrorResult(error);
  }
}

async function signupWithEmail(email, password) {
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    return { ok: true, error: null };
  } catch (error) {
    return authErrorResult(error);
  }
}

async function loginWithEmail(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, error: null };
  } catch (error) {
    return authErrorResult(error);
  }
}

async function logout() {
  try {
    await signOut(auth);
    return { ok: true, error: null };
  } catch (error) {
    return authErrorResult(error);
  }
}

async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true, error: null };
  } catch (error) {
    return authErrorResult(error);
  }
}

function watchAuthState(callback) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      const { uid, email } = user;
      callback({ uid, email });
    } else {
      callback(null);
    }
  });
}

export { authWithGoogle, signupWithEmail, loginWithEmail, logout, resetPassword, watchAuthState };
