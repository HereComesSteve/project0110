import { create } from 'zustand';

export type SettingsSection = 'theme' | 'ai' | 'manage';

type SettingsDialogState = {
  open: boolean;
  section: SettingsSection;
  openSettings: (section: SettingsSection) => void;
  setOpen: (open: boolean) => void;
  setSection: (section: SettingsSection) => void;
};

export const useSettingsDialog = create<SettingsDialogState>()((set) => ({
  open: false,
  section: 'theme',
  openSettings: (section) => set({ open: true, section }),
  setOpen: (open) => set({ open }),
  setSection: (section) => set({ section })
}));
