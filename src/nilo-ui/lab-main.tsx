import { createRoot } from 'react-dom/client';
import '../index.css';
import { DesignLab } from './DesignLab';
if (import.meta.env.DEV) {
  const root = document.getElementById('root');
  if (root) createRoot(root).render(<DesignLab />);
}
