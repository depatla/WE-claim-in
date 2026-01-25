"use client";
import { create } from "zustand";

type SidebarStore = {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  openSidebar: () => void;
  closeSidebar: () => void;
};

export const useDashboardSidebar = create<SidebarStore>((set) => ({
  sidebarOpen: false, // only for mobile drawer
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  openSidebar: () => set({ sidebarOpen: true }),
  closeSidebar: () => set({ sidebarOpen: false }),
}));
