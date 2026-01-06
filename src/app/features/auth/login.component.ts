import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-container">
      <div class="login-card glass">
        <div class="logo">
          <span class="atlas-text">ATLAS</span>
          <span class="media-text">MEDIA SERVER</span>
        </div>
        
        <h2>Bienvenido</h2>
        <p>Ingresa tus credenciales para continuar</p>

        <form (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label>Usuario</label>
            <input type="text" [(ngModel)]="username" name="username" placeholder="atlas" required>
          </div>

          <div class="form-group">
            <label>Contraseña</label>
            <input type="password" [(ngModel)]="password" name="password" placeholder="••••••••" required>
          </div>

          <button type="submit" class="btn-primary" [disabled]="isLoading()">
            {{ isLoading() ? 'Iniciando sesión...' : 'Iniciar Sesión' }}
          </button>

          <div *ngIf="errorMessage()" class="error-msg">
            {{ errorMessage() }}
          </div>
        </form>

        <div class="theme-toggle">
          <button (click)="themeService.toggleTheme()" class="btn-ghost">
            {{ themeService.isDarkMode() ? '🌙' : '☀️' }} Modo {{ themeService.isDarkMode() ? 'Oscuro' : 'Claro' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at top right, var(--primary), transparent 40%),
                  radial-gradient(circle at bottom left, var(--info), transparent 40%);
    }

    .login-card {
      width: 100%;
      max-width: 400px;
      padding: 2.5rem;
      border-radius: 24px;
      text-align: center;
      animation: fadeIn 0.5s ease-out;
    }

    .logo {
      margin-bottom: 2rem;
      display: flex;
      flex-direction: column;
      line-height: 1;
    }

    .atlas-text {
      font-size: 2.5rem;
      font-weight: 800;
      letter-spacing: -1px;
      background: linear-gradient(to right, var(--primary), var(--info));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .media-text {
      font-size: 0.8rem;
      font-weight: 500;
      letter-spacing: 4px;
      margin-top: 0.5rem;
    }

    h2 { margin-bottom: 0.5rem; }
    p { margin-bottom: 2rem; font-size: 0.9rem; }

    .form-group {
      text-align: left;
      margin-bottom: 1.5rem;
      
      label {
        display: block;
        font-size: 0.85rem;
        margin-bottom: 0.5rem;
        font-weight: 500;
      }

      input {
        width: 100%;
        padding: 0.75rem 1rem;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-size: 1rem;
        transition: all 0.2s ease;

        &:focus {
          outline: none;
          border-color: var(--primary);
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
        }
      }
    }

    button[type="submit"] {
      width: 100%;
      padding: 0.85rem;
      font-weight: 600;
      margin-top: 1rem;
      font-size: 1rem;
    }

    .error-msg {
      margin-top: 1rem;
      color: var(--danger);
      font-size: 0.85rem;
      background: rgba(239, 68, 68, 0.1);
      padding: 0.75rem;
      border-radius: 8px;
    }

    .theme-toggle {
      margin-top: 2rem;
      
      button {
        background: transparent;
        color: var(--text-muted);
        font-size: 0.85rem;
        &:hover { color: var(--text); }
      }
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class LoginComponent {
  username = '';
  password = '';
  isLoading = signal(false);
  errorMessage = signal('');

  constructor(
    private authService: AuthService,
    public themeService: ThemeService,
    private router: Router
  ) {}

  onSubmit() {
    if (!this.username || !this.password) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.login({ username: this.username, password: this.password }).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Error al iniciar sesión. Inténtalo de nuevo.');
      }
    });
  }
}
