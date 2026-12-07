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

export const MAX_BANNER_BYTES = 5 * 1024 * 1024;

// A random name can't be guessed from someone else's cover link, so uploads never overwrite each other.
// The Storage rules must enforce the same type and size limits; this check only gives a quick error.
export const uploadBanner = async (file) => {
  if (!["image/jpeg", "image/png"].includes(file.type)) throw new Error("Please upload a JPG or PNG image.");
  if (file.size > MAX_BANNER_BYTES) throw new Error("Please upload an image under 5 MB.");
  const ext = file.type === "image/png" ? "png" : "jpg";
  const target = ref(getBucket(), `ai-course/${crypto.randomUUID()}.${ext}`);
  await uploadBytes(target, file, { contentType: file.type });
  return getDownloadURL(target);
};
