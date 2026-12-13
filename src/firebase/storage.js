import { getStorage, uploadString, deleteObject, ref, getDownloadURL } from 'firebase/storage';

import { app } from './app';
import { toErrorResult, withTimeout } from './utils';

const storage = getStorage(app);

function getStorageRef(uid, fileId) {
  return ref(storage, `users/${uid}/files/${fileId}`);
}

async function uploadImg(uid, fileId, dataUrl) {
  try {
    const promise = uploadString(getStorageRef(uid, fileId), dataUrl, 'data_url');
    await withTimeout(promise);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function getImg(uid, fileId) {
  try {
    const downloadURL = await getDownloadURL(getStorageRef(uid, fileId));
    return { ok: true, data: { downloadURL }, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function deleteImg(uid, fileId) {
  try {
    const promise = deleteObject(getStorageRef(uid, fileId));
    await withTimeout(promise);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

export { uploadImg, getImg, deleteImg };
