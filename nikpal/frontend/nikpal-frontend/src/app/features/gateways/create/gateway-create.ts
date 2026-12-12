import { CommonModule } from '@angular/common';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayFormValue } from '../gateway.models';
import { GatewayForm } from './gateway-form';

@Component({
  selector: 'app-gateway-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, TranslatePipe, MatButtonModule, MatIconModule, MatSnackBarModule, GatewayForm],
  templateUrl: './gateway-create.html',
  styleUrl: './gateway-create.scss'
})
export class GatewayCreate {
  private readonly api = inject(GatewayApiService);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  readonly submitting = signal(false);

  onSaved(value: GatewayFormValue): void {
    this.submitting.set(true);
    this.api.create(value).subscribe({
      next: (res) => {
        this.snack.open(this.translate.instant('gateway.create.created'), '', { duration: 2500 });
        this.router.navigate(['/admin/gateways', res.data.gateway._id]);
      },
      error: (err) => {
        this.submitting.set(false);
        this.snack.open(this.api.serverError(err), '', { duration: 3000 });
      }
    });
  }
}
