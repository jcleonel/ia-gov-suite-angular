import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Auth } from '../../../core/auth/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CommonModule],
  templateUrl: 'register.html',
  styleUrl: 'register.scss'
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(Auth);
  private router = inject(Router);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  form = this.fb.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  onSubmit() {
    if (this.form.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const formData = this.form.getRawValue();

    this.authService.register({
      firstName: formData.firstName!,
      lastName: formData.lastName!,
      email: formData.email!,
      password: formData.password!
    }).subscribe({
      next: () => {
        this.autoLogin(formData.email!, formData.password!);
      },
      error: (err) => {
        console.error(err);
        this.isLoading.set(false);
        if (err.error && typeof err.error === 'string' && err.error.includes('já está em uso')) {
             this.errorMessage.set('Este e-mail já está cadastrado.');
        } else {
             this.errorMessage.set('Erro ao criar conta. Tente novamente.');
        }
      }
    });
  }

  private autoLogin(email: string, password: string) {
    this.authService.login({ email, password }).subscribe({
      next: () => {
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erro no auto-login', err);
        this.isLoading.set(false);
        this.router.navigate(['/login']);
      }
    });
  }
}