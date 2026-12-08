import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  host: {
    class: 'block w-full min-h-screen bg-white'
  }
})
export class LoginComponent {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  showPassword = false;

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  constructor(
    private fb: FormBuilder, 
    private router: Router,
    private authService: AuthService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit(): void {
    const rawEmail = (this.loginForm.get('email')?.value || '').trim();
    this.loginForm.get('email')?.setValue(rawEmail);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.login(this.loginForm.value).subscribe({
      next: (res) => {
        this.isLoading = false;
        // Redirection logic based on roles
        if (this.authService.hasRole('ADMIN_GNS')) {
          this.router.navigate(['/admin-gns/dashboard']);
        } else if (this.authService.hasRole('ADMIN_BANQUE')) {
          this.router.navigate(['/bank-portal/dashboard']);
        } else if (this.authService.hasRole('UNIVERSITY_ADMIN')) {
          this.router.navigate(['/admin-university/dashboard']);
        } else {
          this.authService.logout();
          this.errorMessage = "Ce compte n'a pas accès au portail web. Utilisez l'application mobile correspondante.";
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = (err?.status === 0 || err?.status === 502 || err?.status === 503 || err?.status === 504)
          ? 'Serveur temporairement indisponible. Vérifiez votre connexion et réessayez.'
          : 'Email ou mot de passe incorrect.';
        console.error('Login error', err);
      }
    });
  }
}
