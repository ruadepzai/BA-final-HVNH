import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyThemeCssVariables } from '@/theme/themeConfig';
import './index.css';
import App from './App';

applyThemeCssVariables();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Không tìm thấy phần tử gốc #root.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
