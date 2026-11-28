import { createRoot } from 'react-dom/client';
import App from './App';
import { getState } from './core/store';
import './styles.css';

if (location.search.includes('debug')) (window as unknown as { __asad: unknown }).__asad = { getState };
createRoot(document.getElementById('root')!).render(<App />);
