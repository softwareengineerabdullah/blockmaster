import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tolakstudio.blockmaster',
  appName: 'BlockMaster',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#06060f',
  },
  plugins: {
    AdMob: {
      androidAppId: 'ca-app-pub-3940256099942544~3347511713', // Test — replace with real
    },
  },
};

export default config;

