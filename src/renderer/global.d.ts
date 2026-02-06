import type { ChayApi } from '../preload';

declare global {
  interface Window {
    chay: ChayApi;
  }
}

export {};
