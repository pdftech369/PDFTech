import { copyFileSync } from 'node:fs';
copyFileSync('dist/index.html','index.html');
console.log('Root page prepared. Serve dist/ or use the root Apache configuration.');
