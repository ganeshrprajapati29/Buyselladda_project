// Default store link (can be changed in Admin > Settings > General > Android app link)
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.buyselladda.app&hl=en_IN';
export const playStoreUrl = (settings) => settings?.appLinks?.android || PLAY_STORE_URL;
