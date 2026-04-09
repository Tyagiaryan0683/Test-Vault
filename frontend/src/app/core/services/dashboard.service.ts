import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_BASE_URL } from '../constants/api.constants';

export interface DashboardData {
  projectCount: number;
  testerCount: number;
  totalCases: number;
  runStats: any[];
  executionStats: any[];
  recentActivity: any[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  constructor(private http: HttpClient) {}

  getOrgDashboard(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/dashboard/org`);
  }

  private getMockData(): DashboardData {
    return {
      projectCount: 5,
      testerCount: 12,
      totalCases: 148,
      runStats: [
        { _id: 'COMPLETED', count: 24, totalCases: 210, passed: 180, failed: 20, skipped: 10 },
        { _id: 'IN_PROGRESS', count: 3, totalCases: 45, passed: 15, failed: 5, skipped: 1 },
        { _id: 'PENDING', count: 8 }
      ],
      executionStats: [
        { _id: 'PASS', count: 850 },
        { _id: 'FAIL', count: 45 },
        { _id: 'SKIP', count: 12 }
      ],
      recentActivity: [
        { action: 'PROJECT_CREATED', details: { projectName: 'Quantum UI' }, createdAt: new Date(), userId: { name: 'Admin' } },
        { action: 'TESTRUN_COMPLETED', details: { runName: 'Release v4.2' }, createdAt: new Date(Date.now() - 3600000), userId: { name: 'John Doe' } },
        { action: 'EXECUTION_SUBMITTED', details: { status: 'FAIL' }, createdAt: new Date(Date.now() - 7200000), userId: { name: 'Alice Smith' } }
      ]
    };
  }
}
