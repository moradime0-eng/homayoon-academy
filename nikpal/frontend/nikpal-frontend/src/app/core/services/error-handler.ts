import { ErrorHandler, Injectable } from '@angular/core';
import { ToastService } from './ui.services';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private toast: ToastService) {}
  handleError(error: unknown): void {
    console.error(error);
    this.toast.error('خطای غیرمنتظره رخ داد.');
  }
}
