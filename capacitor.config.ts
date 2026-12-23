import type { CapacitorConfig } from '@capacitor/cli';

// Android APK build configuration.
const config: CapacitorConfig = {
  appId: 'com.youtubewhite.clone',
  appName: 'YouTube',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
