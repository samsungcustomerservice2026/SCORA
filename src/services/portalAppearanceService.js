import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { softFirestore, withFirestoreRetry } from '../lib/firestoreSafe';
import { defaultAppearance, normalizeAppearance } from '../lib/portalAppearance';
import { uploadPhoto } from './storageService';

/**
 * Stored on the existing public display document so visitors can read it and
 * Display editors can write it without a new rules deploy.
 * One-shot reads only — a live listener on this client trips Firestore ca9/b815.
 */
const SETTINGS_DOC = doc(db, 'samsung_academy_survey', 'records');

export async function loadPortalAppearance() {
  const snap = await softFirestore(
    () => withFirestoreRetry(() => getDoc(SETTINGS_DOC)),
    null,
  );
  if (!snap || !snap.exists()) return defaultAppearance();
  return normalizeAppearance(snap.data()?.portalAppearance);
}

export async function savePortalAppearance(patch, updatedBy = 'admin') {
  const current = normalizeAppearance(patch);
  await setDoc(
    SETTINGS_DOC,
    {
      portalAppearance: {
        ...current,
        updatedAt: new Date().toISOString(),
        updatedBy: String(updatedBy || 'admin').slice(0, 80),
      },
    },
    { merge: true },
  );
  return current;
}

export async function uploadPortalImage(cardKey, file) {
  if (!file) throw new Error('Choose an image first.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Image must be 8 MB or smaller.');
  const type = String(file.type || '');
  if (type && !type.startsWith('image/')) throw new Error('Upload a PNG, JPG, or WebP image.');
  // PQA/ is the Storage folder this project already allows for images.
  const url = await uploadPhoto(file, 'PQA', `portal-${cardKey}`);
  if (!url) throw new Error('Upload did not return a link.');
  return url;
}
