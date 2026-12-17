/**
 * Employee signup/login — Firebase Authentication ONLY.
 * Staff identity = GSPN + engineer code (bound once) + staffRole.
 * No SHA-256 Firestore password fallback. No localStorage as auth proof.
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, limit, where, writeBatch } from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  CONSULTANT_FIRESTORE,
  EMPLOYEE_STATUS,
  EMPLOYEE_PRODUCT_LINE,
  EMPLOYEE_STAFF_ROLE,
  staffRoleRequiresEngineerCode,
} from '../lib/consultants/constants';
import { createEmptyEmployeeProfile } from '../lib/consultants/schema';

const { employees: EMPLOYEES, employeeIndex: INDEX, progress: PROGRESS } = CONSULTANT_FIRESTORE;

/** TCS roster collections used to validate engineer / front-desk codes. */
const ROSTER_BY_ROLE = Object.freeze({
  [EMPLOYEE_STAFF_ROLE.ENGINEER]: {
    [EMPLOYEE_PRODUCT_LINE.MX]: ['engineers'],
    [EMPLOYEE_PRODUCT_LINE.CE]: ['tcs_da_engineers', 'tcs_vd_engineers'],
  },
  [EMPLOYEE_STAFF_ROLE.FRONT_DESK]: {
    [EMPLOYEE_PRODUCT_LINE.MX]: ['tcs_mx_receptionists'],
    [EMPLOYEE_PRODUCT_LINE.CE]: ['tcs_mx_receptionists'],
  },
});

let persistenceReady = false;

