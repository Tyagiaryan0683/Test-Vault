import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { API_BASE_URL } from '../../../core/constants/api.constants';
import { createIcons, ArrowLeft, Plus, FileText, Trash2, Edit3, Shield, Zap, AlertCircle } from 'lucide';
import { TestCaseModalComponent } from '../test-case-modal/test-case-modal.component';
import { ConfirmModalComponent } from '../../../shared/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-suite-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, TestCaseModalComponent, ConfirmModalComponent],
  templateUrl: './suite-detail.component.html',
  styleUrl: './suite-detail.component.scss'
})
export class SuiteDetailComponent implements OnInit, AfterViewInit {
  projectId: string | null = null;
  suiteId: string | null = null;
  suite: any = null;
  testCases: any[] = [];
  loading = true;

  // Modal states
  showCaseModal = false;
  showConfirmDelete = false;
  caseToDelete: string | null = null;
  deleting = false;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    public authService: AuthService,
    private router: Router
  ) {
    this.projectId = this.route.snapshot.paramMap.get('projectId');
    this.suiteId = this.route.snapshot.paramMap.get('suiteId');
  }

  ngOnInit(): void {
    if (this.suiteId) {
      this.loadData();
    }
  }

  ngAfterViewInit(): void {
    this.initIcons();
  }

  initIcons() {
    createIcons({
      icons: { ArrowLeft, Plus, FileText, Trash2, Edit3, Shield, Zap, AlertCircle }
    });
  }

  loadData() {
    this.loading = true;
    // We don't have a direct getSuiteById in backend routes yet, but we can infer it or just fetch cases
    // Actually, backend has router.get('/suites/:suiteId/cases', ...)
    this.loadCases();
  }

  loadCases() {
    this.http.get(`${API_BASE_URL}/suites/${this.suiteId}/cases`).subscribe({
      next: (res: any) => {
        this.testCases = res.data;
        this.loading = false;
        setTimeout(() => this.initIcons(), 0);
      },
      error: () => (this.loading = false)
    });
  }

  confirmDeleteCase(id: string) {
    this.caseToDelete = id;
    this.showConfirmDelete = true;
  }

  executeDeleteCase() {
    if (!this.caseToDelete) return;
    this.deleting = true;
    this.http.delete(`${API_BASE_URL}/cases/${this.caseToDelete}`).subscribe({
      next: () => {
        this.deleting = false;
        this.showConfirmDelete = false;
        this.caseToDelete = null;
        this.loadCases();
      },
      error: () => (this.deleting = false)
    });
  }

  onCaseCreated() {
    this.showCaseModal = false;
    this.loadCases();
  }

  getPriorityClass(priority: string) {
    switch (priority) {
      case 'CRITICAL': return 'text-danger-accent';
      case 'HIGH': return 'text-warning-accent';
      case 'MEDIUM': return 'text-primary-accent';
      default: return 'text-success-accent';
    }
  }
}
