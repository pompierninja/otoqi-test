import '@fontsource-variable/dm-sans';
import './shared/styles/tokens.css';
import './shared/styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);
if (rootElement === null) {
  throw new Error(`index.html has no #${ROOT_ELEMENT_ID} element`);
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
