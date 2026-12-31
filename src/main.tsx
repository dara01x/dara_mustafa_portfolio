import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import App from './App.tsx'
import './index.css'

const root = createRoot(document.getElementById("root")!);
// At once: after a reload the browser goes back to where the visitor was, and for that the page must already be there.
flushSync(() => root.render(<App />));
