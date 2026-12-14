import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { WorkspaceProvider } from './context/WorkspaceContext.tsx';

// Register PWA Service Worker with safe periodic updates
registerSW({
  immediate: true,
  onRegisterError(error) {
    console.warn('Service worker registration skipped:', error);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <WorkspaceProvider>
        <App />
      </WorkspaceProvider>
    </ErrorBoundary>
  </StrictMode>
);
