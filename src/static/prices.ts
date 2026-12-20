// Second entry of /preise/ only: its stylesheet, kept apart from main.ts so the legal pages do not load it. CSS only:
// in production scripts/prerender.mjs drops the empty module's <script>.
import '../styles/sections/prices.css';
