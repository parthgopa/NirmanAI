import React, { useState, useEffect } from 'react';
import './Layout.css';

const Layout = ({ children }) => {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    // Load theme from localStorage or default to dark
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  return (
    <div className="layout">
      <header className="header">
        <div className="container flex justify-between items-center">
          <div className="logo">
            <h1>NirmanAI ✨</h1>
            <p className="tagline">Generate 3D models from text</p>
          </div>
          
          <nav className="nav">
            <button 
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </nav>
        </div>
      </header>

      <main className="main">
        <div className="container">
          {children}
        </div>
      </main>

      {/* <footer className="footer">
        <div className="container text-center">
          <p>&copy; 2024 NirmanAI. Powered by AI for mechanical domain professionals.</p>
        </div>
      </footer> */}
    </div>
  );
};

export default Layout;
