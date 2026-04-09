import { Injectable, signal, effect } from '@angular/core';

export type Theme = 'dark' | 'light';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private themeSignal = signal<Theme>(this.getInitialTheme());
  public currentTheme = this.themeSignal.asReadonly();

  constructor() {
    // Automatically apply theme on initialization and state changes
    effect(() => {
      const theme = this.themeSignal();
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('testvault_theme', theme);
      }
    });
  }

  toggleTheme() {
    this.themeSignal.update(t => t === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: Theme) {
    this.themeSignal.set(theme);
  }

  private getInitialTheme(): Theme {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('testvault_theme') as Theme;
      if (stored) return stored;
    }
    
    // Check system preference if no stored value
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    
    return 'dark'; // Default
  }
}
