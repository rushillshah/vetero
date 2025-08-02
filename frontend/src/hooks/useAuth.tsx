
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';
import { authApi, clearTokens } from '../services/api';


interface AuthContextType {
  currentUser: User | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<User | null>; 
  signup: (email: string, pass: string, role: UserRole, companyName?: string) => Promise<User | null>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          const { userApi } = await import('../services/api');
          const user = await userApi.getMe();
          setCurrentUser(user);
        } catch (error) {
          console.error('Failed to get current user:', error);
          clearTokens();
        }
      }
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User | null> => {
    setIsLoading(true);
    try {
      const user = await authApi.login(email, password);
      setCurrentUser(user);
      setIsLoading(false);
      return user;
    } catch (error) {
      console.error('Login error:', error);
      setIsLoading(false);
      return null;
    }
  }, []);

  const signup = useCallback(async (email: string, password: string, role: UserRole, companyName?: string): Promise<User | null> => {
    setIsLoading(true);
    try {
      const user = await authApi.signup(email, password, role, companyName);
      setCurrentUser(user);
      setIsLoading(false);
      return user;
    } catch (error: any) {
      console.error('Signup error:', error);
      setIsLoading(false);
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setCurrentUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};