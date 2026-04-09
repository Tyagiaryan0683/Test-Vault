import { Component, EventEmitter, Input, Output, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../../core/constants/api.constants';
import { createIcons, X, Plus, Trash2 } from 'lucide';

@Component({
  selector: 'app-test-case-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './test-case-modal.component.html',
  styleUrl: './test-case-modal.component.scss'
})
export class TestCaseModalComponent implements AfterViewInit {
  @Input() suiteId!: string;
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  caseForm: FormGroup;
  loading = false;
  error: string | null = null;

  priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  types = ['FUNCTIONAL', 'REGRESSION', 'SMOKE', 'INTEGRATION', 'PERFORMANCE', 'SECURITY'];

  constructor(private fb: FormBuilder, private http: HttpClient) {
    this.caseForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      priority: ['MEDIUM', Validators.required],
      type: ['FUNCTIONAL', Validators.required],
      estimatedTime: [15, [Validators.required, Validators.min(1)]],
      steps: this.fb.array([this.createStep(1)])
    });
  }

  get steps() {
    return this.caseForm.get('steps') as FormArray;
  }

  createStep(stepNumber: number): FormGroup {
    return this.fb.group({
      stepNumber: [stepNumber],
      action: ['', Validators.required],
      expectedResult: ['', Validators.required]
    });
  }

  addStep() {
    this.steps.push(this.createStep(this.steps.length + 1));
    setTimeout(() => this.initIcons(), 0);
  }

  removeStep(index: number) {
    if (this.steps.length > 1) {
      this.steps.removeAt(index);
      // Re-order step numbers
      this.steps.controls.forEach((control, i) => {
        control.get('stepNumber')?.setValue(i + 1);
      });
    }
  }

  ngAfterViewInit(): void {
    this.initIcons();
  }

  initIcons() {
    createIcons({
      icons: { X, Plus, Trash2 }
    });
  }

  onSubmit() {
    if (this.caseForm.invalid) return;

    this.loading = true;
    this.error = null;

    this.http.post(`${API_BASE_URL}/suites/${this.suiteId}/cases`, this.caseForm.value).subscribe({
      next: () => {
        this.loading = false;
        this.created.emit();
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to create test case';
        this.loading = false;
      }
    });
  }
}
