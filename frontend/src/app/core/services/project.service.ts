import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../constants/api.constants';

export interface Project {
  _id: string;
  name: string;
  description: string;
  clientName: string;
  organizationId: string;
  stats?: {
    suiteCount: number;
    caseCount: number;
    runCount: number;
  };
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private apiUrl = `${API_BASE_URL}/projects`;

  constructor(private http: HttpClient) {}

  getProjects(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  getProjectById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createProject(data: { name: string; description: string; clientName: string }): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  updateProject(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, data);
  }

  deleteProject(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}
