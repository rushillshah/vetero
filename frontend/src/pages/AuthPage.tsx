import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { UserRole, Company } from '../types';
import { ROUTES, APP_NAME } from '../constants';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Logo from '../components/common/Logo';
import * as mockDb from '../services/mockDbService';

const AuthPage: React.FC = () => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.MEMBER);
  
  const [existingCompanies, setExistingCompanies] = useState<Company[]>([]);
  const [selectedCompanyValue, setSelectedCompanyValue] = useState<string>(''); 
  const [newCompanyName, setNewCompanyName] = useState<string>(''); 

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, signup, currentUser } = useAuth(); // Added currentUser for redirect if already logged in
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect if user is already logged in
    if (currentUser) {
      navigate(currentUser.role === UserRole.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.MEMBER_DASHBOARD);
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (role === UserRole.ADMIN || !isLoginMode) { 
        const companies = mockDb.getCompanies();
        setExistingCompanies(companies);
    }
  }, [role, isLoginMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isLoginMode && password !== confirmPassword) {
      setError("Passwords don't match.");
      setLoading(false);
      return;
    }

    let companyToSubmit: string | undefined = undefined;
    if (!isLoginMode && role === UserRole.ADMIN) {
      if (selectedCompanyValue === "_NEW_") {
        if (!newCompanyName.trim()) {
          setError("Please enter the new company name.");
          setLoading(false);
          return;
        }
        companyToSubmit = newCompanyName.trim();
      } else if (selectedCompanyValue) {
        companyToSubmit = selectedCompanyValue;
      } else {
        setError("Please select a company or create a new one for the admin role.");
        setLoading(false);
        return;
      }
    }

    try {
      let user;
      if (isLoginMode) {
        user = await login(email, password);
        if (!user) setError('Login failed. Check credentials or ensure password is "password" if you are a newly invited member.');
      } else {
        user = await signup(email, password, role, companyToSubmit);
      }

      if (user) {
        navigate(user.role === UserRole.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.MEMBER_DASHBOARD);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-brand-base via-slate-50 to-blue-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="mb-8 text-center">
          <Link to={ROUTES.LANDING} className="inline-flex items-center space-x-2 group">
            <Logo className="h-10 w-10 text-brand-accent group-hover:opacity-80 transition-opacity" />
            <span className="text-2xl font-bold text-brand-text group-hover:text-brand-accent transition-colors">
              {APP_NAME}
            </span>
          </Link>
        </div>

        <div className="bg-brand-surface p-8 sm:p-10 rounded-xl shadow-2xl border border-slate-200/70">
          <h2 className="mb-8 text-center text-3xl font-bold text-brand-text">
            {isLoginMode ? 'Welcome Back' : 'Create Your Account'}
          </h2>
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && <p className="text-sm text-brand-danger bg-red-500/10 p-3 rounded-lg text-center border border-red-500/20">{error}</p>}
            <Input
              label="Email address"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="bg-white"
            />
            <Input
              label="Password"
              id="password"
              name="password"
              type="password"
              autoComplete={isLoginMode ? "current-password" : "new-password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isLoginMode ? "Enter your password" : "Create a strong password"}
              className="bg-white"
            />
            {!isLoginMode && (
              <>
                <Input
                  label="Confirm Password"
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="bg-white"
                />
                <div className="mb-4">
                  <label htmlFor="role" className="block text-sm font-medium text-brand-text-medium mb-1.5">I am a...</label>
                  <select
                    id="role"
                    name="role"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value as UserRole);
                      if (e.target.value !== UserRole.ADMIN) {
                          setSelectedCompanyValue('');
                          setNewCompanyName('');
                      }
                    }}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-accent/70 focus:border-brand-accent sm:text-base bg-white text-brand-text"
                  >
                    <option value={UserRole.MEMBER}>Team Member (Must be invited)</option>
                    <option value={UserRole.ADMIN}>Team Manager (Admin)</option>
                  </select>
                </div>
                {role === UserRole.ADMIN && (
                  <>
                    <div className="mb-4">
                      <label htmlFor="company-select" className="block text-sm font-medium text-brand-text-medium mb-1.5">Company</label>
                      <select
                        id="company-select"
                        name="company-select"
                        value={selectedCompanyValue}
                        onChange={(e) => {
                          setSelectedCompanyValue(e.target.value);
                          if (e.target.value !== "_NEW_") {
                            setNewCompanyName(''); 
                          }
                        }}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-accent/70 focus:border-brand-accent sm:text-base bg-white text-brand-text"
                        required
                      >
                        <option value="" disabled>Select or create company</option>
                        {existingCompanies.map(comp => (
                          <option key={comp.id} value={comp.name}>{comp.name}</option>
                        ))}
                        <option value="_NEW_">Create new company...</option>
                      </select>
                    </div>

                    {selectedCompanyValue === "_NEW_" && (
                      <Input
                        label="New Company Name"
                        id="new-company-name"
                        name="new-company-name"
                        type="text"
                        required
                        value={newCompanyName}
                        onChange={(e) => setNewCompanyName(e.target.value)}
                        placeholder="Your New Company Inc."
                        className="bg-white"
                      />
                    )}
                  </>
                )}
              </>
            )}

            <div>
              <Button type="submit" className="w-full text-lg py-3" isLoading={loading} variant="primary">
                {isLoginMode ? 'Sign In' : 'Create Account'}
              </Button>
            </div>
          </form>
          <div className="mt-8 text-sm text-center">
            <button
              onClick={() => { setIsLoginMode(!isLoginMode); setError(''); setPassword(''); setConfirmPassword('');}}
              className="font-medium text-brand-accent hover:text-brand-accent-dark transition-colors"
            >
              {isLoginMode ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
