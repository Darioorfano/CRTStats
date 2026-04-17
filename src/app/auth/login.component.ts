import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { loginErrorMessage } from './auth-error-messages';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected loading = false;
  protected errorMsg: string | null = null;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected async submit(): Promise<void> {
    this.errorMsg = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.loading = true;
    try {
      await this.auth.signIn(email, password);
      await this.router.navigateByUrl('/');
    } catch (e: unknown) {
      this.errorMsg = loginErrorMessage(e);
    } finally {
      this.loading = false;
    }
  }

  protected async signInWithGoogle(): Promise<void> {
    this.errorMsg = null;
    this.loading = true;
    try {
      await this.auth.signInWithGoogle();
      await this.router.navigateByUrl('/');
    } catch (e: unknown) {
      this.errorMsg = loginErrorMessage(e);
    } finally {
      this.loading = false;
    }
  }
}
