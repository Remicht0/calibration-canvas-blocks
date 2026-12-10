// GSAP et SplitText, depuis npm (le labo les chargeait en scripts classiques).
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);
// projet.js vérifie leur présence sur window, comme dans le labo
window.gsap = gsap;
window.SplitText = SplitText;

export { gsap, SplitText };
