import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { createIcons, ShieldCheck } from 'lucide';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.scss'
})
export class SignupComponent implements AfterViewInit {
  signupForm: FormGroup;
  role: 'ORG' | 'TESTER' = 'ORG';
  error: string | null = null;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.signupForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      organizationName: ['', []], // Required only for ORG role
      role: ['ORG']
    });

    this.updateOrgValidation();
  }

  setRole(selectedRole: 'ORG' | 'TESTER') {
    this.role = selectedRole;
    this.signupForm.patchValue({ role: selectedRole });
    this.updateOrgValidation();
  }

  updateOrgValidation() {
    const orgControl = this.signupForm.get('organizationName');
    if (this.role === 'ORG') {
      orgControl?.setValidators([Validators.required, Validators.minLength(2)]);
    } else {
      orgControl?.clearValidators();
    }
    orgControl?.updateValueAndValidity();
  }

  onSubmit() {
    if (this.signupForm.invalid) return;
    this.loading = true;
    this.error = null;

    this.authService.signup(this.signupForm.value).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.error = err.error?.message || 'Registration failed. Please try again.';
        this.loading = false;
      }
    });
  }

  ngAfterViewInit() {
    createIcons({
      icons: { ShieldCheck }
    });
  }
}
