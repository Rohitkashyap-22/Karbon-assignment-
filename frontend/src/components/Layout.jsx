import React from 'react';
import { Link, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <header className="layout-header">
        <Link to="/" className="layout-brand">SplitMint</Link>
        <nav className="layout-nav">
          <Link to="/">Dashboard</Link>
          <span className="layout-user">{user?.name}</span>
          <button type="button" className="layout-logout" onClick={handleLogout}>Log out</button>
        </nav>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
