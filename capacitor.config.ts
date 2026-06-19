import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ravshan.quotatracker",
  appName: "Quota Tracker",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
