import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.youtubewhite.clone',
  appName: 'YouTube',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
