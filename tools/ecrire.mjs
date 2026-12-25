// Écrit un fichier ; réessaie pendant 5 secondes si Windows le verrouille (antivirus, indexation).
import fs from 'node:fs';
export const write = (file, text) => { for (let i = 0; ; i++) try { fs.writeFileSync(file, text); return; } catch (e) { if (i >= 20) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } };
