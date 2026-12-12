import { Component, Input, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationResult } from '../operations.models';
import { OpsJsonViewer } from './json-viewer';

type Tab = 'request' | 'response' | 'raw' | 'headers' | 'metadata';

@Component({
  selector: 'ops-request-inspector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, TranslatePipe, OpsJsonViewer],
  template: `
    @if (result) {
      <div class="ins">
        <div class="ins__tabs">
          @for (t of tabs; track t) {
            <button class="ins__tab" [class.ins__tab--active]="active() === t" (click)="active.set(t)">
              {{ ('gateway.ops.inspector.tab.' + t) | translate }}
            </button>
          }
        </div>
        <div class="ins__body">
          @switch (active()) {
            @case ('request') {
              <ops-json-viewer [value]="result.formattedRequest ?? {}" lang="Request" />
            }
            @case ('response') {
              <ops-json-viewer [value]="result.formattedResponse ?? result.rawResponse ?? {}" lang="Response" />
            }
            @case ('raw') {
              <ops-json-viewer [value]="result.rawResponse ?? {}" lang="Raw" />
            }
            @case ('headers') {
              <ops-json-viewer [value]="result.headers ?? {}" lang="Headers" />
            }
            @case ('metadata') {
              <ops-json-viewer [value]="result.metadata ?? {}" lang="Metadata" />
            }
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .ins__tabs { display: flex; gap: 4px; border-bottom: 1px solid #e8ecf1; margin-bottom: 14px; overflow-x: auto; }
    .ins__tab { border: none; background: transparent; padding: 10px 14px; cursor: pointer; font-size: 0.82rem; font-weight: 600; color: #64748b; border-bottom: 2px solid transparent; white-space: nowrap; }
    .ins__tab--active { color: #00a86b; border-bottom-color: #00a86b; }
  `]
})
export class OpsRequestInspector {
  @Input() result: OperationResult | null = null;
  readonly tabs: Tab[] = ['request', 'response', 'raw', 'headers', 'metadata'];
  readonly active = signal<Tab>('response');
}
