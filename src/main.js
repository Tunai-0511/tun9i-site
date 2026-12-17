import './styles/site.css';
import { initI18n } from './js/i18n.js';
import { initDrawing } from './js/draw.js';
import { initLift } from './js/lift.js';
import { initWindows } from './js/windows.js';
import { initCinema } from './js/cinema.js';
import { initClaw } from './js/claw.js';
import { initBoxes } from './js/boxes.js';

initI18n();
initBoxes();
initDrawing();
initLift();
initWindows();
initCinema();
initClaw();
