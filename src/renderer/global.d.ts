import type { WebtorizeAPI } from '../preload/index';

declare global {
  interface Window {
    webtorize: WebtorizeAPI;
  }
}
