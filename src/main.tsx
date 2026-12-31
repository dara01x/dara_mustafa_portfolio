import { createRoot, hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'

const root = document.getElementById("root")!;
const app = <BrowserRouter><App /></BrowserRouter>;
// On the site every page comes complete with its HTML (scripts/pages.mjs), which only has to come alive.
if (root.dataset.path === location.pathname) hydrateRoot(root, app);
else {
  root.replaceChildren();
  // At once: after a reload the browser goes back to where the visitor was, and for that the page must already be there.
  flushSync(() => createRoot(root).render(app));
}
