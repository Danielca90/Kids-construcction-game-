import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'io.github.danielca90.fichitas',
  appName: 'Fichitas',
  webDir: 'dist',
  backgroundColor: '#cdeefd',
  ios: { contentInset: 'never', backgroundColor: '#cdeefd' },
  android: { backgroundColor: '#cdeefd' },
  plugins: {
    SplashScreen: { launchShowDuration: 600, backgroundColor: '#cdeefd', showSpinner: false },
  },
}

export default config
