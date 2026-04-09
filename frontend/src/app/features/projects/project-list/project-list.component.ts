import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProjectService, Project } from '../../../core/services/project.service';
import { AuthService } from '../../../core/services/auth.service';
import { createIcons, FolderKanban, Plus, MoreVertical, Trash2, ExternalLink } from 'lucide';
import { ProjectModalComponent } from '../project-modal/project-modal.component';
import { ConfirmModalComponent } from '../../../shared/confirm-modal/confirm-modal.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [CommonModule, ProjectModalComponent, ConfirmModalComponent, RouterModule],
  templateUrl: './project-list.component.html',
  styleUrl: './project-list.component.scss'
})
export class ProjectListComponent implements OnInit, AfterViewInit {
  projects: Project[] = [];
  loading = true;
  showModal = false;
  
  // Deletion state
  showConfirmDelete = false;
  projectToDelete: string | null = null;
  deleting = false;

  constructor(
    public projectService: ProjectService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadProjects();
  }

  ngAfterViewInit(): void {
    this.initIcons();
  }

  initIcons() {
    createIcons({
      icons: {
        FolderKanban,
        Plus,
        MoreVertical,
        Trash2,
        ExternalLink
      }
    });
  }

  loadProjects() {
    this.loading = true;
    this.projectService.getProjects().subscribe({
      next: (res) => {
        this.projects = res.data;
        this.loading = false;
        setTimeout(() => this.initIcons(), 0);
      },
      error: () => (this.loading = false)
    });
  }

  confirmDelete(id: string) {
    this.projectToDelete = id;
    this.showConfirmDelete = true;
  }

  executeDelete() {
    if (!this.projectToDelete) return;
    
    this.deleting = true;
    this.projectService.deleteProject(this.projectToDelete).subscribe({
      next: () => {
        this.deleting = false;
        this.showConfirmDelete = false;
        this.projectToDelete = null;
        this.loadProjects();
      },
      error: () => {
        this.deleting = false;
      }
    });
  }

  onProjectCreated() {
    this.showModal = false;
    this.loadProjects();
  }
}
