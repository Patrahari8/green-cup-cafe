/**
 * "static": GitHub Pages build — menu + cart + WhatsApp ordering, no Firebase.
 * Anything else: the full Firebase app. Vite inlines this, so the unused
 * branch (and the Firebase SDK) is dropped from the static bundle.
 */
export const IS_STATIC = import.meta.env.VITE_APP_MODE === 'static';
