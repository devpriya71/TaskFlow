import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { NgChartsModule } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { SessionService } from '../core/services/services';
import { Debrief } from '../shared/models/models';

@Component({
  selector: 'app-debrief',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatTableModule, NgChartsModule],
  template: `
    <div class="debrief" *ngIf="debrief; else loading">
      <header class="debrief-header">
        <button mat-icon-button (click)="back()"><mat-icon>arrow_back</mat-icon></button>
        <h1>Session Debrief</h1>
        <span class="outcome-badge" [class.deal]="debrief.dealReached">{{ debrief.outcome }}</span>
      </header>

      <div class="debrief-body">
        <!-- Summary cards -->
        <div class="summary-row">
          <div class="stat-card" [class.success]="debrief.dealReached">
            <div class="stat-icon">{{ debrief.dealReached ? '🤝' : '❌' }}</div>
            <div class="stat-label">Outcome</div>
            <div class="stat-value">{{ debrief.dealReached ? 'Deal Reached' : 'No Agreement' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📨</div>
            <div class="stat-label">Total Offers</div>
            <div class="stat-value">{{ debrief.allOffers.length }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">✅</div>
            <div class="stat-label">Accepted</div>
            <div class="stat-value">{{ countByStatus('Accepted') }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-label">Participants</div>
            <div class="stat-value">{{ debrief.playerStats.length }}</div>
          </div>
        </div>

        <div class="charts-row">
          <!-- Offers per role chart -->
          <mat-card class="chart-card">
            <mat-card-header><mat-card-title>Offers Sent per Role</mat-card-title></mat-card-header>
            <mat-card-content>
              <canvas baseChart [data]="offersChartData" [options]="barOptions" type="bar" style="max-height:220px"></canvas>
            </mat-card-content>
          </mat-card>

          <!-- Accepted vs Rejected -->
          <mat-card class="chart-card">
            <mat-card-header><mat-card-title>Offer Outcomes</mat-card-title></mat-card-header>
            <mat-card-content>
              <canvas baseChart [data]="outcomeChartData" [options]="barOptions" type="bar" style="max-height:220px"></canvas>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Player Stats Table -->
        <mat-card>
          <mat-card-header><mat-card-title>Player Statistics</mat-card-title></mat-card-header>
          <mat-card-content>
            <table mat-table [dataSource]="debrief.playerStats" class="stats-table w-full">
              <ng-container matColumnDef="player">
                <th mat-header-cell *matHeaderCellDef>Player</th>
                <td mat-cell *matCellDef="let p">{{ p.displayName }}</td>
              </ng-container>
              <ng-container matColumnDef="role">
                <th mat-header-cell *matHeaderCellDef>Role</th>
                <td mat-cell *matCellDef="let p"><span class="role-tag">{{ p.roleName }}</span></td>
              </ng-container>
              <ng-container matColumnDef="sent">
                <th mat-header-cell *matHeaderCellDef>Offers Sent</th>
                <td mat-cell *matCellDef="let p">{{ p.offersSent }}</td>
              </ng-container>
              <ng-container matColumnDef="accepted">
                <th mat-header-cell *matHeaderCellDef>Accepted</th>
                <td mat-cell *matCellDef="let p" style="color:var(--tf-success)">{{ p.offersAccepted }}</td>
              </ng-container>
              <ng-container matColumnDef="rejected">
                <th mat-header-cell *matHeaderCellDef>Rejected</th>
                <td mat-cell *matCellDef="let p" style="color:var(--tf-danger)">{{ p.offersRejected }}</td>
              </ng-container>
              <ng-container matColumnDef="messages">
                <th mat-header-cell *matHeaderCellDef>Messages</th>
                <td mat-cell *matCellDef="let p">{{ p.messagesSent }}</td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
          </mat-card-content>
        </mat-card>

        <!-- Offer Timeline -->
        <mat-card class="mt-16">
          <mat-card-header><mat-card-title>Offer Timeline</mat-card-title></mat-card-header>
          <mat-card-content>
            <div class="timeline">
              <div class="tl-item" *ngFor="let o of debrief.allOffers">
                <div class="tl-dot" [class]="o.status.toLowerCase()"></div>
                <div class="tl-content">
                  <span class="tl-route">{{ o.fromRoleName }} → {{ o.toRoleName }}</span>
                  <span class="tl-summary">{{ o.summary }}</span>
                  <span class="chip" [class]="o.status.toLowerCase()">{{ o.status }}</span>
                  <span class="text-muted tl-time">{{ o.createdAt | date:'HH:mm' }}</span>
                </div>
              </div>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>

    <ng-template #loading>
      <div style="display:flex;align-items:center;justify-content:center;height:100vh">
        <span class="text-muted">Loading results...</span>
      </div>
    </ng-template>
  `,
  styles: [`
    .debrief { min-height: 100vh; background: var(--tf-bg); }
    .debrief-header {
      display: flex; align-items: center; gap: 16px; padding: 20px 32px;
      background: var(--tf-surface); border-bottom: 1px solid var(--tf-border);
    }
    .debrief-header h1 { font-size: 20px; flex: 1; }
    .outcome-badge {
      padding: 6px 18px; border-radius: 20px; font-weight: 600; font-size: 14px;
      background: rgba(239,68,68,.15); color: var(--tf-danger);
      &.deal { background: rgba(34,197,94,.15); color: var(--tf-success); }
    }
    .debrief-body { padding: 32px; display: flex; flex-direction: column; gap: 24px; }

    .summary-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .stat-card {
      background: var(--tf-surface); border: 1px solid var(--tf-border); border-radius: var(--tf-radius);
      padding: 20px; text-align: center;
      &.success { border-color: rgba(34,197,94,.3); background: rgba(34,197,94,.05); }
    }
    .stat-icon { font-size: 28px; margin-bottom: 8px; }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: var(--tf-text-muted); }
    .stat-value { font-size: 24px; font-weight: 700; font-family: 'Space Grotesk', sans-serif; margin-top: 4px; }

    .charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .chart-card { }
    mat-card-title { font-size: 15px !important; font-weight: 600 !important; color: var(--tf-text) !important; }

    .stats-table { background: transparent !important; }
    .mat-mdc-header-cell { color: var(--tf-text-muted) !important; font-size: 12px !important; text-transform: uppercase; letter-spacing: 0.5px; }
    .mat-mdc-cell { color: var(--tf-text) !important; border-bottom-color: var(--tf-border) !important; }
    .role-tag { background: var(--tf-surface-2); padding: 2px 8px; border-radius: 10px; font-size: 12px; }

    .timeline { display: flex; flex-direction: column; gap: 0; }
    .tl-item { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--tf-border);
      &:last-child { border-bottom: none; }
    }
    .tl-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
      &.pending  { background: var(--tf-warning); }
      &.accepted { background: var(--tf-success); }
      &.rejected { background: var(--tf-danger); }
      &.countered{ background: var(--tf-accent); }
    }
    .tl-content { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; }
    .tl-route { color: var(--tf-text-muted); font-size: 11px; }
    .tl-summary { font-weight: 500; }
    .tl-time { font-size: 11px; margin-left: auto; }
  `]
})
export class DebriefComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sessionSvc = inject(SessionService);

  debrief: Debrief | null = null;
  columns = ['player', 'role', 'sent', 'accepted', 'rejected', 'messages'];

  offersChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  outcomeChartData: ChartData<'bar'> = { labels: [], datasets: [] };

  barOptions: ChartOptions<'bar'> = {
    responsive: true,
    plugins: { legend: { labels: { color: '#94a3b8' } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
      y: { ticks: { color: '#94a3b8', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } }
    }
  };

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.sessionSvc.getResults(id).subscribe(d => {
      this.debrief = d;
      this.buildCharts(d);
    });
  }

  buildCharts(d: Debrief) {
    this.offersChartData = {
      labels: d.offerCounts.map(o => o.roleName),
      datasets: [{
        label: 'Offers Sent',
        data: d.offerCounts.map(o => o.count),
        backgroundColor: 'rgba(108,99,255,0.6)',
        borderColor: '#6c63ff',
        borderWidth: 1
      }]
    };

    this.outcomeChartData = {
      labels: d.playerStats.map(p => p.roleName),
      datasets: [
        { label: 'Accepted', data: d.playerStats.map(p => p.offersAccepted), backgroundColor: 'rgba(34,197,94,0.6)', borderColor: '#22c55e', borderWidth: 1 },
        { label: 'Rejected', data: d.playerStats.map(p => p.offersRejected), backgroundColor: 'rgba(239,68,68,0.6)', borderColor: '#ef4444', borderWidth: 1 }
      ]
    };
  }

  countByStatus(status: string): number {
    return this.debrief?.allOffers.filter(o => o.status === status).length ?? 0;
  }

  back() { this.router.navigate(['/lobby']); }
}
