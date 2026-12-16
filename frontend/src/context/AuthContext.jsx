import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setStats(data.stats);
    } catch (_err) {
      setUser(null);
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    localStorage.removeItem('campus_event_token');
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password, expectedRole) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, loginRole: expectedRole }),
    });
    if (expectedRole && data.user.role !== expectedRole) {
      throw new Error(`Use the ${data.user.role} login option for this account.`);
    }
    setUser(data.user);
    setStats(data.stats);
    return data.user;
  };

  const registerStudent = async (payload) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  };

  const updateProfile = async (payload) => {
    const data = await apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    setStats(data.stats);
    return data.user;
  };

  const changePassword = async (payload) => {
    const data = await apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data;
  };

  const logout = async () => {
    try {
      return await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setStats(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        loading,
        login,
        registerStudent,
        updateProfile,
        changePassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
