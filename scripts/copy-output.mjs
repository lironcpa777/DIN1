import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('docs', { recursive: true });
copyFileSync('dist/index.html', 'docs/index.html'); // GitHub Pages
copyFileSync('dist/index.html', 'מעגלי הורשה.html'); // לפתיחה בלחיצה כפולה
