import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker for installable PWA (auto-updates shell; sensitive Firebase data stays NetworkOnly)
registerSW({
  immediate: true,
  onRegisterError(error) {
    console.error('Service Worker registration error:', error);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
