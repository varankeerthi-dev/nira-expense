import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.niraexpense',
  appName: 'nira-expense',
  webDir: 'dist',
  server: {
    url: 'https://696427f1-a92c-4dd2-9f54-18d6fa4c8d6f.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
};

export default config;
