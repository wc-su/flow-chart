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
const auth = getAuth(app);

async function authWithGoogle() {
  try {
    await signInWithPopup(auth, provider);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function signupWithEmail(email, password) {
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function loginWithEmail(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function logout() {
  try {
    await signOut(auth);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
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
