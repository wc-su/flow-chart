import { getStorage, uploadBytes, deleteObject, ref, getDownloadURL } from 'firebase/storage';

import { app } from './app';
import { toErrorResult } from './utils';

const storage = getStorage(app);

async function uploadImg(imgName, img) {
  try {
    const storageRef = ref(storage, imgName);
    await uploadBytes(storageRef, img, { contentType: 'image/png' });
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function getImg(imgName) {
  try {
    const storageRef = ref(storage, imgName);
    const downloadURL = await getDownloadURL(storageRef);
    return { ok: true, data: { downloadURL }, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

async function deleteImg(imgName) {
  try {
    const storageRef = ref(storage, imgName);
    await deleteObject(storageRef);
    return { ok: true, error: null };
  } catch (error) {
    return toErrorResult(error);
  }
}

export { uploadImg, getImg, deleteImg };
