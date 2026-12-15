import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, signal, viewChild } from '@angular/core';

/** One independently scrollable RTL row. Project cards directly into the track. */
@Component({
  selector: 'app-card-rail',
  standalone: true,
  template: `
    @if (canGoBack() || canGoForward()) {
      <div class="controls" dir="rtl">
        <button type="button" [disabled]="!canGoBack()" [attr.aria-label]="label() + '، قبلی'" (click)="move(1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8"/></svg></button>
        <button type="button" [disabled]="!canGoForward()" [attr.aria-label]="label() + '، بعدی'" (click)="move(-1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4-8 8 8 8"/></svg></button>
      </div>
    }
    <div #track class="track" dir="rtl" tabindex="0" role="region" [attr.aria-label]="label()" (scroll)="measure()"><ng-content /></div>
  `,
  styles: `
    :host { display:block; min-width:0; }
    .controls { display:flex; justify-content:flex-end; gap:.5rem; }
    button { width:40px; height:40px; display:grid; place-items:center; border:1px solid var(--border-color,#ddd); border-radius:10px; background:var(--bg-surface,#fff); color:inherit; cursor:pointer; }
    button:disabled { opacity:.35; cursor:default; }
    svg { width:17px; fill:none; stroke:currentColor; stroke-width:2; }
    .track { display:grid; grid-auto-flow:column; grid-auto-columns:min(84%,max(270px,calc((100% - 48px)/4))); gap:16px; overflow-x:auto; overscroll-behavior-x:contain; padding:12px 0 20px; scroll-snap-type:x proximity; scrollbar-width:none; }
    .track::-webkit-scrollbar { display:none; }
  `,
})
export class CardRailComponent {
  readonly label = input.required<string>();
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  readonly canGoBack = signal(false);
  readonly canGoForward = signal(false);
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.track().nativeElement;
      const resize = new ResizeObserver(() => this.measure());
      const changes = new MutationObserver(() => this.measure());
      resize.observe(el);
      changes.observe(el, { childList:true });
      this.measure();
      destroy.onDestroy(() => { resize.disconnect(); changes.disconnect(); });
    });
  }
  measure() {
    const el = this.track().nativeElement;
    const offset = -el.scrollLeft;
    this.canGoBack.set(offset > 1);
    this.canGoForward.set(offset < el.scrollWidth - el.clientWidth - 1);
  }
  move(direction: 1 | -1) {
    const el = this.track().nativeElement;
    const step = (el.firstElementChild?.getBoundingClientRect().width || el.clientWidth) + parseFloat(getComputedStyle(el).columnGap);
    el.scrollBy({ left: direction * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
}
