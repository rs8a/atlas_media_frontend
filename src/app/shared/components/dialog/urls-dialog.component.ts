import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogService } from '../../../core/services/dialog.service';

@Component({
  selector: 'app-urls-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dialog-overlay" *ngIf="dialog.urlsDialog() as state" (click)="dialog.closeUrlsDialog()">
      <div class="dialog-box glass" (click)="$event.stopPropagation()">
        <div class="dialog-header">
          <h3><i class="fa-solid fa-link"></i> {{ state.config.title }}</h3>
        </div>
        <div class="dialog-body">
          <p class="dialog-description" *ngIf="state.config.channelName">
            URLs de salida disponibles para <strong>{{ state.config.channelName }}</strong>:
          </p>
          <p class="dialog-description" *ngIf="!state.config.channelName">
            URLs de salida disponibles:
          </p>
          <div class="urls-list">
            <div class="url-item" *ngFor="let urlItem of state.config.urls; let i = index">
              <div class="url-header">
                <span class="url-type-badge" [class]="getTypeClass(urlItem.type)">{{ urlItem.type }}</span>
                <span class="url-number">#{{ i + 1 }}</span>
              </div>
              <div class="url-content">
                <code class="url-text">{{ urlItem.fullUrl }}</code>
                <button class="copy-url-btn" (click)="copyUrl(urlItem.fullUrl, $event)" title="Copiar URL">
                  <i class="fa-regular fa-copy"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="dialog-footer">
          <button class="btn-copy-all" (click)="copyAllUrls(state.config.urls)">
            <i class="fa-solid fa-copy"></i> Copiar todas las URLs
          </button>
          <button class="btn-close" (click)="dialog.closeUrlsDialog()">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dialog-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.2s ease;
    }

    .dialog-box {
      width: 90%;
      max-width: 600px;
      max-height: 80vh;
      padding: 2rem;
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
      animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      background: var(--surface);
      border: 1px solid var(--border);
    }

    .dialog-header {
      h3 {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--text);
        display: flex;
        align-items: center;
        gap: 0.75rem;
        i {
          color: var(--accent);
        }
      }
    }

    .dialog-body {
      overflow-y: auto;
      flex: 1;
      min-height: 0;
    }

    .dialog-description {
      margin: 0 0 1.25rem 0;
      color: var(--text-muted);
      line-height: 1.5;
      font-size: 0.9rem;
      strong {
        color: var(--text);
        font-weight: 600;
      }
    }

    .urls-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .url-item {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem;
      transition: all 0.2s;
      &:hover {
        background: #f1f5f9;
        border-color: #cbd5e1;
      }
    }

    .url-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }

    .url-type-badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      
      &.hls {
        background: #dbeafe;
        color: #1e40af;
      }
      &.udp {
        background: #fef3c7;
        color: #92400e;
      }
      &.dvb {
        background: #e9d5ff;
        color: #6b21a8;
      }
      &.file {
        background: #d1fae5;
        color: #065f46;
      }
    }

    .url-number {
      font-size: 0.75rem;
      color: var(--text-muted);
      font-weight: 600;
    }

    .url-content {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .url-text {
      flex: 1;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.85rem;
      color: #1e293b;
      background: white;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      word-break: break-all;
      line-height: 1.5;
    }

    .copy-url-btn {
      background: white;
      border: 1px solid #e2e8f0;
      padding: 0.5rem 0.75rem;
      border-radius: 8px;
      color: #64748b;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      &:hover {
        background: #f1f5f9;
        border-color: #cbd5e1;
        color: #1e293b;
      }
    }

    .dialog-footer {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 0.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
    }

    .btn-copy-all {
      background: #6366f1;
      color: white;
      border: none;
      padding: 0.75rem 1.5rem;
      border-radius: 12px;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      &:hover {
        background: #4f46e5;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
      }
    }

    .btn-close {
      background: var(--surface);
      color: var(--text-muted);
      border: 1px solid var(--border);
      padding: 0.75rem 1.5rem;
      border-radius: 12px;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.2s;
      &:hover {
        background: var(--border);
        color: var(--text);
      }
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes slideUp {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .dark {
      .dialog-box {
        background: #111827;
        border-color: #1f2937;
      }
      .url-item {
        background: #1f2937;
        border-color: #374151;
        &:hover {
          background: #374151;
        }
      }
      .url-text {
        background: #0f172a;
        color: #e2e8f0;
        border-color: #374151;
      }
      .copy-url-btn {
        background: #1f2937;
        border-color: #374151;
        color: #94a3b8;
        &:hover {
          background: #374151;
          color: white;
        }
      }
    }
  `]
})
export class UrlsDialogComponent {
  constructor(public dialog: DialogService) {}

  getTypeClass(type: string): string {
    return type.toLowerCase();
  }

  private async copyToClipboard(text: string): Promise<boolean> {
    // Intentar usar la API moderna del clipboard
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        console.warn('Clipboard API failed, trying fallback:', err);
      }
    }
    
    // Fallback: método tradicional que funciona en cualquier contexto
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      
      return successful;
    } catch (err) {
      console.error('Fallback copy failed:', err);
      return false;
    }
  }

  copyUrl(url: string, event: MouseEvent) {
    event.stopPropagation();
    this.copyToClipboard(url).then((success) => {
      if (success) {
        const btn = event.currentTarget as HTMLElement;
        const originalHtml = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i>';
        setTimeout(() => {
          btn.innerHTML = originalHtml;
        }, 2000);
      }
    });
  }

  copyAllUrls(urls: Array<{ type: string; fullUrl: string }>) {
    const allUrls = urls.map(item => item.fullUrl).join('\n');
    this.copyToClipboard(allUrls).then((success) => {
      if (success) {
        const btn = document.querySelector('.btn-copy-all') as HTMLElement;
        if (btn) {
          const originalHtml = btn.innerHTML;
          btn.innerHTML = '<i class="fa-solid fa-check"></i> Copiado!';
          setTimeout(() => {
            btn.innerHTML = originalHtml;
          }, 2000);
        }
      }
    });
  }
}

