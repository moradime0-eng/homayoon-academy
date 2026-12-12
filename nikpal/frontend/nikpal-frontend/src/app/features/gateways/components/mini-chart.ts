import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ChartPoint {
  t: string;
  value: number;
}

// Lightweight dependency-free SVG charts (line / area / bar) for dashboards.
@Component({
  selector: 'mini-chart',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart" [attr.aria-label]="label">
      <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" preserveAspectRatio="none" class="chart__svg">
        @if (type === 'bar') {
          @for (bar of bars; track $index) {
            <rect
              [attr.x]="bar.x"
              [attr.y]="bar.y"
              [attr.width]="bar.w"
              [attr.height]="bar.h"
              [attr.fill]="color"
              rx="3"
              class="bar"
            />
          }
        } @else {
          <polygon [attr.points]="areaPoints" [attr.fill]="fill" class="area" />
          <polyline [attr.points]="linePoints" fill="none" [attr.stroke]="color" stroke-width="2.5" class="line" />
          @for (pt of points; track $index) {
            <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="3" [attr.fill]="color" class="dot" />
          }
        }
      </svg>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .chart { width: 100%; }
    .chart__svg { width: 100%; height: 100%; display: block; }
    .area { opacity: 0.18; }
    .line { stroke-linejoin: round; stroke-linecap: round; }
    .dot { opacity: 0.9; }
    .bar { opacity: 0.85; transition: opacity 0.2s; }
    .bar:hover { opacity: 1; }
  `]
})
export class MiniChart {
  @Input() type: 'line' | 'area' | 'bar' = 'area';
  @Input() data: ChartPoint[] = [];
  @Input() color = '#00a86b';
  @Input() label = 'chart';
  @Input() width = 320;
  @Input() height = 120;

  get max(): number {
    return Math.max(1, ...this.data.map((d) => d.value));
  }

  get points(): { x: number; y: number }[] {
    const n = this.data.length || 1;
    const pad = 6;
    return this.data.map((d, i) => ({
      x: pad + (i * (this.width - pad * 2)) / Math.max(1, n - 1),
      y: this.height - pad - (d.value / this.max) * (this.height - pad * 2)
    }));
  }

  get linePoints(): string {
    return this.points.map((p) => `${p.x},${p.y}`).join(' ');
  }

  get areaPoints(): string {
    const pts = this.points;
    if (!pts.length) return '';
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `${first.x},${this.height} ${this.linePoints} ${last.x},${this.height}`;
  }

  get fill(): string {
    return this.color;
  }

  get bars(): { x: number; y: number; w: number; h: number }[] {
    const n = this.data.length || 1;
    const pad = 6;
    const gap = 4;
    const w = (this.width - pad * 2) / n - gap;
    return this.data.map((d, i) => {
      const h = (d.value / this.max) * (this.height - pad * 2);
      return {
        x: pad + i * (w + gap),
        y: this.height - pad - h,
        w,
        h
      };
    });
  }
}
