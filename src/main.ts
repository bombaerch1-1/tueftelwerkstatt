import './style.css';
import { App } from './core/app';
import { sfx } from './core/sfx';
import { speech } from './core/speech';
import { store } from './core/store';
import { nav } from './scenes/nav';

sfx.enabled = store.data.sound; speech.enabled = store.data.voice;
const app = new App(document.querySelector('canvas')!);
nav.init(app);
if (/^#\/[lwf]\//.test(location.hash)) { if (!store.profile) store.create(0, 1); nav.route(location.hash); } else if (store.profile) nav.home(); else nav.profile();
let mine = false; addEventListener('popstate', (e) => { mine = nav.popped(e.state); setTimeout(() => { mine = false; }, 50); });
addEventListener('hashchange', () => { if (!mine) nav.route(location.hash); });
(window as any).__app = app;
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('./sw.js').catch(() => { /* online weiterspielen */ });
