import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil, finalize } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDto, GatewayFormValue } from '../gateway.models';
import { GatewayForm } from '../create/gateway-form';
import { GatewaySkeleton } from '../components/gateway-skeleton';

@Component({
  selector: 'app-gateway-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, TranslatePipe, MatButtonModule, MatIconModule, MatSnackBarModule, GatewayForm, GatewaySkeleton],
  templateUrl: './gateway-edit.html',
  styleUrl: './gateway-edit.scss'
})
export class GatewayEdit implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateway = signal<GatewayDto | null>(null);

  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.get(this.id).subscribe({
      next: (res) => this.gateway.set(res.data.gateway),
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 }),
      complete: () => this.loading.set(false)
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSaved(value: GatewayFormValue): void {
    this.api.update(this.id, value).subscribe({
      next: (res) => {
        this.snack.open(this.translate.instant('gateway.edit.updated'), '', { duration: 2500 });
        this.router.navigate(['/admin/gateways', res.data.gateway._id]);
      },
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }
}
