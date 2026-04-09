import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { createIcons, ArrowLeft, Plus, Box, Trash2, Settings, ListChecks } from 'lucide';
import { SuiteModalComponent } from '../suite-modal/suite-modal.component';
import { ConfirmModalComponent } from '../../../shared/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, SuiteModalComponent, ConfirmModalComponent],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss'
})
export class ProjectDetailComponent implements OnInit, AfterViewInit {
  projectId: string | null = null;
  project: any = null;
  suites: any[] = [];
  loading = true;
  
  // Modal states
  showSuiteModal = false;
  showConfirmDelete = false;
  suiteToDelete: string | null = null;
  deleting = false;

  private apiUrl = 'http://localhost:5000/api';

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    public authService: AuthService
  ) {
    this.projectId = this.route.snapshot.paramMap.get('id');
  }

  ngOnInit(): void {
    if (this.projectId) {
      this.loadData();
    }
  }

  ngAfterViewInit(): void {
    this.initIcons();
  }

  initIcons() {
    createIcons({
      icons: { ArrowLeft, Plus, Box, Trash2, Settings, ListChecks }
    });
  }

  loadData() {
    this.loading = true;
    // Fetch project details
    this.http.get(`${this.apiUrl}/projects/${this.projectId}`).subscribe({
      next: (res: any) => {
        this.project = res.data;
        this.loadSuites();
      },
      error: () => (this.loading = false)
    });
  }

  loadSuites() {
    this.http.get(`${this.apiUrl}/projects/${this.projectId}/suites`).subscribe({
      next: (res: any) => {
        this.suites = res.data;
        this.loading = false;
        setTimeout(() => this.initIcons(), 0);
      },
      error: () => (this.loading = false)
    });
  }

  confirmDeleteSuite(id: string) {
    this.suiteToDelete = id;
    this.showConfirmDelete = true;
  }

  executeDeleteSuite() {
    if (!this.suiteToDelete) return;
    this.deleting = true;
    this.http.delete(`${this.apiUrl}/suites/${this.suiteToDelete}`).subscribe({
      next: () => {
        this.deleting = false;
        this.showConfirmDelete = false;
        this.suiteToDelete = null;
        this.loadSuites();
      },
      error: () => (this.deleting = false)
    });
  }

  onSuiteCreated() {
    this.showSuiteModal = false;
    this.loadSuites();
  }
}
