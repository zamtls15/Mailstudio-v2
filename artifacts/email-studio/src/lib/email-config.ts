export interface EmailConfig {
  logoUrl: string;
  sendingDomain: string;
  apiKey: string;
  companyName: string;
  companyAddress: string;
}

const STORAGE_KEY = "email-editor-config-v1";

export const defaultConfig: EmailConfig = {
  logoUrl: "",
  sendingDomain: "",
  apiKey: "",
  companyName: "",
  companyAddress: "",
};

export function loadConfig(): EmailConfig {
  if (typeof window === "undefined") return defaultConfig;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultConfig;
    return { ...defaultConfig, ...JSON.parse(raw) };
  } catch {
    return defaultConfig;
  }
}

export function saveConfig(config: EmailConfig) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}
