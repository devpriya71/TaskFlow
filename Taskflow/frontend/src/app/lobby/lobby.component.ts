import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService, SessionService, ScenarioService } from '../core/services/services';
import { SessionList, SessionStatus, UserRole, Scenario, CreateScenario } from '../shared/models/models';

@Component({
  selector: 'app-lobby',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatCardModule, MatButtonModule,
    MatInputModule, MatFormFieldModule, MatChipsModule, MatIconModule,
    MatDialogModule, MatSelectModule, MatSnackBarModule, MatTooltipModule],
  template: `
    <div class="lobby-layout">
      <!-- Header -->
      <header class="lobby-header">
        <div class="brand">⚡ <span>Taskflow</span></div>
        <div class="header-right">
          <span class="user-pill">
            <span class="role-dot" [class.facilitator]="isFacilitator"></span>
            {{ user?.displayName }} · {{ user?.role }}
          </span>
          <button mat-stroked-button (click)="logout()">Sign Out</button>
        </div>
      </header>

      <div class="lobby-body">
        <!-- Left: Session List -->
        <div class="sessions-panel">
          <div class="panel-header">
            <h2>Available Sessions</h2>
            <button mat-icon-button (click)="loadSessions()" title="Refresh">
              <mat-icon>refresh</mat-icon>
            </button>
          </div>

          <div class="empty-state" *ngIf="sessions.length === 0 && !loading">
            <mat-icon>forum</mat-icon>
            <p>No active sessions.<br>{{ isFacilitator ? 'Create one to get started.' : 'Ask your facilitator for a session code.' }}</p>
          </div>

          <div class="session-card" *ngFor="let s of sessions" (click)="joinById(s)">
            <div class="sc-top">
              <span class="sc-title">{{ s.scenarioTitle }}</span>
              <span class="chip" [class]="statusClass(s.status)">{{ s.status }}</span>
            </div>
            <div class="sc-meta text-muted">
              <span><mat-icon style="font-size:14px;vertical-align:middle">person</mat-icon> {{ s.facilitatorName }}</span>
              <span><mat-icon style="font-size:14px;vertical-align:middle">group</mat-icon> {{ s.participantCount }}/{{ s.requiredPlayers }}</span>
              <span><mat-icon style="font-size:14px;vertical-align:middle">loop</mat-icon> Round {{ s.currentRound }}/{{ s.totalRounds }}</span>
            </div>
            <div class="sc-code text-muted">Code: <strong>{{ s.code }}</strong></div>
          </div>
        </div>

        <!-- Right: Actions -->
        <div class="actions-panel">
          <!-- Join by Code -->
          <mat-card>
            <mat-card-header><mat-card-title>Join by Code</mat-card-title></mat-card-header>
            <mat-card-content>
              <form [formGroup]="joinForm" (ngSubmit)="joinByCode()">
                <mat-form-field appearance="outline">
                  <mat-label>Session Code</mat-label>
                  <input matInput formControlName="code" placeholder="e.g. ABC123" style="text-transform:uppercase">
                </mat-form-field>
                <button mat-flat-button color="primary" class="w-full mt-16" type="submit" [disabled]="joinForm.invalid || joining">
                  {{ joining ? 'Joining...' : 'Join Session' }}
                </button>
              </form>
            </mat-card-content>
          </mat-card>

          <!-- Create Scenario (Facilitator only) -->
          <mat-card *ngIf="isFacilitator" class="mt-16">
            <mat-card-header><mat-card-title>Create Scenario</mat-card-title></mat-card-header>
            <mat-card-content>
              <form [formGroup]="newScenarioForm" (ngSubmit)="createScenario()">
                <mat-form-field appearance="outline">
                  <mat-label>Title</mat-label>
                  <input matInput formControlName="title" placeholder="Scenario title">
                </mat-form-field>
                <mat-form-field appearance="outline" class="mt-16">
                  <mat-label>Description</mat-label>
                  <textarea matInput formControlName="description" rows="3"></textarea>
                </mat-form-field>

                <div class="roles-group">
                  <div class="roles-header">
                    <span>Roles</span>
                    <button mat-flat-button color="primary" type="button" (click)="addRole()">+ Add role</button>
                  </div>
                  <div class="role-card" *ngFor="let role of roleControls.controls; let i = index" [formGroupName]="i">
                    <div class="role-row">
                      <mat-form-field appearance="outline" class="flex-1">
                        <mat-label>Role name</mat-label>
                        <input matInput formControlName="name" placeholder="e.g. Buyer">
                      </mat-form-field>
                      <button mat-icon-button color="warn" type="button" (click)="removeRole(i)" [disabled]="roleControls.length <= 1" matTooltip="Remove role">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </div>
                    <mat-form-field appearance="outline">
                      <mat-label>Public description</mat-label>
                      <input matInput formControlName="publicDescription">
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Secret objectives</mat-label>
                      <textarea matInput formControlName="secretObjectives" rows="2"></textarea>
                    </mat-form-field>
                    <mat-form-field appearance="outline">
                      <mat-label>Constraints</mat-label>
                      <textarea matInput formControlName="constraints" rows="2"></textarea>
                    </mat-form-field>
                  </div>
                </div>

                <button mat-flat-button color="accent" class="w-full mt-16" type="submit" [disabled]="newScenarioForm.invalid || creatingScenario">
                  {{ creatingScenario ? 'Creating...' : '+ Create Scenario' }}
                </button>
              </form>
            </mat-card-content>
          </mat-card>

          <!-- Create Session (Facilitator only) -->
          <mat-card *ngIf="isFacilitator" class="mt-16">
            <mat-card-header><mat-card-title>Create Session</mat-card-title></mat-card-header>
            <mat-card-content>
              <form [formGroup]="createForm" (ngSubmit)="createSession()">
                <mat-form-field appearance="outline">
                  <mat-label>Scenario</mat-label>
                  <mat-select formControlName="scenarioId">
                    <mat-option *ngFor="let sc of scenarios" [value]="sc.id">{{ sc.title }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" class="mt-16">
                  <mat-label>Rounds</mat-label>
                  <input matInput type="number" formControlName="totalRounds" min="1" max="10">
                </mat-form-field>
                <mat-form-field appearance="outline" class="mt-16">
                  <mat-label>Round duration (seconds)</mat-label>
                  <input matInput type="number" formControlName="roundDurationSeconds" min="60">
                </mat-form-field>
                <button mat-flat-button color="accent" class="w-full mt-16" type="submit" [disabled]="createForm.invalid || creating">
                  {{ creating ? 'Creating...' : '+ Create Session' }}
                </button>
              </form>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .lobby-layout { min-height: 100vh; display: flex; flex-direction: column; background: var(--tf-bg); }
    .lobby-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px 32px;
      background: var(--tf-surface);
      border-bottom: 1px solid var(--tf-border);
    }
    .brand { font-family: 'Space Grotesk', sans-serif; font-size: 20px; font-weight: 700; color: var(--tf-accent-light); }
    .brand span { margin-left: 6px; }
    .header-right { display: flex; align-items: center; gap: 12px; }
    .user-pill {
      display: flex; align-items: center; gap: 8px;
      padding: 6px 14px; background: var(--tf-surface-2);
      border: 1px solid var(--tf-border); border-radius: 20px;
      font-size: 13px; color: var(--tf-text-muted);
    }
    .role-dot {
      width: 8px; height: 8px; border-radius: 50%; background: var(--tf-success);
      &.facilitator { background: var(--tf-accent-light); }
    }
    .lobby-body { display: flex; gap: 24px; padding: 32px; flex: 1; }
    .sessions-panel { flex: 1; }
    .panel-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .panel-header h2 { font-size: 18px; }
    .actions-panel { width: 320px; }
    .empty-state {
      text-align: center; padding: 60px 20px;
      color: var(--tf-text-muted); border: 1px dashed var(--tf-border); border-radius: var(--tf-radius);
      mat-icon { font-size: 48px; width: 48px; height: 48px; margin-bottom: 12px; opacity: 0.3; }
      p { line-height: 1.8; font-size: 13px; }
    }
    .session-card {
      padding: 16px 20px; margin-bottom: 12px;
      background: var(--tf-surface); border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius); cursor: pointer; transition: border-color .2s, background .2s;
      &:hover { border-color: var(--tf-accent); background: var(--tf-surface-2); }
    }
    .sc-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .sc-title { font-weight: 600; font-size: 15px; }
    .sc-meta { display: flex; gap: 16px; font-size: 12px; margin-bottom: 6px;
      mat-icon { margin-right: 2px; }
    }
    .sc-code { font-size: 12px; }
    mat-card-title { font-size: 16px !important; font-weight: 600 !important; color: var(--tf-text) !important; }
  `]
})
export class LobbyComponent implements OnInit {
  private sessionSvc = inject(SessionService);
  private scenarioSvc = inject(ScenarioService);
  private authSvc = inject(AuthService);
  private router = inject(Router);
  private snack = inject(MatSnackBar);
  fb = inject(FormBuilder);