async function ensurePersistence() {
  if (persistenceReady || typeof window === 'undefined') return;
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    /* ignore */
  }
  persistenceReady = true;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeGspn(gspnId) {
  return String(gspnId || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function normalizeEngineerCode(code) {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
}

function normalizeStaffRole(role) {
  const r = String(role || '').trim().toLowerCase();
  return Object.values(EMPLOYEE_STAFF_ROLE).includes(r) ? r : '';
}

function indexKeyForEmail(email) {
  return `email_${normalizeEmail(email)}`;
}

function indexKeyForGspn(gspnId) {
  return `gspn_${normalizeGspn(gspnId)}`;
}

function indexKeyForCode(engineerCode) {
  return `code_${normalizeEngineerCode(engineerCode)}`;
}

function mapAuthError(err) {
  const code = String(err?.code || '');
  if (code === 'auth/configuration-not-found' || code === 'auth/operation-not-allowed') {
    return new Error(
      'Firebase Authentication is not enabled. Enable Email/Password in Firebase Console → Authentication.',
    );
  }
  if (code === 'auth/email-already-in-use') return new Error('This email is already registered. Please log in.');
  if (code === 'auth/invalid-email') return new Error('Enter a valid email address.');
  if (code === 'auth/weak-password') return new Error('Password must be at least 6 characters.');
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return new Error('Incorrect GSPN/email/engineer code or password.');
  }
  return new Error(err?.message || 'Authentication failed');
}

function rosterCodeCandidates(row) {
  return [row?.code, row?.engineerCode, row?.gspnId, row?.sbaId]
    .map((v) => normalizeEngineerCode(v))
    .filter(Boolean);
}

/**
 * Look up a TCS roster row by engineer/receptionist code for the chosen role + product line.
 * @returns {{ found: boolean, collection?: string, id?: string, name?: string, code?: string }}
 */
export async function lookupRosterByCode({ engineerCode, staffRole, productLine } = {}) {
  const code = normalizeEngineerCode(engineerCode);
  const role = normalizeStaffRole(staffRole);
  const line = Object.values(EMPLOYEE_PRODUCT_LINE).includes(productLine)
    ? productLine
    : EMPLOYEE_PRODUCT_LINE.MX;

  if (!code) return { found: false };
  if (!role) throw new Error('Select a role: Engineer or Front desk.');

  const collections = ROSTER_BY_ROLE[role]?.[line] || [];
  for (const collectionName of collections) {
    const snap = await getDocs(collection(db, collectionName));
    for (const d of snap.docs) {
      const data = d.data() || {};
      if (data.hidden) continue;
      if (rosterCodeCandidates(data).includes(code)) {
        return {
          found: true,
          collection: collectionName,
          id: d.id,
          name: String(data.name || data.displayName || '').trim(),
          code,
        };
      }
    }
  }
  return { found: false, code };
}

/**
 * Public index lookup — used during signup to block duplicates before Auth create.
 * @returns {{ emailTaken: boolean, gspnTaken: boolean, codeTaken: boolean, email?: string, gspnId?: string, engineerCode?: string }}
 */
export async function checkEmployeeAvailability({ email, gspnId, engineerCode } = {}) {
  const em = normalizeEmail(email);
  const gspn = normalizeGspn(gspnId);
  const code = normalizeEngineerCode(engineerCode);
  const result = {
    emailTaken: false,
    gspnTaken: false,
    codeTaken: false,
    email: em || undefined,
    gspnId: gspn || undefined,
    engineerCode: code || undefined,
  };

  const reads = [];
  if (gspn) {
    reads.push(
      getDoc(doc(db, INDEX, indexKeyForGspn(gspn)))
        .then((snap) => {
          if (snap.exists()) result.gspnTaken = true;
        })
        .catch((err) => {
          if (!/permission|insufficient/i.test(String(err?.message || err?.code || ''))) throw err;
        }),
    );
  }
  if (em) {
    reads.push(
      getDoc(doc(db, INDEX, indexKeyForEmail(em)))
        .then((snap) => {
          if (snap.exists()) result.emailTaken = true;
        })
        .catch((err) => {
          if (!/permission|insufficient/i.test(String(err?.message || err?.code || ''))) throw err;
        }),
    );
  }
  if (code) {
    reads.push(
      getDoc(doc(db, INDEX, indexKeyForCode(code)))
        .then((snap) => {
          if (snap.exists()) result.codeTaken = true;
        })
        .catch((err) => {
          if (!/permission|insufficient/i.test(String(err?.message || err?.code || ''))) throw err;
        }),
    );
  }
  await Promise.all(reads);
  return result;
}

export async function getEmployeeProfile(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, EMPLOYEES, uid));
  if (!snap.exists()) return null;
  const data = snap.data() || {};
  const { passwordHash, passwordSalt, ...safe } = data;
  return { uid: snap.id, ...safe };
}

/** True when a logged-in employee still needs the one-time code bind. */
export function employeeNeedsCodeLink(profile) {
  if (!profile?.uid) return false;
  const role = normalizeStaffRole(profile.staffRole);
  if (!role) return true;
  if (!staffRoleRequiresEngineerCode(role)) return false;
  return !normalizeEngineerCode(profile.engineerCode);
}

/**
 * Resolve loginId → Auth email.
 * Accepts email, GSPN, or bound engineer code.
 */
export async function resolveEmailFromLoginId(loginId) {
  const raw = String(loginId || '').trim();
  if (!raw) return '';
  if (raw.includes('@')) return normalizeEmail(raw);

  const gspn = normalizeGspn(raw);
  const gspnSnap = await getDoc(doc(db, INDEX, indexKeyForGspn(gspn)));
  if (gspnSnap.exists() && gspnSnap.data()?.email) return normalizeEmail(gspnSnap.data().email);

  const code = normalizeEngineerCode(raw);
  const codeSnap = await getDoc(doc(db, INDEX, indexKeyForCode(code)));
  if (codeSnap.exists() && codeSnap.data()?.email) return normalizeEmail(codeSnap.data().email);

  throw new Error('Account not found. Use your email or GSPN — engineers can also use their engineer code. Or sign up first.');
}

