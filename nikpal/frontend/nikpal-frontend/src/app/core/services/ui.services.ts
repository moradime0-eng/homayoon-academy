import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private _loading = new BehaviorSubject<boolean>(false);
  readonly loading$: Observable<boolean> = this._loading.asObservable();
  show() { this._loading.next(true); }
  hide() { this._loading.next(false); }
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  success(message: string) { console.log('SUCCESS:', message); }
  error(message: string) { console.error('ERROR:', message); }
  info(message: string) { console.log('INFO:', message); }
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  async confirm(message: string): Promise<boolean> {
    return Promise.resolve(window.confirm(message));
  }
}
