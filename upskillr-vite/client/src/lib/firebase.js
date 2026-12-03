import { initializeApp } from "firebase/app";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";

const { env } = import.meta;
let storage;

// Created on first upload, so the app runs without Firebase settings.
const getBucket = () =>
  (storage ??= getStorage(
    initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    })
  ));

export const uploadBanner = async (file) => {
  const target = ref(getBucket(), `ai-course/${Date.now()}.jpg`);
  await uploadBytes(target, file);
  return getDownloadURL(target);
};