async function writeProfileIndexes(profile) {
  const { passwordHash, passwordSalt, ...safe } = profile;
  await setDoc(doc(db, EMPLOYEES, profile.uid), safe, { merge: true });
  await setDoc(doc(db, INDEX, indexKeyForGspn(profile.gspnId)), {
    uid: profile.uid,
    email: profile.email,
    gspnId: profile.gspnId,
    engineerCode: profile.engineerCode || '',
  });
  await setDoc(doc(db, INDEX, indexKeyForEmail(profile.email)), {
    uid: profile.uid,
    email: profile.email,
    gspnId: profile.gspnId,
    engineerCode: profile.engineerCode || '',
  });
  if (profile.engineerCode) {
    await setDoc(doc(db, INDEX, indexKeyForCode(profile.engineerCode)), {
      uid: profile.uid,
      email: profile.email,
      gspnId: profile.gspnId,
      engineerCode: profile.engineerCode,
    });
  }
}

async function assertStaffBindable({ engineerCode, staffRole, productLine, excludeUid } = {}) {
  const role = normalizeStaffRole(staffRole);
  if (!role) throw new Error('Select a role: Engineer or Front desk.');
  if (!staffRoleRequiresEngineerCode(role)) {
    return { code: '', role, roster: { found: false, name: '', collection: '', id: '' } };
  }

  const code = normalizeEngineerCode(engineerCode);
  if (!code) throw new Error('Engineer code is required.');

  const avail = await checkEmployeeAvailability({ engineerCode: code });
  if (avail.codeTaken) {
    const snap = await getDoc(doc(db, INDEX, indexKeyForCode(code)));
    const ownerUid = snap.exists() ? snap.data()?.uid : null;
    if (!excludeUid || ownerUid !== excludeUid) {
      throw new Error('This engineer code is already linked to another account.');
    }
  }

  const roster = await lookupRosterByCode({ engineerCode: code, staffRole: role, productLine });
  if (!roster.found) {
    throw new Error(
      role === EMPLOYEE_STAFF_ROLE.FRONT_DESK
        ? 'Engineer code not found on the front desk roster. Check the code with your lead.'
        : 'Engineer code not found on the TCS roster. Check the code with your lead.',
    );
  }
  return { code, role, roster };
}

export async function signUpEmployee({
  email,
  gspnId,
  phone,
  password,
  confirmPassword,
  displayName,
  productLine,
  staffRole,
  engineerCode,
}) {
  await ensurePersistence();
  const em = normalizeEmail(email);
  const gspn = normalizeGspn(gspnId);
  if (!em || !gspn || !password) throw new Error('Email, GSPN, and password are required.');
  if (confirmPassword != null && String(confirmPassword) !== String(password)) {
    throw new Error('Passwords do not match.');
  }

  const line = Object.values(EMPLOYEE_PRODUCT_LINE).includes(productLine)
    ? productLine
    : EMPLOYEE_PRODUCT_LINE.MX;

  let bind;
  try {
    bind = await assertStaffBindable({ engineerCode, staffRole, productLine: line });
  } catch (err) {
    if (/permission|insufficient/i.test(String(err?.message || err?.code || ''))) {
      throw new Error(
        'Missing or insufficient permissions. Publish updated firestore.rules (employee_index public get + self create).',
      );
    }
    throw err;
  }

  try {
    const avail = await checkEmployeeAvailability({
      email: em,
      gspnId: gspn,
      engineerCode: bind.code,
    });
    if (avail.gspnTaken) throw new Error('This GSPN account is already registered. Please log in.');
    if (avail.emailTaken) throw new Error('This email is already registered. Please log in.');
    if (bind.code && avail.codeTaken) throw new Error('This engineer code is already linked to another account.');
  } catch (err) {
    if (/already registered|already linked/i.test(String(err?.message || ''))) throw err;
    if (!/permission|insufficient/i.test(String(err?.message || err?.code || ''))) throw mapAuthError(err);
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, em, password);
    const name = String(displayName || bind.roster?.name || '').trim();
    if (name) {
      try {
        await updateProfile(cred.user, { displayName: name });
      } catch {
        /* ignore */
      }
    }
    const profile = {
      ...createEmptyEmployeeProfile({
        uid: cred.user.uid,
        email: em,
        gspnId: gspn,
        phone: String(phone || '').trim(),
        displayName: name,
        productLine: line,
        staffRole: bind.role,
        engineerCode: bind.code,
      }),
      status: EMPLOYEE_STATUS.ACTIVE,
      createdAt: new Date().toISOString(),
      authProvider: 'firebase',
      rosterCollection: bind.roster?.collection || '',
      rosterDocId: bind.roster?.id || '',
    };
    delete profile.passwordHash;
    delete profile.passwordSalt;
    await writeProfileIndexes(profile);
    return { user: cred.user, profile };
  } catch (err) {
    if (/permission|insufficient/i.test(String(err?.message || err?.code || ''))) {
      throw new Error(
        'Missing or insufficient permissions. Publish updated firestore.rules (employee_index public get + self create).',
      );
    }
    throw mapAuthError(err);
  }
}

