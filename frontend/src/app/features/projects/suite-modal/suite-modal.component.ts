import { Component, EventEmitter, Input, Output, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { createIcons, X } from 'lucide';

@Component({
  selector: 'app-suite-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './suite-modal.component.html',
  styleUrl: './suite-modal.component.scss'
})
export class SuiteModalComponent implements AfterViewInit {
  @Input() projectId!: string;
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  suiteForm: FormGroup;
  loading = false;
  error: string | null = null;

  private apiUrl = 'http://localhost:5000/api';

  constructor(private fb: FormBuilder, private http: HttpClient) {
    this.suiteForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.maxLength(200)]]
    });
  }

  ngAfterViewInit(): void {
    createIcons({
      icons: { X }
    });
  }

  onSubmit() {
    if (this.suiteForm.invalid) return;

    this.loading = true;
    this.error = null;

    this.http.post(`${this.apiUrl}/projects/${this.projectId}/suites`, this.suiteForm.value).subscribe({
      next: () => {
        this.loading = false;
        this.created.emit();
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to create test suite';
        this.loading = false;
      }
    });
  }
}
