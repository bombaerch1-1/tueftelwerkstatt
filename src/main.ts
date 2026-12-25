import './style.css';
import { App } from './core/app';
import { sfx } from './core/sfx';
import { speech } from './core/speech';
import { store } from './core/store';
import { nav } from './scenes/nav';

sfx.enabled = store.data.sound; speech.enabled = store.data.voice;
const app = new App(document.querySelector('canvas')!);
nav.init(app);
if (location.hash.length > 2) { if (!store.profile) store.create(0, 1); nav.route(location.hash); } else if (store.profile) nav.home(); else nav.profile();
addEventListener('hashchange', () => nav.route(location.hash));
(window as any).__app = app;
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:' && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('./sw.js').catch(() => { /* online weiterspielen */ });
