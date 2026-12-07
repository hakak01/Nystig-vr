// Eye loupe geometry (pure, no browser). SPEC §4: zoom ×2–×6.
// ×N = N times life size on the headset panel: each half of the panel (one eye) is HALF_W wide,
// so it shows a patch of face HALF_W / N wide. The browser inset shows the same patch.
export const ZOOMS = [2, 3, 4, 5, 6];
export const PANEL = { w: 0.30, h: 0.10 };   // m, headset panel (display choice)
export const HALF_W = PANEL.w / 2;
export const CAM_DIST = 0.25;                // m, loupe camera in front of each eye (display choice)

// Patch of face shown per eye at zoom z, in metres.
export const field = (z) => ({ w: HALF_W / z, h: PANEL.h / z });

// Vertical field of view (degrees) of a camera CAM_DIST in front of the eye that shows that patch.
export const fovDeg = (z) => (2 * Math.atan(field(z).h / 2 / CAM_DIST) * 180) / Math.PI;

export const nextZoom = (z) => ZOOMS[(ZOOMS.indexOf(z) + 1) % ZOOMS.length];
