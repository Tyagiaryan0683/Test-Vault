import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { createIcons, ShieldCheck, LayoutDashboard, FolderKanban, Layers, PlayCircle, X } from 'lucide';
import { LayoutService } from '../../core/services/layout.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements AfterViewInit {
  constructor(public layoutService: LayoutService) {}

  ngAfterViewInit() {
    createIcons({
      icons: {
        ShieldCheck,
        LayoutDashboard,
        FolderKanban,
        Layers,
        PlayCircle,
        X
      }
    });
  }
}
