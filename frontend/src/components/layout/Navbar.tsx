import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { APP_NAME, ROUTES } from '../../constants';
import Button from '../common/Button';
import Logo from '../common/Logo'; // Import the new Logo component
import { UserRole } from '../../types';

const Navbar: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LANDING);
  };

  return (
    <nav className="bg-brand-surface text-brand-text shadow-lg fixed w-full z-50 top-0 border-b border-slate-200/60">
      <div className="container mx-auto px-4 sm:px-6 py-3 flex justify-between items-center">
        <Link to={ROUTES.LANDING} className="flex items-center space-x-2 group">
          <Logo className="h-8 w-8 text-brand-accent group-hover:opacity-80 transition-opacity" />
          <span className="text-xl font-bold text-brand-text group-hover:text-brand-accent transition-colors">
            {APP_NAME}
          </span>
        </Link>
        <div className="space-x-2 sm:space-x-3">
          {!currentUser ? (
            <>
              <Link to={ROUTES.AUTH}>
                <Button variant="ghost" size="sm" className="text-brand-text-medium hover:text-brand-accent hover:bg-brand-accent/10 transition-all">
                  Sign In
                </Button>
              </Link>
              <Link to={ROUTES.AUTH}> {/* Assuming sign up is also on AuthPage */}
                 <Button variant="primary" size="sm" className="bg-brand-accent hover:bg-brand-accent-hover text-white shadow-sm hover:shadow-md transition-all">
                  Get Started
                </Button>
              </Link>
            </>
          ) : (
            <>
              {currentUser.role === UserRole.ADMIN && (
                <Link to={ROUTES.ADMIN_DASHBOARD}>
                  <Button variant="ghost" size="sm" className="text-brand-text-medium hover:text-brand-accent hover:bg-brand-accent/10 transition-all">Admin</Button>
                </Link>
              )}
              {currentUser.role === UserRole.MEMBER && (
                <Link to={ROUTES.MEMBER_DASHBOARD}>
                  <Button variant="ghost" size="sm" className="text-brand-text-medium hover:text-brand-accent hover:bg-brand-accent/10 transition-all">Dashboard</Button>
                </Link>
              )}
              <Button onClick={handleLogout} variant="ghost" size="sm" className="text-brand-text-medium hover:text-brand-danger hover:bg-red-500/10 transition-all px-3">
                Logout <span className="hidden sm:inline">({currentUser.email.split('@')[0]})</span>
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;