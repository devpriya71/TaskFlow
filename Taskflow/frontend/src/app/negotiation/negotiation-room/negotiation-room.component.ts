import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService, SessionService, NegotiationHubService, OfferService, ChatService } from '../../core/services/services';
import { SessionDetail, Offer, ChatMessage, OfferStatus, ConcessionLevel, ScenarioRole, Participant } from '../../shared/models/models';

@Component({
  selector: 'app-negotiation-room',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatCardModule, MatButtonModule,
    MatInputModule, MatFormFieldModule, MatSelectModule, MatIconModule,
    MatSnackBarModule, MatTooltipModule, MatProgressBarModule],
  template: `
    <div class="room" *ngIf="session; else loading">
      <!-- Fixed Header -->
      <header class="room-header">
        <div class="header-left">
          <span class="session-code">{{ session.code }}</span>
          <span class="scenario-title">{{ session.scenarioTitle }}</span>
        </div>
        <div class="header-center">
          <div class="round-info">Round {{ session.currentRound }}/{{ session.totalRounds }}</div>
          <div class="timer" [class.warning]="timerSecs <= 60 && timerSecs > 0" [class.danger]="timerSecs <= 20 && timerSecs > 0">
            <mat-icon style="font-size:16px;vertical-align:middle">timer</mat-icon>
            {{ formatTime(timerSecs) }}
          </div>
        </div>
        <div class="header-right">
          <div class="conn-dot" [class.connected]="connected$ | async" [matTooltip]="(connected$ | async) ? 'Connected' : 'Disconnected'"></div>
          <button mat-stroked-button (click)="goToResults()">View Results</button>
          <button mat-icon-button (click)="goLobby()" matTooltip="Back to Lobby"><mat-icon>exit_to_app</mat-icon></button>
        </div>
      </header>

      <!-- Three-column layout -->
      <div class="columns">
        <!-- LEFT: Role & Participants -->
        <div class="col col-left">
          <div class="role-card" *ngIf="myRole">
            <div class="role-badge">{{ myRole.name }}</div>
            <p class="role-desc">{{ myRole.publicDescription }}</p>
            <div class="objectives">
              <div class="obj-header">🎯 Secret Objectives</div>
              <pre class="obj-text">{{ myRole.secretObjectives }}</pre>
            </div>
            <div class="constraints">
              <div class="obj-header">⚠️ Constraints</div>
              <pre class="obj-text">{{ myRole.constraints }}</pre>
            </div>
          </div>

          <div class="participants-section">
            <div class="section-label">Participants</div>
            <div class="participant" *ngFor="let p of session.participants">
              <div class="p-avatar">{{ p.displayName[0] }}</div>
              <div class="p-info">
                <div class="p-name">{{ p.displayName }} <span class="you-tag" *ngIf="p.isYou">you</span></div>
                <div class="p-role text-muted">{{ p.roleName }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- CENTER: Offers Timeline -->
        <div class="col col-center">
          <div class="section-label">Offers Timeline</div>
          <div class="empty-offers" *ngIf="(offers$ | async)?.length === 0">
            <mat-icon>handshake</mat-icon>
            <p>No offers yet. Be the first to make a move.</p>
          </div>
          <div class="offer-card" *ngFor="let offer of (offers$ | async)" [class]="'offer-' + offer.status.toLowerCase()">
            <div class="offer-header">
              <span class="offer-route"><strong>{{ offer.fromRoleName }}</strong> → {{ offer.toRoleName }}</span>
              <span class="chip" [class]="offer.status.toLowerCase()">{{ offer.status }}</span>
            </div>
            <div class="offer-summary">{{ offer.summary }}</div>
            <div class="offer-details text-muted" *ngIf="offer.details">{{ offer.details }}</div>
            <div class="offer-meta text-muted">
              <span class="concession-badge" [class]="offer.concessionLevel.toLowerCase()">{{ offer.concessionLevel }}</span>
              <span>Round {{ offer.round }} · {{ offer.createdAt | date:'HH:mm' }}</span>
            </div>
            <div class="offer-actions" *ngIf="offer.status === 'Pending' && canRespond(offer)">
              <button mat-stroked-button color="primary" (click)="respond(offer, 'Accepted')">Accept</button>
              <button mat-stroked-button color="warn" (click)="respond(offer, 'Rejected')">Reject</button>
              <button mat-stroked-button (click)="counterOffer(offer)">Counter</button>
            </div>
          </div>
        </div>

        <!-- RIGHT: Chat + New Offer -->
        <div class="col col-right">
          <!-- Chat -->
          <div class="chat-section">
            <div class="section-label">Chat</div>
            <div class="chat-messages" #chatContainer>
              <div class="chat-empty" *ngIf="(messages$ | async)?.length === 0">
                <span class="text-muted">No messages yet...</span>
              </div>
              <div class="msg" *ngFor="let m of (messages$ | async)" [class.mine]="m.userName === currentUser?.displayName">
                <div class="msg-meta">{{ m.userName }} · {{ m.createdAt | date:'HH:mm' }}</div>
                <div class="msg-bubble">{{ m.text }}</div>
              </div>
            </div>
            <div class="chat-input">
              <input class="chat-field" [formControl]="chatCtrl" placeholder="Message..." (keyup.enter)="sendChat()">
              <button mat-icon-button (click)="sendChat()" [disabled]="!chatCtrl.value">
                <mat-icon>send</mat-icon>
              </button>
            </div>
          </div>

          <!-- New Offer Form -->
          <div class="offer-form-section">
            <div class="section-label">Send Offer</div>
            <form [formGroup]="offerForm" (ngSubmit)="sendOffer()">
              <mat-form-field appearance="outline">
                <mat-label>Summary *</mat-label>
                <input matInput formControlName="summary" placeholder="Brief proposal summary">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Details</mat-label>
                <textarea matInput formControlName="details" rows="2" placeholder="Additional terms..."></textarea>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>To</mat-label>
                <mat-select formControlName="toRoleName">
                  <mat-option value="All">All Parties</mat-option>
                  <mat-option *ngFor="let r of otherRoles" [value]="r.name">{{ r.name }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Stance</mat-label>
                <mat-select formControlName="concessionLevel">
                  <mat-option value="Hard">Hard — firm position</mat-option>
                  <mat-option value="Balanced">Balanced — open to negotiation</mat-option>
                  <mat-option value="Soft">Soft — willing to concede</mat-option>
                </mat-select>
              </mat-form-field>
              <button mat-flat-button color="primary" class="w-full" type="submit" [disabled]="offerForm.invalid || sending">
                {{ sending ? 'Sending...' : 'Send Offer' }}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <ng-template #loading>
      <div style="display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:16px">
        <mat-progress-bar mode="indeterminate" style="width:300px"></mat-progress-bar>
        <span class="text-muted">Loading session...</span>
      </div>
    </ng-template>
  `,
  styles: [`
    .room { height: 100vh; display: flex; flex-direction: column; background: var(--tf-bg); overflow: hidden; }

    .room-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 24px; background: var(--tf-surface);
      border-bottom: 1px solid var(--tf-border); flex-shrink: 0;
    }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .session-code { font-family: monospace; background: var(--tf-surface-2); padding: 4px 10px; border-radius: 6px; font-size: 13px; color: var(--tf-accent-light); }
    .scenario-title { font-weight: 600; font-size: 15px; }
    .header-center { display: flex; align-items: center; gap: 16px; }
    .round-info { font-size: 13px; color: var(--tf-text-muted); }
    .timer { display: flex; align-items: center; gap: 4px; font-family: monospace; font-size: 18px; font-weight: 700; color: var(--tf-success); transition: color .5s;
      &.warning { color: var(--tf-warning); }
      &.danger { color: var(--tf-danger); animation: pulse 1s infinite; }
    }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
    .header-right { display: flex; align-items: center; gap: 12px; }
    .conn-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--tf-danger); transition: background .5s;
      &.connected { background: var(--tf-success); }
    }

    .columns { display: flex; flex: 1; overflow: hidden; gap: 0; }
    .col { overflow-y: auto; padding: 20px; border-right: 1px solid var(--tf-border);
      &:last-child { border-right: none; }
    }
    .col-left  { width: 260px; flex-shrink: 0; }
    .col-center{ flex: 1; }
    .col-right { width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 0; }

    .section-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: var(--tf-text-muted); margin-bottom: 12px; }

    /* Role card */
    .role-card { background: var(--tf-surface); border: 1px solid var(--tf-border); border-radius: var(--tf-radius); padding: 16px; margin-bottom: 16px; }
    .role-badge { display: inline-block; background: var(--tf-accent); color: #fff; padding: 4px 12px; border-radius: 20px; font-weight: 600; font-size: 13px; margin-bottom: 10px; }
    .role-desc { font-size: 13px; color: var(--tf-text-muted); margin-bottom: 12px; }
    .objectives, .constraints { margin-top: 10px; }
    .obj-header { font-size: 12px; font-weight: 600; margin-bottom: 4px; }
    .obj-text { font-size: 12px; color: var(--tf-text-muted); white-space: pre-wrap; font-family: inherit; }

    /* Participants */
    .participants-section { }
    .participant { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--tf-border);
      &:last-child { border-bottom: none; }
    }
    .p-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--tf-accent); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; flex-shrink: 0; }
    .p-name { font-size: 13px; font-weight: 500; }
    .p-role { font-size: 11px; }
    .you-tag { background: var(--tf-accent); color: #fff; padding: 1px 6px; border-radius: 10px; font-size: 10px; margin-left: 6px; }

    /* Offer cards */
    .empty-offers { text-align: center; padding: 40px; color: var(--tf-text-muted); border: 1px dashed var(--tf-border); border-radius: var(--tf-radius);
      mat-icon { font-size: 40px; width: 40px; height: 40px; opacity: 0.3; display: block; margin: 0 auto 12px; }
      p { font-size: 13px; }
    }
    .offer-card {
      background: var(--tf-surface); border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius); padding: 14px 16px; margin-bottom: 12px;
      border-left: 3px solid var(--tf-border);
      &.offer-pending  { border-left-color: var(--tf-warning); }
      &.offer-accepted { border-left-color: var(--tf-success); }
      &.offer-rejected { border-left-color: var(--tf-danger); }
      &.offer-countered{ border-left-color: var(--tf-accent); }
    }
    .offer-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .offer-route { font-size: 12px; color: var(--tf-text-muted); }
    .offer-summary { font-weight: 600; font-size: 14px; margin-bottom: 4px; }
    .offer-details { font-size: 12px; margin-bottom: 8px; }
    .offer-meta { display: flex; align-items: center; justify-content: space-between; font-size: 11px; }
    .offer-actions { display: flex; gap: 8px; margin-top: 12px; }
    .concession-badge { padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 600; text-transform: uppercase;
      &.hard     { background: rgba(239,68,68,.15);  color: #ef4444; }
      &.balanced { background: rgba(108,99,255,.15); color: #8b85ff; }
      &.soft     { background: rgba(34,197,94,.15);  color: #22c55e; }
    }

    /* Chat */
    .chat-section { display: flex; flex-direction: column; height: 40%; border-bottom: 1px solid var(--tf-border); padding: 16px; }
    .chat-messages { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .chat-empty { display: flex; align-items: center; justify-content: center; height: 100%; font-size: 12px; }
    .msg { display: flex; flex-direction: column; max-width: 85%;
      &.mine { align-self: flex-end; .msg-bubble { background: var(--tf-accent); color: #fff; } }
    }
    .msg-meta { font-size: 10px; color: var(--tf-text-muted); margin-bottom: 2px; }
    .msg-bubble { background: var(--tf-surface-2); border-radius: 10px; padding: 8px 12px; font-size: 13px; word-break: break-word; }
    .chat-input { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
    .chat-field { flex: 1; background: var(--tf-surface-2); border: 1px solid var(--tf-border); border-radius: 8px; padding: 10px 14px; color: var(--tf-text); font-size: 13px; outline: none;
      &:focus { border-color: var(--tf-accent); }
    }

    /* New Offer form */
    .offer-form-section { flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 0; }
    .offer-form-section form { display: flex; flex-direction: column; gap: 4px; }
  `]
})
export class NegotiationRoomComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private sessionSvc = inject(SessionService);
  private offerSvc = inject(OfferService);
  private chatSvc = inject(ChatService);
  hub = inject(NegotiationHubService);
  private snack = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);
  fb = inject(FormBuilder);

  session: SessionDetail | null = null;
  myRole: ScenarioRole | null = null;
  otherRoles: ScenarioRole[] = [];
  currentUser = this.auth.currentUser;
  timerSecs = 0;
  sending = false;

  offers$ = this.hub.offers$;
  messages$ = this.hub.messages$;
  connected$ = this.hub.connected$;

  chatCtrl = this.fb.control('');
  offerForm = this.fb.group({
    summary: ['', Validators.required],
    details: [''],
    toRoleName: ['All'],
    concessionLevel: ['Balanced', Validators.required]
  });

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.sessionSvc.getById(id).subscribe(async s => {
      this.session = s;
      const me = s.participants.find((p: Participant) => p.isYou);
      const myRoleName = me?.roleName;
      this.myRole = s.roles.find((r: ScenarioRole) => r.name === myRoleName) ?? null;
      this.otherRoles = s.roles.filter((r: ScenarioRole) => r.name !== myRoleName);

      const [offers, messages] = await Promise.all([
        this.offerSvc.getAll(id).toPromise().then(r => r ?? []),
        this.chatSvc.getAll(id).toPromise().then(r => r ?? [])
      ]);

      await this.hub.connect(id, offers, messages);

      // start local countdown
      this.timerSecs = s.roundDurationSeconds;
      const interval = setInterval(() => {
        if (this.timerSecs > 0) this.timerSecs--;
        else clearInterval(interval);
      }, 1000);
    });
  }

  canRespond(offer: Offer): boolean {
    const me = this.session?.participants.find(p => p.isYou);
    return offer.toRoleName === 'All' || offer.toRoleName === me?.roleName;
  }

  respond(offer: Offer, status: string) {
    this.hub.respondToOffer(this.session!.id, offer.id, status);
  }

  counterOffer(offer: Offer) {
    this.offerForm.patchValue({ summary: `Counter to: ${offer.summary}`, toRoleName: offer.fromRoleName });
    this.snack.open('Counter-offer pre-filled. Edit and send below.', 'OK', { duration: 3000 });
  }

  sendOffer() {
    if (this.offerForm.invalid || !this.session) return;
    this.sending = true;
    this.hub.sendOffer(this.session.id, this.offerForm.value).then(() => {
      this.offerForm.reset({ toRoleName: 'All', concessionLevel: 'Balanced' });
      this.sending = false;
    }).catch(e => { this.snack.open(e.message ?? 'Failed', 'Close', { duration: 3000 }); this.sending = false; });
  }

  sendChat() {
    const text = this.chatCtrl.value?.trim();
    if (!text || !this.session) return;
    this.hub.sendChat(this.session.id, text);
    this.chatCtrl.reset();
  }

  formatTime(secs: number): string {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  goToResults() { this.router.navigate(['/session', this.session?.id, 'results']); }
  goLobby() { this.hub.disconnect(); this.router.navigate(['/lobby']); }

  async ngOnDestroy() { await this.hub.disconnect(); }
}
