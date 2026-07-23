import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './Root';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './styles/index.css';

// Avoid theme flash by restoring theme before React paints.
const stored = (() => {
  try {
    return window.localStorage.getItem('runts-theme');
  } catch {
    return null;
  }
})();
const initialTheme =
  stored && ['one-dark', 'github-light', 'dracula', 'nord', 'solarized', 'monokai'].includes(stored)
    ? stored
    : 'one-dark';
document.documentElement.setAttribute('data-theme', initialTheme);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
