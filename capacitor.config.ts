import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.hookstep.app',
  appName: 'Hookstep',
  webDir: 'dist',
  backgroundColor: '#09090B',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#09090B',
    allowMixedContent: false,
  },
}

export default config
