import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { User } from '../../core/models/auth.interface';
import { DialogService } from '../../core/services/dialog.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="user-list-container">
      <div class="header-section">
        <div class="title-area">
          <h1>Usuarios</h1>
          <p class="subtitle">Administrar los usuarios con acceso al panel de control</p>
        </div>
        
        <div class="actions-group">
          <button class="btn-add" (click)="showCreateForm = true">
            <i class="fa-solid fa-plus"></i> Nuevo Usuario
          </button>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-card">
          <span class="value">{{ users().length }}</span>
          <span class="label">Total Usuarios</span>
        </div>
        <div class="stat-card">
          <span class="value success">{{ getAdminCount() }}</span>
          <span class="label">Administradores</span>
        </div>
      </div>

      <div class="filters-bar glass">
        <div class="search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input type="text" placeholder="Buscar por nombre de usuario..." [(ngModel)]="searchQuery">
        </div>
      </div>

      <div class="table-card">
        <table class="user-table">
          <thead>
            <tr>
              <th>USUARIO</th>
              <th>ROL</th>
              <th>FECHA CREACIÓN</th>
              <th>ÚLTIMA ACTUALIZACIÓN</th>
              <th class="actions-cell">ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let user of filteredUsers()" class="user-row">
              <td>
                <div class="user-info-cell">
                  <div class="avatar" [style.background-color]="getAvatarColor(user.username)">
                    {{ user.username[0].toUpperCase() }}
                  </div>
                  <div class="info-text">
                    <span class="name">{{ user.username }}</span>
                    <span class="subtext">{{ user.id }}</span>
                  </div>
                </div>
              </td>
              <td>
                <span class="role-pill" [class]="user.role || 'admin'">
                  {{ user.role || 'Admin' }}
                </span>
              </td>
              <td>
                <span class="date-text">{{ user.created_at | date:'medium' }}</span>
              </td>
              <td>
                <span class="date-text">{{ user.updated_at | date:'medium' }}</span>
              </td>
              <td class="actions-cell">
                <div class="action-buttons">
                  <button 
                    class="icon-btn-plain danger" 
                    [disabled]="isCurrentUser(user)"
                    (click)="deleteUser(user)" 
                    title="Eliminar">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div *ngIf="users().length === 0" class="empty-state">
          <p>No se encontraron usuarios.</p>
        </div>
      </div>
    </div>

    <!-- Create User Modal -->
    <div class="modal-overlay" *ngIf="showCreateForm" (click)="showCreateForm = false">
      <div class="modal-content glass" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>Crear Nuevo Usuario</h2>
          <button class="close-btn" (click)="showCreateForm = false">&times;</button>
        </div>
        <form (submit)="createUser($event)" class="user-form">
          <div class="form-group">
            <label for="username">Nombre de Usuario</label>
            <input type="text" id="username" name="username" [(ngModel)]="newUser.username" required placeholder="Ej: admin_alt">
          </div>
          <div class="form-group">
            <label for="password">Contraseña</label>
            <input type="password" id="password" name="password" [(ngModel)]="newUser.password" required placeholder="Mínimo 6 caracteres">
          </div>
          <div class="form-actions">
            <button type="button" class="btn-cancel" (click)="showCreateForm = false">Cancelar</button>
            <button type="submit" class="btn-submit" [disabled]="!isFormValid()">Crear Usuario</button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .user-list-container {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    .header-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      
      .title-area {
        h1 { font-size: 1.75rem; font-weight: 700; margin-bottom: 0.25rem; }
        .subtitle { color: var(--text-muted); font-size: 0.95rem; }
      }
    }

    .btn-add {
      background: #0f172a;
      color: white;
      font-weight: 600;
      padding: 0.75rem 1.25rem;
      border-radius: 10px;
      &:hover { background: #1e293b; }
    }

    .stats-row {
      display: flex;
      gap: 1.5rem;
    }

    .stat-card {
      background: var(--surface);
      padding: 1.5rem;
      border-radius: 12px;
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      min-width: 200px;
      
      .value { 
        font-size: 1.75rem; 
        font-weight: 700; 
        color: var(--text);
        &.success { color: #22c55e; }
      }
      .label { font-size: 0.85rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
    }

    .filters-bar {
      padding: 1rem 1.5rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;

      .search-box {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        input {
          border: none;
          background: transparent;
          width: 100%;
          padding: 0.5rem;
          font-size: 0.95rem;
          color: var(--text);
          &:focus { outline: none; }
        }
        .search-icon { color: #94a3b8; }
      }
    }

    .table-card {
      background: var(--surface);
      border-radius: 12px;
      border: 1px solid var(--border);
      overflow: hidden;
    }

    .user-table {
      width: 100%;
      border-collapse: collapse;
      
      th {
        padding: 1rem 1.5rem;
        text-align: left;
        font-size: 0.7rem;
        font-weight: 700;
        color: #94a3b8;
        text-transform: uppercase;
        letter-spacing: 1px;
        border-bottom: 1px solid var(--border);
      }

      td {
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid var(--border);
        vertical-align: middle;
      }
    }

    .user-row {
      transition: background 0.2s;
      &:hover { background: #f8fafc; }
    }

    .user-info-cell {
      display: flex;
      align-items: center;
      gap: 1rem;
      
      .avatar {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: 700;
        font-size: 1rem;
      }

      .info-text {
        display: flex;
        flex-direction: column;
        .name { font-weight: 600; color: var(--text); font-size: 0.95rem; }
        .subtext { font-size: 0.75rem; color: #94a3b8; font-family: monospace; }
      }
    }

    .role-pill {
      display: inline-flex;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 700;
      background: #eff6ff;
      color: #1e40af;
      &.admin { background: #fee2e2; color: #991b1b; }
    }

    .date-text { font-size: 0.85rem; color: #64748b; }

    .actions-cell { text-align: right; }
    
    .action-buttons {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
    }

    .icon-btn-plain {
      background: transparent;
      border: none;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #94a3b8;
      font-size: 1.1rem;
      border-radius: 6px;
      &:hover:not(:disabled) { background: #f1f5f9; color: var(--text); }
      &.danger:hover:not(:disabled) { background: #fef2f2; color: #ef4444; }
      &:disabled { opacity: 0.3; cursor: not-allowed; }
    }

    .empty-state { text-align: center; padding: 4rem; color: #94a3b8; }

    /* Modal Styles */
    .modal-overlay {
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

    .modal-content {
      background: var(--surface);
      width: 90%;
      max-width: 450px;
      border-radius: 20px;
      padding: 2rem;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
      animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      h2 {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--text);
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      .close-btn {
        font-size: 1.5rem;
        background: transparent;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        padding: 0;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        transition: all 0.2s;
        &:hover {
          background: var(--border);
          color: var(--text);
        }
      }
    }

    .user-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      label {
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--text);
      }
      input {
        padding: 0.75rem 1rem;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: var(--bg);
        color: var(--text);
        font-size: 0.9rem;
        transition: all 0.2s;
        &:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }
      }
    }

    .form-actions {
      display: flex;
      gap: 1rem;
      margin-top: 0.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      button {
        flex: 1;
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
      .btn-submit {
        background: #6366f1;
        color: white;
        &:hover:not(:disabled) {
          background: #4f46e5;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
        }
        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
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
      .table-card, .stat-card, .filters-bar, .modal-content {
        background: #111827;
        border-color: #1f2937;
      }
      .user-row:hover { background: #1e293b; }
      .btn-add { background: #f8fafc; color: #0f172a; }
      .btn-submit {
        background: #6366f1;
        color: white;
        &:hover:not(:disabled) {
          background: #4f46e5;
        }
      }
      .btn-cancel {
        background: #1f2937;
        color: #94a3b8;
        border-color: #374151;
        &:hover {
          background: #374151;
          color: white;
        }
      }
    }
  `]
})
export class UserListComponent implements OnInit {
  users = signal<User[]>([]);
  searchQuery = '';
  showCreateForm = false;
  newUser = { username: '', password: '' };

  filteredUsers = computed(() => {
    const query = this.searchQuery.toLowerCase();
    return this.users().filter(u => u.username.toLowerCase().includes(query));
  });

  constructor(
    private userService: UserService,
    private dialogService: DialogService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.userService.getUsers().subscribe(users => {
      this.users.set(users);
    });
  }

  isCurrentUser(user: User): boolean {
    return this.authService.currentUser()?.id === user.id;
  }

  getAdminCount() {
    return this.users().filter(u => (u.role || 'admin') === 'admin').length;
  }

  getAvatarColor(name: string): string {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    const index = name.length % colors.length;
    return colors[index];
  }

  async deleteUser(user: User) {
    const confirmed = await this.dialogService.confirm({
      title: 'Eliminar Usuario',
      message: `¿Estás seguro de que deseas eliminar al usuario "${user.username}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      type: 'danger'
    });

    if (confirmed) {
      this.userService.deleteUser(user.id).subscribe(() => {
        this.loadUsers();
      });
    }
  }

  isFormValid(): boolean {
    return this.newUser.username.length >= 3 && this.newUser.password.length >= 6;
  }

  createUser(event: Event) {
    event.preventDefault();
    if (!this.isFormValid()) return;

    this.userService.createUser(this.newUser).subscribe({
      next: () => {
        this.loadUsers();
        this.showCreateForm = false;
        this.newUser = { username: '', password: '' };
      },
      error: (err) => {
        alert('Error al crear usuario: ' + (err.error?.message || 'Error desconocido'));
      }
    });
  }
}
