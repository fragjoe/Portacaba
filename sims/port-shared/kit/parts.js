// Portline's building kit: the single door through which port-shared gets its geometry helpers and caches.
// Re-exports airport-shared/gse.js (tpl, Parts, mats, rb, cylG, sphere, canvasTex, decalMat, textTex, axle, roller, ...)
// so the port can later swap or fork any helper here without touching its ~40 callers.
export * from '../../airport-shared/gse.js';