  sessions: SessionList[] = [];
  scenarios: Scenario[] = [];
  loading = false; joining = false; creating = false;
  user = this.authSvc.currentUser;
  isFacilitator = this.user?.role === UserRole.Facilitator;

  joinForm = this.fb.group({ code: ['', [Validators.required, Validators.minLength(6)]] });
  createForm = this.fb.group({
    scenarioId: ['', Validators.required],
    totalRounds: [3, Validators.required],
    roundDurationSeconds: [300, Validators.required]
  });

  creatingScenario = false;
  newScenarioForm = this.fb.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    roles: this.fb.array([this.createRoleGroup(), this.createRoleGroup()])
  });

  get roleControls() {
    return this.newScenarioForm.get('roles') as FormArray;
  }

  createRoleGroup() {
    return this.fb.group({
      name: ['', Validators.required],
      publicDescription: [''],
      secretObjectives: [''],
      constraints: ['']
    });
  }

  addRole() {
    this.roleControls.push(this.createRoleGroup());
  }

  removeRole(index: number) {
    if (this.roleControls.length <= 1) return;
    this.roleControls.removeAt(index);
  }

  ngOnInit() {
    this.loadSessions();
    if (this.isFacilitator) this.scenarioSvc.getAll().subscribe(s => this.scenarios = s);
  }

  loadSessions() {
    this.loading = true;
    this.sessionSvc.getActive().subscribe({ next: s => { this.sessions = s; this.loading = false; }, error: () => this.loading = false });
  }

  joinByCode() {
    if (this.joinForm.invalid) return;
    this.joining = true;
    const code = this.joinForm.value.code!.toUpperCase();
    this.sessionSvc.join(code).subscribe({
      next: (r) => this.router.navigate(['/session', r.sessionId]),
      error: (e) => { this.snack.open(e.error?.error ?? 'Failed to join', 'Close', { duration: 3000 }); this.joining = false; }
    });
  }

  joinById(s: SessionList) {
    this.sessionSvc.join(s.code).subscribe({
      next: (r) => this.router.navigate(['/session', r.sessionId]),
      error: () => this.router.navigate(['/session', s.id])
    });
  }

  createSession() {
    if (this.createForm.invalid) return;
    this.creating = true;
    this.sessionSvc.create(this.createForm.value as any).subscribe({
      next: (s) => { this.creating = false; this.loadSessions(); this.snack.open(`Session created! Code: ${s.code}`, 'OK', { duration: 5000 }); },
      error: (e) => { this.snack.open(e.error?.error ?? 'Failed', 'Close', { duration: 3000 }); this.creating = false; }
    });
  }

  createScenario() {
    if (this.newScenarioForm.invalid) return;
    this.creatingScenario = true;
    this.scenarioSvc.create(this.newScenarioForm.value as CreateScenario).subscribe({
      next: (s) => {
        this.creatingScenario = false;
        this.scenarios = [...this.scenarios, s];
        this.snack.open('Scenario created successfully!', 'OK', { duration: 4000 });
        this.newScenarioForm.reset({ title: '', description: '', roles: [] });
        // ensure at least two roles remain
        this.roleControls.clear();
        this.addRole();
        this.addRole();
      },
      error: (e) => {
        this.snack.open(e.error?.error ?? 'Failed to create scenario', 'Close', { duration: 3000 });
        this.creatingScenario = false;
      }
    });
  }

  statusClass(s: SessionStatus) {
    return { [SessionStatus.Waiting]: 'pending', [SessionStatus.Active]: 'accepted', [SessionStatus.Completed]: 'rejected' }[s];
  }

  logout() { this.authSvc.logout(); this.router.navigate(['/auth/login']); }
}