/**
 * One-time bind for legacy accounts that signed up before engineer code was required.
 */
export async function linkEmployeeEngineerCode({ staffRole, engineerCode, productLine } = {}) {
  await ensurePersistence();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in first, then link your engineer code.');

  const existing = await getEmployeeProfile(uid);
  if (!existing) throw new Error('Employee profile missing. Contact an administrator.');
  if (!employeeNeedsCodeLink(existing)) {
    return existing;
  }

  const line =
    Object.values(EMPLOYEE_PRODUCT_LINE).includes(productLine || existing.productLine)
      ? productLine || existing.productLine
      : EMPLOYEE_PRODUCT_LINE.MX;

  const bind = await assertStaffBindable({
    engineerCode,
    staffRole,
    productLine: line,
    excludeUid: uid,
  });

  const patch = {
    staffRole: bind.role,
    engineerCode: bind.code,
    productLine: line,
    rosterCollection: bind.roster?.collection || '',
    rosterDocId: bind.roster?.id || '',
    updatedAt: new Date().toISOString(),
  };
  if (!existing.displayName && bind.roster?.name) {
    patch.displayName = bind.roster.name;
  }

  await updateDoc(doc(db, EMPLOYEES, uid), patch);
  const profile = { ...existing, ...patch };
  await writeProfileIndexes(profile);
  return getEmployeeProfile(uid);
}

export async function signInEmployee({ loginId, password }) {
  await ensurePersistence();
  const email = await resolveEmailFromLoginId(loginId);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getEmployeeProfile(cred.user.uid);
    if (!profile) {
      await signOut(auth);
      throw new Error('Employee profile missing. Contact an administrator.');
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('employeeSession_v1');
      } catch {
        /* ignore */
      }
    }
    return { user: cred.user, profile };
  } catch (err) {
    throw mapAuthError(err);
  }
}

export async function signOutEmployee() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('employeeSession_v1');
    } catch {
      /* ignore */
    }
  }
  await signOut(auth);
}

export function subscribeEmployeeAuth(callback) {
  void ensurePersistence();
  let cancelled = false;
  const unsub = onAuthStateChanged(auth, (user) => {
    // Defer so Firebase's possible sync first callback never setStates during subscribe/mount.
    queueMicrotask(async () => {
      if (cancelled) return;
      if (!user) {
        callback({ user: null, profile: null });
        return;
      }
      try {
        const profile = await getEmployeeProfile(user.uid);
        if (cancelled) return;
        callback({ user, profile });
      } catch (err) {
        if (cancelled) return;
        callback({ user, profile: null, error: err });
      }
    });
  });
  return () => {
    cancelled = true;
    unsub();
  };
}

