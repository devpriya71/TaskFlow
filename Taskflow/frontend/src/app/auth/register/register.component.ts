import { Component, inject } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/services';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatSelectModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-form-field appearance="outline">
        <mat-label>Display Name</mat-label>
        <input matInput formControlName="displayName" placeholder="Your name">
      </mat-form-field>
      <mat-form-field appearance="outline" class="mt-16">
        <mat-label>Email</mat-label>
        <input matInput type="email" formControlName="email">
      </mat-form-field>
      <mat-form-field appearance="outline" class="mt-16">
        <mat-label>Password</mat-label>
        <input matInput type="password" formControlName="password">
      </mat-form-field>
      <mat-form-field appearance="outline" class="mt-16">
        <mat-label>Role</mat-label>
        <mat-select formControlName="role">
          <mat-option [value]="0">Player</mat-option>
<mat-option [value]="1">Facilitator</mat-option>
        </mat-select>
      </mat-form-field>
      <div class="error-msg" *ngIf="error">{{ error }}</div>
      <button mat-flat-button color="primary" class="w-full mt-16" type="submit" [disabled]="loading">
        {{ loading ? 'Creating account...' : 'Create Account' }}
      </button>
      <p class="link-row">Already registered? <a routerLink="/auth/login">Sign in</a></p>
    </form>
  `,
  styles: [`
    :host {
      display: flex; align-items: center; justify-content: center;
      min-height: 100vh;
      background: #f3f6fb;
      color: #0f172a;
      padding: 32px;
    }

    form {
      width: 100%;
      max-width: 400px;
      padding: 24px;
      border-radius: 16px;
      background: #ffffff;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12);
      display: flex;
      flex-direction: column;
    }

    .error-msg { color: var(--tf-danger); font-size: 13px; margin-top: 8px; }
    .link-row { text-align: center; margin-top: 16px; font-size: 13px; color: rgba(15, 23, 42, 0.72); }
    .link-row a { color: var(--tf-accent); text-decoration: none; }

    mat-form-field {
      width: 100%;
    }

    mat-form-field .mat-mdc-form-field-wrapper {
      background: rgba(15, 23, 42, 0.05);
      border-radius: 12px;
    }
  `]
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  fb = inject(FormBuilder);

  form = this.fb.group({
    displayName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: [0, Validators.required]
  });
  loading = false; error = '';

  submit() {
    if (this.form.invalid) return;
    this.loading = true; this.error = '';
    this.auth.register(this.form.value as any).subscribe({
      next: () => this.router.navigate(['/lobby']),
      error: (e) => { this.error = e.error?.error ?? 'Registration failed'; this.loading = false; }
    });
  }
}
