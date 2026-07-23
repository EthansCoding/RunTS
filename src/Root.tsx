// RunTS — minimal application shell.
// This file is intentionally a thin wrapper. The full UI lives in
// src/components/* and is composed by App.tsx. Designers / UI workers
// can rewrite App.tsx freely; this file just ensures the app boots
// and the splash is removed.

import { useEffect } from 'react';
import App from './App.tsx';
import './styles/index.css';

export function Root() {
  useEffect(() => {
    // Remove the pre-mount splash once the React tree is alive.
    const splash = document.getElementById('splash');
    if (splash) {
      splash.style.opacity = '0';
      window.setTimeout(() => splash.remove(), 280);
    }
  }, []);

  return <App />;
}

export default Root;
