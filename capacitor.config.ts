import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.applemusic.spotifyskin',
  appName: 'Music',
  webDir: 'dist',
  android: {
    backgroundColor: '#000000',
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    CapacitorUpdater: {
      autoUpdate: false,
    },
  },
};

export default config;
