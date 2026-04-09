import { Component, EventEmitter, Output, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProjectService } from '../../../core/services/project.service';
import { createIcons, X } from 'lucide';

@Component({
  selector: 'app-project-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './project-modal.component.html',
  styleUrl: './project-modal.component.scss'
})
export class ProjectModalComponent implements OnInit, AfterViewInit {
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  projectForm: FormGroup;
  loading = false;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private projectService: ProjectService
  ) {
    this.projectForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      clientName: ['', [Validators.required]],
      description: ['', [Validators.maxLength(200)]]
    });
  }

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    createIcons({
      icons: { X }
    });
  }

  onSubmit() {
    if (this.projectForm.invalid) return;

    this.loading = true;
    this.error = null;

    this.projectService.createProject(this.projectForm.value).subscribe({
      next: () => {
        this.loading = false;
        this.created.emit();
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to create project';
        this.loading = false;
      }
    });
  }
}
