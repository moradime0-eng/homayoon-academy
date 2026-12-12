import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDto } from '../gateway.models';
import { GatewaySkeleton } from '../components/gateway-skeleton';

interface SettlementConfig {
  settlementAccount: string;
  settlementDelay: number;
  feeModel: string;
  feePercent: number;
  feeFlat: number;
  autoSettle: boolean;
  settleSchedule: string;
  currency: string;
  [key: string]: string | number | boolean;
}

@Component({
  selector: 'app-gateway-settlement',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, FormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatSlideToggleModule, MatSnackBarModule, GatewaySkeleton
  ],
  templateUrl: './gateway-settlement.html',
  styleUrl: './gateway-settlement.scss'
})
export class GatewaySettlement implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateway = signal<GatewayDto | null>(null);
  readonly config = signal<SettlementConfig>({
    settlementAccount: '', settlementDelay: 24, feeModel: 'percent',
    feePercent: 1, feeFlat: 0, autoSettle: true, settleSchedule: 'daily', currency: 'IRT'
  });

  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.get(this.id).subscribe({
      next: (res) => {
        this.gateway.set(res.data.gateway);
        this.config.set({
          settlementAccount: res.data.gateway.settlementAccount,
          settlementDelay: res.data.gateway.settlementDelay,
          feeModel: res.data.gateway.feeModel,
          feePercent: 1, feeFlat: 0, autoSettle: true, settleSchedule: 'daily', currency: res.data.gateway.supportedCurrencies[0] ?? 'IRT'
        });
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  save(): void {
    this.api.updateSettlementConfig(this.id, this.config()).subscribe({
      next: () => this.snack.open(this.translate.instant('gateway.settlement.saved'), '', { duration: 2500 }),
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }
}
