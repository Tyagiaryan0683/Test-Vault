import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  private sidebarOpenSignal = signal<boolean>(false);
  public isSidebarOpen = this.sidebarOpenSignal.asReadonly();

  toggleSidebar() {
    this.sidebarOpenSignal.update(open => !open);
  }

  openSidebar() {
    this.sidebarOpenSignal.set(true);
  }

  closeSidebar() {
    this.sidebarOpenSignal.set(false);
  }
}
