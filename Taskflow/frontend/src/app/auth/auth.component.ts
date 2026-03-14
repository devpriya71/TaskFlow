import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <div class="auth-shell">
      <div class="auth-card">
        <div class="brand">
          <span class="brand-icon">⚡</span>
          <h1>Taskflow</h1>
          <p class="text-muted">Negotiation Simulation Platform</p>
        </div>
        <router-outlet />
      </div>
    </div>
  `,
  styles: [`
    .auth-shell {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--tf-bg);
      background-image: radial-gradient(ellipse at 20% 50%, rgba(108,99,255,0.08) 0%, transparent 60%),
                        radial-gradient(ellipse at 80% 20%, rgba(108,99,255,0.05) 0%, transparent 50%);
    }
    .auth-card {
      width: 100%;
      max-width: 420px;
      padding: 40px;
      background: var(--tf-surface);
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius);
    }
    .brand { text-align: center; margin-bottom: 32px; }
    .brand-icon { font-size: 40px; }
    .brand h1 { font-size: 28px; margin: 8px 0 4px; }
    .brand p { font-size: 13px; }
  `]
})
export class AuthComponent {}
