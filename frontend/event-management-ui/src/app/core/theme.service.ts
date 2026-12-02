import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

type ThemeMode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'xyz_events_theme';
  readonly isDark = signal(false);

  constructor() {
    let saved: ThemeMode = 'light';
    try {
      saved = localStorage.getItem(this.storageKey) === 'dark' ? 'dark' : 'light';
    } catch { /* Storage can be unavailable in restricted browser contexts. */ }
    this.apply(saved);
  }

  toggle() {
    this.apply(this.isDark() ? 'light' : 'dark');
  }

  private apply(mode: ThemeMode) {
    this.isDark.set(mode === 'dark');
    this.document.documentElement.dataset['theme'] = mode;
    this.document.documentElement.style.colorScheme = mode;
    try { localStorage.setItem(this.storageKey, mode); } catch { /* The theme still works for this session. */ }
  }
}
