// ============================================
// BlockMaster — Ad Configuration
// ============================================

export const AD_CONFIG = {
  // Real AdMob IDs
  appId: 'ca-app-pub-8510509699688125~4048957269',
  interstitialId: 'ca-app-pub-8510509699688125/7497247683',
  rewardedId: 'ca-app-pub-8510509699688125/1179251341',
  bannerId: 'ca-app-pub-8510509699688125/7796630582',

  // Google Test IDs (Development)
  testInterstitialId: 'ca-app-pub-3940256099942544/1033173712',
  testRewardedId: 'ca-app-pub-3940256099942544/5224354917',
  testBannerId: 'ca-app-pub-3940256099942544/6300978111',

  get isTestMode(): boolean {
    return false; // Live Mode Enabled
  },

  // Frequency Rules
  interstitialEveryNGames: 2,
  maxInterstitialsPerSession: 10,
  maxRewardedPerSession: 12,

  // Timing
  interstitialDelayMs: 600,
  minTimeBetweenInterstitialsMs: 30_000,

  packageName: 'com.tolakstudio.blockmaster',
} as const;
