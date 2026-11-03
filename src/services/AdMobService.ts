// ============================================
// BlockMaster — AdMob Service
// ============================================

import { AD_CONFIG } from './ad-config';

interface AdState {
  gamesCompletedSinceLastInterstitial: number;
  interstitialShownThisSession: number;
  rewardedShownThisSession: number;
  lastInterstitialTime: number;
  interstitialReady: boolean;
  rewardedReady: boolean;
}

let AdMobPlugin: any = null;

function loadCapacitorPlugin(): boolean {
  try {
    const cap = (window as any).Capacitor;
    if (cap?.Plugins?.AdMob) {
      AdMobPlugin = cap.Plugins.AdMob;
      return true;
    }
    return false;
  } catch (_e) { return false; }
}

export class AdMobService {
  private static instance: AdMobService;
  private state: AdState;
  private initialized = false;
  private isNative = false;

  private constructor() {
    this.state = {
      gamesCompletedSinceLastInterstitial: 0,
      interstitialShownThisSession: 0,
      rewardedShownThisSession: 0,
      lastInterstitialTime: 0,
      interstitialReady: false,
      rewardedReady: false,
    };
  }

  static getInstance(): AdMobService {
    if (!AdMobService.instance) AdMobService.instance = new AdMobService();
    return AdMobService.instance;
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.isNative = loadCapacitorPlugin();

    if (this.isNative && AdMobPlugin) {
      try {
        await AdMobPlugin.initialize({
          requestTrackingAuthorization: true,
          initializeForTesting: AD_CONFIG.isTestMode,
        });
        console.log('[AdMob] Initialized.');
        await this.preloadInterstitial();
        await this.preloadRewarded();
      } catch (_err) {
        console.warn('[AdMob] Init failed:', _err);
        this.isNative = false;
      }
    } else {
      console.log('[AdMob] Web mock mode.');
    }
    this.initialized = true;
  }

  private get interstitialAdId() {
    return AD_CONFIG.isTestMode ? AD_CONFIG.testInterstitialId : AD_CONFIG.interstitialId;
  }

  private get rewardedAdId() {
    return AD_CONFIG.isTestMode ? AD_CONFIG.testRewardedId : AD_CONFIG.rewardedId;
  }

  private async preloadInterstitial() {
    if (!this.isNative || !AdMobPlugin) return;
    try {
      await AdMobPlugin.prepareInterstitial({ adId: this.interstitialAdId });
      this.state.interstitialReady = true;
    } catch (_err) {
      this.state.interstitialReady = false;
      setTimeout(() => { if (!this.state.interstitialReady) this.preloadInterstitial(); }, 5000);
    }
  }

  private async preloadRewarded() {
    if (!this.isNative || !AdMobPlugin) return;
    try {
      await AdMobPlugin.prepareRewardVideoAd({ adId: this.rewardedAdId });
      this.state.rewardedReady = true;
    } catch (_err) {
      this.state.rewardedReady = false;
      setTimeout(() => { if (!this.state.rewardedReady) this.preloadRewarded(); }, 5000);
    }
  }

  async reportGameEnd(): Promise<boolean> {
    this.state.gamesCompletedSinceLastInterstitial++;
    if (this.state.interstitialShownThisSession >= AD_CONFIG.maxInterstitialsPerSession) return false;
    if (this.state.gamesCompletedSinceLastInterstitial < AD_CONFIG.interstitialEveryNGames) return false;

    const timeSinceLast = Date.now() - this.state.lastInterstitialTime;
    if (this.state.lastInterstitialTime > 0 && timeSinceLast < AD_CONFIG.minTimeBetweenInterstitialsMs) return false;

    return new Promise(resolve => {
      setTimeout(async () => {
        const shown = await this.showInterstitial();
        resolve(shown);
      }, AD_CONFIG.interstitialDelayMs);
    });
  }

  private async showInterstitial(): Promise<boolean> {
    if (this.isNative && AdMobPlugin) {
      try {
        if (!this.state.interstitialReady) await this.preloadInterstitial();
        await AdMobPlugin.showInterstitial();
        this.onInterstitialShown();
        setTimeout(() => this.preloadInterstitial(), 1000);
        return true;
      } catch (_err) {
        this.preloadInterstitial();
        return false;
      }
    }
    console.log('[AdMob Mock] 📺 Interstitial');
    this.onInterstitialShown();
    return true;
  }

  private onInterstitialShown() {
    this.state.gamesCompletedSinceLastInterstitial = 0;
    this.state.interstitialShownThisSession++;
    this.state.lastInterstitialTime = Date.now();
    this.state.interstitialReady = false;
  }

  async showRewardedAd(): Promise<boolean> {
    if (this.state.rewardedShownThisSession >= AD_CONFIG.maxRewardedPerSession) return false;

    if (this.isNative && AdMobPlugin) {
      try {
        if (!this.state.rewardedReady) await this.preloadRewarded();
        const result = await AdMobPlugin.showRewardVideoAd();
        if (result) {
          this.onRewardedShown();
          setTimeout(() => this.preloadRewarded(), 1000);
          return true;
        }
        return false;
      } catch (_err) {
        this.preloadRewarded();
        return false;
      }
    }

    console.log('[AdMob Mock] 🎬 Rewarded ad...');
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('[AdMob Mock] ✅ Rewarded completed.');
        this.onRewardedShown();
        resolve(true);
      }, 1500);
    });
  }

  private onRewardedShown() {
    this.state.rewardedShownThisSession++;
    this.state.rewardedReady = false;
  }

  // Show interstitial directly (for puzzle mode transitions)
  // Bypasses game-count gating but respects session limits and cooldown
  async showInterstitialDirect(): Promise<boolean> {
    if (this.state.interstitialShownThisSession >= AD_CONFIG.maxInterstitialsPerSession) return false;

    const timeSinceLast = Date.now() - this.state.lastInterstitialTime;
    if (this.state.lastInterstitialTime > 0 && timeSinceLast < AD_CONFIG.minTimeBetweenInterstitialsMs) return false;

    return this.showInterstitial();
  }

  canShowRewarded() {
    return this.state.rewardedShownThisSession < AD_CONFIG.maxRewardedPerSession;
  }

  private get bannerAdId() {
    return AD_CONFIG.isTestMode ? AD_CONFIG.testBannerId : AD_CONFIG.bannerId;
  }

  async showBanner(): Promise<void> {
    if (!this.isNative || !AdMobPlugin) return;
    try {
      await AdMobPlugin.showBanner({
        adId: this.bannerAdId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
      });
    } catch (_err) {
      console.warn('[AdMob] Banner error:', _err);
    }
  }

  async hideBanner(): Promise<void> {
    if (!this.isNative || !AdMobPlugin) return;
    try {
      await AdMobPlugin.hideBanner();
    } catch (_err) { /* ignore */ }
  }
}
