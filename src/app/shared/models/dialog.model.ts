export type DialogType = 'success' | 'error' | 'warning' | 'info' | 'confirm';

export interface DialogOptions {
  title: string;
  message: string;
  type?: DialogType;
  confirmText?: string;
  cancelText?: string;
}

export interface DialogState extends DialogOptions {
  show: boolean;
  resolve?: (value: boolean) => void;
}
