'use client';

import { useEffect, useState } from 'react';
import {
  getEmployeeProfile,
  subscribeEmployeeAuth,
  signOutEmployee,
} from '../services/employeeAuthService';

/**
 * Firebase Auth session for Samsung employees (GSPN + engineer code).
 */
export function useEmployeeAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const unsub = subscribeEmployeeAuth(({ user: u, profile: p, error: err }) => {
      if (!alive) return;
      setUser(u || null);
      setProfile(p || null);
      setError(err || '');
      setLoading(false);
    });
    return () => {
      alive = false;
      try {
        unsub();
      } catch {
        /* ignore */
      }
    };
  }, []);

  async function refreshProfile() {
    if (!user?.uid) return null;
    try {
      const p = await getEmployeeProfile(user.uid);
      setProfile(p);
      return p;
    } catch (err) {
      setError(err?.message || 'Could not refresh profile');
      return null;
    }
  }

  async function logout() {
    await signOutEmployee();
    setUser(null);
    setProfile(null);
  }

  return {
    user,
    profile,
    loading,
    error,
    isLoggedIn: !!user && !!profile,
    refreshProfile,
    logout,
  };
}
