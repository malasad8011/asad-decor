import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the build works from any folder, a ZIP, or inside an APK (Capacitor)
export default defineConfig({ base: './', plugins: [react()] });
