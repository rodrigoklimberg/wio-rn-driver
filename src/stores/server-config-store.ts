import { create } from 'zustand';
import { storage } from '../lib/storage';

const SERVER_CONFIG_KEY = 'server_config';

export type ServerConfig = {
  code: string;
  apiUrl: string;
  logoUrl: string;
  thumbnailUrl: string;
  primaryColor: string;
  secondaryColor: string;
};

interface ServerConfigStore {
  config: ServerConfig | null;
  setConfig: (config: ServerConfig) => void;
  loadConfig: () => ServerConfig | null;
  clearConfig: () => void;
}

export const useServerConfigStore = create<ServerConfigStore>((set) => ({
  config: null,

  setConfig: (config: ServerConfig) => {
    storage.set(SERVER_CONFIG_KEY, JSON.stringify(config));
    set({ config });
  },

  loadConfig: () => {
    const raw = storage.getString(SERVER_CONFIG_KEY);
    if (!raw) return null;
    const config = JSON.parse(raw) as ServerConfig;
    set({ config });
    return config;
  },

  clearConfig: () => {
    storage.remove(SERVER_CONFIG_KEY);
    set({ config: null });
  },
}));