/** Admin password reset must go through Firebase Auth Admin SDK API — client cannot set hashes. */
export async function adminResetEmployeePassword(uid, newPassword) {
  if (!uid || !newPassword) throw new Error('uid and newPassword required');
  const { authJson } = await import('../lib/auth/clientAuth');
  return authJson('/api/admin/employees/reset-password', { uid, newPassword });
}

/** Admin delete: Auth user + Firestore profile, indexes, and progress (Admin SDK). */
export async function adminDeleteEmployee(uid) {
  if (!uid) throw new Error('uid required');
  const { authJson } = await import('../lib/auth/clientAuth');
  try {
    return await authJson('/api/admin/employees/delete', { uid });
  } catch (err) {
    if (err?.code === 'admin_not_configured' || /Admin SDK required/i.test(String(err?.message || ''))) {
      const result = await deleteEmployeeFirestoreClient(uid);
      return {
        ...result,
        authDeleted: false,
        warning:
          'Profile removed from Firestore. Auth login may still exist until FIREBASE_SERVICE_ACCOUNT_JSON is set.',
      };
    }
    throw err;
  }
}

/**
 * Client-side employee purge (no Admin SDK). Removes profile, indexes, progress.
 * Does not delete Firebase Auth credentials.
 */
export async function deleteEmployeeFirestoreClient(uid) {
  if (!uid) throw new Error('uid required');
  const profile = await getEmployeeProfile(uid);
  const email = normalizeEmail(profile?.email);
  const gspnId = normalizeGspn(profile?.gspnId);
  const engineerCode = normalizeEngineerCode(profile?.engineerCode);

  const progressSnap = await getDocs(query(collection(db, PROGRESS), where('uid', '==', uid)));
  const refs = progressSnap.docs.map((d) => d.ref);
  refs.push(doc(db, EMPLOYEES, uid));

  if (gspnId) {
    const gRef = doc(db, INDEX, indexKeyForGspn(gspnId));
    const gSnap = await getDoc(gRef);
    if (gSnap.exists() && gSnap.data()?.uid === uid) refs.push(gRef);
  }
  if (email) {
    const eRef = doc(db, INDEX, indexKeyForEmail(email));
    const eSnap = await getDoc(eRef);
    if (eSnap.exists() && eSnap.data()?.uid === uid) refs.push(eRef);
  }
  if (engineerCode) {
    const cRef = doc(db, INDEX, indexKeyForCode(engineerCode));
    const cSnap = await getDoc(cRef);
    if (cSnap.exists() && cSnap.data()?.uid === uid) refs.push(cRef);
  }

  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  return { ok: true, uid, email, gspnId, engineerCode, authDeleted: false };
}

export async function listEmployees({ max = 200 } = {}) {
  const snap = await getDocs(query(collection(db, EMPLOYEES), limit(Math.min(500, max))));
  return snap.docs.map((d) => {
    const data = d.data() || {};
    const { passwordHash, passwordSalt, ...safe } = data;
    return { uid: d.id, ...safe };
  });
}

export async function setEmployeeStatus(uid, status) {
  if (!uid) throw new Error('uid required');
  await updateDoc(doc(db, EMPLOYEES, uid), {
    status,
    updatedAt: new Date().toISOString(),
  });
  return getEmployeeProfile(uid);
}

export async function adminSetEmployeeProductLine(uid, productLine) {
  if (!uid) throw new Error('uid required');
  await updateDoc(doc(db, EMPLOYEES, uid), {
    productLine,
    updatedAt: new Date().toISOString(),
  });
  return getEmployeeProfile(uid);
}

export async function updateEmployeeProfileFields(uid, patch) {
  if (!uid || auth.currentUser?.uid !== uid) {
    throw new Error('You can only update your own profile.');
  }
  const allowed = ['displayName', 'phone', 'productLine'];
  const clean = {};
  for (const k of allowed) {
    if (patch[k] != null) clean[k] = patch[k];
  }
  await updateDoc(doc(db, EMPLOYEES, uid), { ...clean, updatedAt: new Date().toISOString() });
  return getEmployeeProfile(uid);
}
