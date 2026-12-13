import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// הפלט הוא קובץ HTML יחיד שנפתח בלחיצה כפולה, בלי שרת ובלי אינטרנט
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
});
