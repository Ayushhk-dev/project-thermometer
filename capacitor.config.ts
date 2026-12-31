import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thermometer.app',
  appName: 'Thermometer',
  webDir: 'dist-android',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#04090A',
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_thermometer',
      iconColor: '#5CC2C6',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#04090A',
      overlaysWebView: false,
    },
  },
};

export default config;
// Capacitor Android config
