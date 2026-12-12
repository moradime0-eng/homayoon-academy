import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'ops-json-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule, TranslatePipe],
  template: `
    <div class="jv">
      <div class="jv__bar">
        <span class="jv__lang">{{ lang }}</span>
        <span class="jv__spacer"></span>
        <button mat-icon-button [matTooltip]="'gateway.ops.inspector.copy' | translate" (click)="copy()">
          <mat-icon>content_copy</mat-icon>
        </button>
        <button mat-icon-button [matTooltip]="'gateway.ops.inspector.download' | translate" (click)="download()">
          <mat-icon>download</mat-icon>
        </button>
        <button mat-icon-button [matTooltip]="(collapsed() ? 'gateway.ops.inspector.expand' : 'gateway.ops.inspector.collapse') | translate" (click)="toggle()">
          <mat-icon>{{ collapsed() ? 'unfold_more' : 'unfold_less' }}</mat-icon>
        </button>
      </div>
      <pre class="jv__code" [class.jv__code--collapsed]="collapsed()"><code [innerHTML]="highlighted()"></code></pre>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .jv { border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; background: #0f172a; }
    .jv__bar { display: flex; align-items: center; gap: 4px; padding: 6px 8px; background: #1e293b; }
    .jv__lang { font-size: 0.72rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; }
    .jv__spacer { flex: 1; }
    .jv__bar button { color: #cbd5e1; }
    .jv__code { margin: 0; padding: 14px 16px; max-height: 460px; overflow: auto; font-family: 'Roboto Mono', monospace; font-size: 0.8rem; line-height: 1.55; color: #e2e8f0; }
    .jv__code--collapsed { max-height: 120px; }
    :host ::ng-deep .tok-key { color: #7dd3fc; }
    :host ::ng-deep .tok-str { color: #86efac; }
    :host ::ng-deep .tok-num { color: #fca5a5; }
    :host ::ng-deep .tok-bool { color: #fcd34d; }
    :host ::ng-deep .tok-null { color: #94a3b8; }
  `]
})
export class OpsJsonViewer {
  @Input() value: unknown = null;
  @Input() lang = 'JSON';
  @Output() copied = new EventEmitter<void>();

  readonly collapsed = signal(false);
  private readonly raw = computed(() => {
    try {
      return JSON.stringify(this.value, null, 2);
    } catch {
      return String(this.value);
    }
  });

  readonly highlighted = computed(() => this.syntaxHighlight(this.raw()));

  toggle(): void {
    this.collapsed.update((c) => !c);
  }

  copy(): void {
    navigator.clipboard?.writeText(this.raw());
    this.copied.emit();
  }

  download(): void {
    const blob = new Blob([this.raw()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payload-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private syntaxHighlight(json: string): string {
    const escaped = json
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        let cls = 'tok-num';
        if (/^"/.test(match)) {
          cls = /:$/.test(match) ? 'tok-key' : 'tok-str';
        } else if (/true|false/.test(match)) {
          cls = 'tok-bool';
        } else if (/null/.test(match)) {
          cls = 'tok-null';
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  }
}
