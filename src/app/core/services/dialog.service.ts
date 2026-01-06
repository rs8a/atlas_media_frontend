import { Injectable, signal } from '@angular/core';

export interface DialogConfig {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'primary' | 'danger' | 'warning';
}

export interface UrlsDialogConfig {
  title: string;
  urls: Array<{ type: string; fullUrl: string }>;
  channelName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DialogService {
  private dialogState = signal<{ config: DialogConfig; resolve: (value: boolean) => void } | null>(null);
  private urlsDialogState = signal<{ config: UrlsDialogConfig; resolve: () => void } | null>(null);

  get state() {
    return this.dialogState.asReadonly();
  }

  get urlsDialog() {
    return this.urlsDialogState.asReadonly();
  }

  confirm(config: DialogConfig): Promise<boolean> {
    return new Promise((resolve) => {
      this.dialogState.set({
        config: {
          confirmText: 'Confirmar',
          cancelText: 'Cancelar',
          type: 'primary',
          ...config
        },
        resolve
      });
    });
  }

  showUrls(config: UrlsDialogConfig): Promise<void> {
    return new Promise((resolve) => {
      this.urlsDialogState.set({
        config,
        resolve
      });
    });
  }

  close(result: boolean) {
    const current = this.dialogState();
    if (current) {
      current.resolve(result);
      this.dialogState.set(null);
    }
  }

  closeUrlsDialog() {
    const current = this.urlsDialogState();
    if (current) {
      current.resolve();
      this.urlsDialogState.set(null);
    }
  }
}
