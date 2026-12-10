// Единая библиотека контурных значков для навигации и учебных модулей.
const paths = {
 home:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 book:'<path d="M3 4c4-1 6 0 9 2 3-2 6-3 9-2v15c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 terminal:'<rect x="2" y="3.5" width="20" height="17" rx="3"/><path d="M2.5 8h19M6 12l3 2.5L6 17m7 0h4"/>',
 chart:'<path d="M4 3v17h17M8 15v-4m5 4V6m5 9V9"/>',
 shield:'<path d="m12 2 8.5 3.5V12c0 4.5-3.4 7.7-8.5 10-5.1-2.3-8.5-5.5-8.5-10V5.5z"/><path d="m8 12 3 3 5-6"/>',
 mail:'<rect x="2.5" y="6" width="19" height="14" rx="3"/><path d="m3.5 8 8.5 6 8.5-6M4 18l4-4m12 4-4-4"/>',
 lock:'<circle cx="7.5" cy="11" r="4.5"/><path d="M12 11h9v4h-3v-2h-3v-2"/><circle cx="6.5" cy="11" r=".7" fill="currentColor"/>',
 link:'<rect x="2.5" y="3.5" width="19" height="15" rx="2.5"/><path d="M3 8h18M6 6h1m6 5 1 10 2.5-3 3.5-1z"/>',
 chat:'<path d="M6 3.5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-6 4v-4a3 3 0 0 1-2-3v-8a3 3 0 0 1 3-3Z"/><path d="M12 7v4m0 3h.01"/>',
 cipher:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v2m9 7h-2m-7 9v-2m-9-7h2m4.5 2.5 4-5"/>',
 final:'<rect x="4.5" y="4.5" width="15" height="17" rx="2.5"/><rect x="9" y="2.5" width="6" height="4" rx="1" fill="var(--card)"/><path d="m8 13 3 3 5-6"/>',
 trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 2v5m-5 2h10"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',chevron:'<path d="m9 6 6 6-6 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 activity:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',folder:'<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>'
};
export function icon(name,size=20) {
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name]||''}</svg>`;
}
