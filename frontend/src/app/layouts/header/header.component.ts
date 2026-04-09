import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { createIcons, Plus, Bell, Menu, Sun, Moon } from 'lucide';
import { ThemeService } from '../../core/services/theme.service';
import { LayoutService } from '../../core/services/layout.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements AfterViewInit {
  constructor(
    public themeService: ThemeService,
    public layoutService: LayoutService
  ) {}

  ngAfterViewInit() {
    createIcons({
      icons: {
        Plus,
        Bell,
        Menu,
        Sun,
        Moon
      }
    });
  }
}
