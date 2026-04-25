import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { DialogOptions, DialogState, DialogType } from '../models/dialog.model';

@Injectable({
  providedIn: 'root'
})
export class DialogService {
  private dialogState = new BehaviorSubject<DialogState>({
    show: false,
    title: '',
    message: '',
    type: 'info'
  });

  dialogState$ = this.dialogState.asObservable();

  constructor() {}

  /**
   * Display a simple alert dialog
   */
  alert(message: string, title: string = 'Notice', type: DialogType = 'info'): Promise<boolean> {
    return new Promise((resolve) => {
      this.dialogState.next({
        show: true,
        title,
        message,
        type,
        confirmText: 'OK',
        resolve
      });
    });
  }

  /**
   * Display a confirmation dialog with two buttons
   */
  confirm(message: string, title: string = 'Confirm', options: Partial<DialogOptions> = {}): Promise<boolean> {
    return new Promise((resolve) => {
      this.dialogState.next({
        show: true,
        title,
        message,
        type: options.type || 'confirm',
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        resolve
      });
    });
  }

  /**
   * Close the current dialog and resolve the promise
   */
  close(result: boolean) {
    const currentState = this.dialogState.value;
    if (currentState.resolve) {
      currentState.resolve(result);
    }
    this.dialogState.next({ ...currentState, show: false });
  }
}
