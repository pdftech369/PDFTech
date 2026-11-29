import { createIcons, icons } from './icons.js';
import { mountNavigation } from './navigation.js';

mountNavigation();
createIcons({icons,attrs:{'aria-hidden':'true','stroke-width':1.8}});
