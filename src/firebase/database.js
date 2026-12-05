import { getFirestore, collection, getDocs, getDoc, setDoc, doc, deleteDoc, orderBy, query } from 'firebase/firestore';

import { app } from './app';
import { toErrorResult } from './utils';

const db = getFirestore(app);

function getFilesCollection(uid) {
  return collection(db, 'users', uid, 'files');
}

function getFileDoc(uid, fileId) {
  return doc(getFilesCollection(uid), fileId);
}

function createFileId(uid) {
  const newRef = doc(getFilesCollection(uid));
  return newRef.id;
}

async function getFiles(uid) {
  try {
    const q = query(getFilesCollection(uid), orderBy('updateTime', 'desc'));
    const querySnapshot = await getDocs(q);
    const files = querySnapshot.docs.map((docSnap) => {
      const { title, createTime, updateTime, data } = docSnap.data();
      return { fileId: docSnap.id, title, createTime, updateTime, data };
    });
    return { ok: true, data: files, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function getFile(uid, fileId) {
  try {
    const docSnap = await getDoc(getFileDoc(uid, fileId));

    if (docSnap.exists()) {
      return { ok: true, data: docSnap.data(), error: null };
    }
    return { ok: false, error: { code: 'not-found', message: '檔案找不到' } };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function saveFile(uid, fileId, data) {
  try {
    await setDoc(getFileDoc(uid, fileId), data, { merge: true });
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function deleteFile(uid, fileId) {
  try {
    await deleteDoc(getFileDoc(uid, fileId));
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

export { createFileId, getFiles, getFile, saveFile, deleteFile };
