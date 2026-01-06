import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogService } from '../../../core/services/dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dialog-overlay" *ngIf="dialog.state() as state" (click)="dialog.close(false)">
      <div class="dialog-box glass" (click)="$event.stopPropagation()">
        <div class="dialog-header">
          <h3>{{ state.config.title }}</h3>
        </div>
        <div class="dialog-body">
          <p>{{ state.config.message }}</p>
        </div>
        <div class="dialog-footer">
          <button class="btn-cancel" (click)="dialog.close(false)">
            {{ state.config.cancelText }}
          </button>
          <button 
            [class]="'btn-' + state.config.type" 
            (click)="dialog.close(true)">
            {{ state.config.confirmText }}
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
      max-width: 400px;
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
      }
    }

    .dialog-body {
      p {
        margin: 0;
        color: var(--text-muted);
        line-height: 1.5;
        font-size: 0.9rem;
      }
    }

    .dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      margin-top: 0.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
    }

    button {
      padding: 0.75rem 1.5rem;
      border-radius: 12px;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.2s;
      border: none;
    }

    .btn-cancel {
      background: var(--surface);
      color: var(--text-muted);
      border: 1px solid var(--border);
      &:hover {
        background: var(--border);
        color: var(--text);
      }
    }

    .btn-primary {
      background: #6366f1;
      color: white;
      &:hover {
        background: #4f46e5;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
      }
    }

    .btn-danger {
      background: #ef4444;
      color: white;
      &:hover {
        background: #dc2626;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
      }
    }

    .btn-warning {
      background: #f59e0b;
      color: white;
      &:hover {
        background: #d97706;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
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
    }
  `]
})
export class ConfirmDialogComponent {
  constructor(public dialog: DialogService) {}
}
