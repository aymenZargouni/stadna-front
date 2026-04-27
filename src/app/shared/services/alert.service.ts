import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface AlertOptions {
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AlertService {
  private alertSubject = new BehaviorSubject<AlertOptions | null>(null);
  private confirmSubject = new BehaviorSubject<ConfirmOptions | null>(null);
  private confirmResolver: ((value: boolean) => void) | null = null;

  constructor() {}

  getAlert(): Observable<AlertOptions | null> {
    return this.alertSubject.asObservable();
  }

  getConfirm(): Observable<ConfirmOptions | null> {
    return this.confirmSubject.asObservable();
  }

  showAlert(title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'error'): void {
    this.alertSubject.next({ title, message, type });
  }

  clearAlert(): void {
    this.alertSubject.next(null);
  }

  confirm(title: string, message: string, confirmText: string = 'Confirm', cancelText: string = 'Cancel'): Promise<boolean> {
    this.confirmSubject.next({ title, message, confirmText, cancelText });
    return new Promise((resolve) => {
      this.confirmResolver = resolve;
    });
  }

  resolveConfirm(result: boolean): void {
    if (this.confirmResolver) {
      this.confirmResolver(result);
      this.confirmResolver = null;
    }
    this.confirmSubject.next(null);
  }
}
