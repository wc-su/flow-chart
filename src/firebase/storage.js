import { getStorage, uploadBytes, deleteObject, ref, getDownloadURL } from 'firebase/storage';

import { app } from './app';
import { toErrorResult } from './utils';

const storage = getStorage(app);

function getStorageRef(uid, fileId) {
  return ref(storage, `users/${uid}/files/${fileId}`);
}

async function uploadImg(uid, fileId, img) {
  try {
    await uploadBytes(getStorageRef(uid, fileId), img, { contentType: 'image/png' });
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
    await deleteObject(getStorageRef(uid, fileId));
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

export { uploadImg, getImg, deleteImg };
