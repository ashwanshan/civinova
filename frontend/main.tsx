import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootEl = document.getElementById('root');

if (rootEl) {
  try {
    const root = createRoot(rootEl);
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (err: any) {
    console.error('Fatal initialization error:', err);
    rootEl.innerHTML = `
      <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; padding: 24px;">
        <div style="max-width: 440px; width: 100%; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; text-align: center; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.06);">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-weight: bold; font-size: 22px;">!</div>
          <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 8px;">Interface Loading Error</h2>
          <p style="font-size: 13px; color: #475569; margin-bottom: 20px; line-height: 1.5;">${(err && err.message) ? err.message : 'An unexpected startup issue prevented interface initialization.'}</p>
          <button onclick="window.location.reload(true)" style="background: #006837; color: white; border: none; padding: 10px 22px; font-weight: 700; font-size: 13px; border-radius: 10px; cursor: pointer;">Reload Application</button>
        </div>
      </div>
    `;
  }
}

