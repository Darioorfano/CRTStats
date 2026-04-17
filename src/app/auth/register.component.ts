import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { registerErrorMessage } from './auth-error-messages';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected loading = false;
  protected errorMsg: string | null = null;

  readonly form = this.fb.nonNullable.group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [RegisterComponent.matchPasswords] },
  );

  private static matchPasswords(group: AbstractControl): ValidationErrors | null {
    const g = group as FormGroup;
    const p = g.get('password')?.value ?? '';
    const c = g.get('confirmPassword')?.value ?? '';
    return p === c ? null : { mismatch: true };
  }

  protected async submit(): Promise<void> {
    this.errorMsg = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.loading = true;
    try {
      await this.auth.register(email, password);
      await this.router.navigateByUrl('/');
    } catch (e: unknown) {
      this.errorMsg = registerErrorMessage(e);
    } finally {
      this.loading = false;
    }
  }
}
