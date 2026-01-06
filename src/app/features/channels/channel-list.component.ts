import { Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ChannelService } from '../../core/services/channel.service';
import { SocketService } from '../../core/services/socket.service';
import { DialogService } from '../../core/services/dialog.service';
import { Channel, ChannelStats } from '../../core/models/channel.interface';
import { effect } from '@angular/core';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-channel-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="channel-list-container">
      <div class="header-section">
        <div class="title-area">
          <h1>Canales</h1>
          <p class="subtitle">Administrar todos los canales de transmisión del sistema</p>
        </div>
        
        <div class="actions-group">
          <button class="btn-export" (click)="exportM3U()" [disabled]="channels().length === 0">
            <i class="fa-solid fa-download"></i> Exportar M3U
          </button>
          <button class="btn-add" routerLink="/channels/new">
            <i class="fa-solid fa-plus"></i> Nuevo Canal
          </button>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-card">
          <span class="value">{{ channels().length }}</span>
          <span class="label">Total</span>
        </div>
        <div class="stat-card">
          <span class="value success">{{ getRunningCount() }}</span>
          <span class="label">Activos</span>
        </div>
        <div class="stat-card">
          <span class="value muted">{{ getStoppedCount() }}</span>
          <span class="label">Detenidos</span>
        </div>
        <div class="stat-card">
          <span class="value danger">{{ getErrorCount() }}</span>
          <span class="label">Con Errores</span>
        </div>
        <div class="stat-card">
          <span class="value info">{{ getTotalUptime() }}</span>
          <span class="label">Uptime Promedio</span>
        </div>
      </div>

      <div class="filters-bar glass">
        <div class="search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input type="text" placeholder="Buscar por nombre o URL..." (input)="onSearch($event)">
        </div>
        <div class="filter-actions">
           <select class="status-select" [value]="statusFilter()" (change)="onStatusChange($event)">
             <option value="">Todos los estados</option>
             <option value="running">Activos</option>
             <option value="stopped">Detenidos</option>
             <option value="restarting">Reiniciando</option>
             <option value="error">Con Error</option>
           </select>
           <button class="btn-clear-filters" (click)="clearFilters()">Limpiar filtros</button>
        </div>
      </div>

      <div class="table-card">
        <table class="channel-table">
          <thead>
            <tr>
              <th>CANAL</th>
              <th>SALIDA PRINCIPAL</th>
              <th>ESTADO</th>
              <th>PIP</th>
              <th>RED (IN/OUT)</th>
              <th class="actions-cell">ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let channel of filteredChannels()" class="channel-row">
              <td>
                <div class="channel-info-cell">
                  <div class="avatar" [style.background-color]="getAvatarColor(channel.name)">
                    {{ channel.name[0].toUpperCase() }}
                  </div>
                  <div class="info-text">
                    <span class="name">{{ channel.name }}</span>
                    <span class="subtext">{{ channelStats()[channel.id]?.ffmpeg?.timeFormatted || '---' }}</span>
                  </div>
                </div>
              </td>
              <td>
                <div class="url-cell" [title]="getPrimaryOutputUrl(channel)">
                  <code class="url-text">{{ getPrimaryOutputUrl(channel) }}</code>
                  <button class="mini-copy-btn" (click)="copyUrl(getPrimaryOutputUrl(channel), $event)" title="Copiar URL">
                    <i class="fa-regular fa-copy"></i>
                  </button>
                  <button *ngIf="getAllOutputUrls(channel).length > 1" class="info-btn" (click)="showAllUrls(channel, $event)" title="Ver todas las URLs">
                    <i class="fa-solid fa-circle-info"></i>
                  </button>
                </div>
                <div class="bitrate-info" *ngIf="channelStats()[channel.id]?.ffmpeg?.videoBitrateFormatted">
                  <span class="bitrate-text">{{ channelStats()[channel.id]?.ffmpeg?.videoBitrateFormatted }}</span>
                </div>
                <div class="resources-info" *ngIf="channelStats()[channel.id]?.processInfo?.systemInfo as info; else noResources">
                  <span class="resource-item cpu">CPU: {{ (info.cpuPercent || 0) | number:'1.0-1' }}%</span>
                  <span class="resource-item ram">RAM: {{ (info.memoryPercent || 0) | number:'1.0-1' }}%</span>
                  <span class="resource-item bitrate">
                    Bitrate: {{ (channelStats()[channel.id]?.ffmpeg?.bitrateFormatted && channelStats()[channel.id]?.ffmpeg?.bitrateFormatted !== 'N/A') ? channelStats()[channel.id]?.ffmpeg?.bitrateFormatted : 'origen' }}
                  </span>
                </div>
                <ng-template #noResources></ng-template>
              </td>
              <td>
                <span class="status-pill" [class]="channel.status">
                  <span class="dot"></span>
                  {{ channel.status === 'running' ? 'Activo' : (channel.status === 'stopped' ? 'Detenido' : (channel.status === 'restarting' ? 'Reiniciando' : (channel.status === 'error' ? 'Error' : 'Desconocido'))) }}
                </span>
              </td>
              <td>
                <span class="pip-value">{{ channel.pid || '---' }}</span>
              </td>
              <td>
                <div class="network-stats-grid" *ngIf="channelStats()[channel.id]?.processInfo?.systemInfo?.network as net; else noNet">
                  <span class="net-in"><i class="fa-solid fa-arrow-down"></i> {{ net.rxRate || '0' }}</span>
                   <span class="net-out"><i class="fa-solid fa-arrow-up"></i> {{ net.txRate || '0' }}</span>
                </div>
                <ng-template #noNet>---</ng-template>
              </td>
              <td class="actions-cell">
                <div class="action-buttons">
                  <button class="icon-btn-plain" [routerLink]="['/channels', channel.id]" title="Editar"><i class="fa-solid fa-pen"></i></button>
                  <button class="icon-btn-plain" *ngIf="channel.status === 'running'" (click)="stopChannel(channel)" title="Detener"><i class="fa-solid fa-stop"></i></button>
                  <button class="icon-btn-plain" *ngIf="channel.status !== 'running' && channel.status !== 'restarting'" (click)="startChannel(channel)" title="Iniciar"><i class="fa-solid fa-play"></i></button>
                  <button class="icon-btn-plain" (click)="restartChannel(channel)" title="Reiniciar"><i class="fa-solid fa-rotate-right"></i></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div *ngIf="channels().length === 0" class="empty-state">
          <p>No se encontraron canales.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .channel-list-container {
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

    .actions-group {
      display: flex;
      gap: 0.75rem;
    }

    .btn-export {
      background: #f8fafc;
      border: 1px solid var(--border);
      color: var(--text);
      font-weight: 600;
      padding: 0.75rem 1.25rem;
      border-radius: 10px;
      &:hover:not(:disabled) { background: #f1f5f9; }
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
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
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
      
      .value { 
        font-size: 1.75rem; 
        font-weight: 700; 
        color: var(--text);
        &.success { color: #22c55e; }
        &.danger { color: #ef4444; }
        &.info { color: #3b82f6; }
        &.muted { color: #64748b; }
      }
      .label { font-size: 0.85rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
    }

    .filters-bar {
      padding: 1rem 1.5rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;

      .search-box {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex: 1;
        max-width: 600px;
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

      .filter-actions {
        display: flex;
        align-items: center;
        gap: 1.5rem;
        
        .status-select {
          border: 1px solid var(--border);
          background: #f8fafc;
          padding: 0.5rem;
          border-radius: 8px;
          font-size: 0.9rem;
          color: var(--text);
          min-width: 160px;
        }

        .btn-clear-filters {
          background: transparent;
          color: var(--text-muted);
          font-weight: 600;
          font-size: 0.9rem;
          &:hover { color: var(--text); }
        }
      }
    }

    .table-card {
      background: var(--surface);
      border-radius: 12px;
      border: 1px solid var(--border);
      overflow: hidden;
    }

    .channel-table {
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

      th:nth-child(2) {
        min-width: 350px;
        width: 30%;
      }

      td {
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid var(--border);
        vertical-align: middle;
      }

      td:nth-child(2) {
        min-width: 350px;
        width: 30%;
      }
    }

    .channel-row {
      transition: background 0.2s;
      &:hover { background: #f8fafc; }
    }

    .channel-info-cell {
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
        .subtext { font-size: 0.8rem; color: #94a3b8; }
      }
    }

    .url-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      max-width: 100%;
      .url-text {
        font-size: 0.85rem;
        color: #64748b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        flex: 1;
      }
      .mini-copy-btn, .info-btn {
        background: transparent;
        padding: 0.2rem;
        opacity: 0.5;
        cursor: pointer;
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        &:hover { opacity: 1; background: #f1f5f9; }
      }
      .info-btn {
        color: #6366f1;
        &:hover { background: #eef2ff; }
      }
    }

    .bitrate-info {
      margin-top: 0.25rem;
      .bitrate-text {
        font-size: 0.75rem;
        color: #3b82f6;
        font-weight: 600;
      }
    }

    .resources-info {
      margin-top: 0.5rem;
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      .resource-item {
        font-size: 0.75rem;
        font-weight: 600;
        &.cpu { color: #6366f1; }
        &.ram { color: #f59e0b; }
        &.bitrate { color: #3b82f6; }
      }
    }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 700;
      
      .dot { width: 6px; height: 6px; border-radius: 50%; }

      &.running { 
        background: #f0fdf4; color: #166534; 
        .dot { background: #22c55e; }
      }
      &.stopped { 
        background: #f8fafc; color: #64748b; 
        .dot { background: #94a3b8; }
      }
      &.restarting {
        background: #fef3c7; color: #92400e;
        .dot { background: #f59e0b; animation: pulse 2s infinite; }
      }
      &.error { 
        background: #fef2f2; color: #991b1b; 
        .dot { background: #ef4444; }
      }
    }

    .pip-value { font-family: 'JetBrains Mono', monospace; font-size: 0.9rem; color: #64748b; font-weight: 600; }

    .network-stats-grid {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      font-size: 0.8rem;
      font-weight: 500;
      .net-in { color: #22c55e; }
      .net-out { color: #3b82f6; }
    }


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
      &:hover { background: #f1f5f9; color: var(--text); }
    }

    .empty-state { text-align: center; padding: 4rem; color: #94a3b8; }

    @keyframes pulse {
      0% { transform: scale(0.95); opacity: 0.8; }
      50% { transform: scale(1.05); opacity: 1; }
      100% { transform: scale(0.95); opacity: 0.8; }
    }

    .dark {
      .table-card, .stat-card, .filters-bar { background: #111827; border-color: #1f2937; }
      .channel-row:hover { background: #1e293b; }
      .status-pill.stopped { background: #1f2937; }
      .btn-export { background: #1f2937; color: white; border-color: #374151; }
      .btn-add { background: #f8fafc; color: #0f172a; }
      .status-select { background: #1f2937; border-color: #374151; color: white; }
    }
  `]
})
export class ChannelListComponent implements OnInit {
  channels = signal<Channel[]>([]);
  channelStats = signal<Record<string, ChannelStats>>({});
  searchQuery = signal('');
  statusFilter = signal('');

  filteredChannels = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const status = this.statusFilter();

    return this.channels().filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(query) ||
        c.slug.toLowerCase().includes(query) ||
        c.input_url.toLowerCase().includes(query);
      const matchesStatus = status === '' || c.status === status;
      return matchesSearch && matchesStatus;
    });
  });

  successMessage = signal<string | null>(null);
  private refreshInterval: any;
  private previousStats: Record<string, { rx: number, tx: number, time: number }> = {};

  private dialogService = inject(DialogService);

  constructor(
    private channelService: ChannelService,
    public socketService: SocketService
  ) {
    // Reaccionar a las actualizaciones del socket
    effect(() => {
      const statsArray = this.socketService.allStats();
      this.processSocketStats(statsArray);
    });
  }

  ngOnInit() {
    this.loadChannels();
    this.socketService.subscribeToAll();
  }

  ngOnDestroy() {
    this.socketService.unsubscribeFromAll();
  }

  loadChannels() {
    this.channelService.getChannels().subscribe(channels => {
      this.channels.set(channels);
    });
  }

  processSocketStats(statsArray: any) {
    if (!Array.isArray(statsArray)) return;

    // console.log('WebSocket Stats:', statsArray); // Para debug si es necesario

    const now = Date.now();
    const newStatsMap: Record<string, ChannelStats> = {};

    statsArray.forEach(stats => {
      // Normalización de campos: el backend puede enviar 'id' o 'channel.id'
      const channelId = stats.channel?.id || stats.id || stats.channelId;
      if (!channelId) return;

      // Normalización: asegurar que processInfo exista aunque venga como 'process'
      if (stats.process && !stats.processInfo) {
        stats.processInfo = stats.process;
      }

      const net = stats.processInfo?.systemInfo?.network;
      if (net) {
        const prev = this.previousStats[channelId];
        if (prev) {
          const seconds = (now - prev.time) / 1000;
          const rxDiff = net.rxBytes - prev.rx;
          const txDiff = net.txBytes - prev.tx;

          if (seconds > 0) {
            const rxRate = (rxDiff * 8) / seconds;
            const txRate = (txDiff * 8) / seconds;
            net.rxRate = this.formatBitrate(rxRate);
            net.txRate = this.formatBitrate(txRate);
          }
        }

        this.previousStats[channelId] = {
          rx: net.rxBytes,
          tx: net.txBytes,
          time: now
        };
      }
      newStatsMap[channelId] = stats;
    });

    this.channelStats.set(newStatsMap);

    // Actualizar el estado de los canales desde el socket
    this.channels.update(channels => {
      return channels.map(channel => {
        const stats = newStatsMap[channel.id];
        if (stats && stats.channel) {
          // Actualizar el estado del canal si viene en las stats del socket
          return { ...channel, status: stats.channel.status || channel.status };
        }
        return channel;
      });
    });
  }

  updateAllStats() {
    // Ya no es necesario con sockets, pero lo mantenemos por compatibilidad si se llama
    this.socketService.subscribeToAll();
  }

  private formatBitrate(bps: number): string {
    if (bps === 0) return '0 Kbps';
    const mbps = bps / 1000000;
    if (mbps >= 1) {
      return `${mbps.toFixed(2)} Mbps`;
    }
    const kbps = bps / 1000;
    return `${Math.round(kbps)} Kbps`;
  }

  getPrimaryOutputUrl(channel: Channel): string {
    // Prioridad: usar urlOutputs si está disponible
    if (channel.urlOutputs) {
      // Priorizar HLS, luego UDP, luego otros
      if (channel.urlOutputs.hls && channel.urlOutputs.hls.length > 0) {
        return channel.urlOutputs.hls[0].fullUrl;
      }
      if (channel.urlOutputs.udp && channel.urlOutputs.udp.length > 0) {
        return channel.urlOutputs.udp[0].fullUrl;
      }
      if (channel.urlOutputs.dvb && channel.urlOutputs.dvb.length > 0) {
        return channel.urlOutputs.dvb[0].fullUrl;
      }
      if (channel.urlOutputs.file && channel.urlOutputs.file.length > 0) {
        return channel.urlOutputs.file[0].fullUrl;
      }
    }

    // Fallback a la lógica anterior
    if (!channel.outputs || channel.outputs.length === 0) return 'Sin salida';

    // Preferir HLS para la lista si está disponible
    const output = channel.outputs.find((o: any) => o.type === 'hls') || channel.outputs[0];
    const streamRef = channel.slug || this.generateSlug(channel.name);
    const apiBaseUrl = environment.apiUrl.replace('/api', '');

    if (output.type === 'hls') {
      return `${apiBaseUrl}/media/${streamRef}/index.m3u8`;
    }
    if (output.type === 'udp') {
      if (output.host && output.port) {
        return `udp://${output.host}:${output.port}`;
      }
      return output.url || `udp://...`;
    }
    return 'URL no disponible';
  }

  getAllOutputUrls(channel: Channel): Array<{ type: string; fullUrl: string }> {
    if (!channel.urlOutputs) return [];

    const urls: Array<{ type: string; fullUrl: string }> = [];

    if (channel.urlOutputs.hls) {
      channel.urlOutputs.hls.forEach(item => {
        urls.push({ type: 'HLS', fullUrl: item.fullUrl });
      });
    }
    if (channel.urlOutputs.udp) {
      channel.urlOutputs.udp.forEach(item => {
        urls.push({ type: 'UDP', fullUrl: item.fullUrl });
      });
    }
    if (channel.urlOutputs.dvb) {
      channel.urlOutputs.dvb.forEach(item => {
        urls.push({ type: 'DVB', fullUrl: item.fullUrl });
      });
    }
    if (channel.urlOutputs.file) {
      channel.urlOutputs.file.forEach(item => {
        urls.push({ type: 'File', fullUrl: item.fullUrl });
      });
    }

    return urls;
  }

  showAllUrls(channel: Channel, event: MouseEvent) {
    event.stopPropagation();
    const urls = this.getAllOutputUrls(channel);
    if (urls.length === 0) {
      this.dialogService.confirm({
        title: 'Sin URLs',
        message: 'No hay URLs de salida disponibles para este canal.',
        type: 'warning'
      });
      return;
    }

    this.dialogService.showUrls({
      title: 'URLs de Salida',
      urls: urls,
      channelName: channel.name
    });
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
    if (url === 'Sin salida' || url === 'URL no disponible') return;

    this.copyToClipboard(url).then((success) => {
      if (success) {
        // Opcional: Feedback visual rápido
        const btn = event.currentTarget as HTMLElement;
        const originalHtml = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i>';
        setTimeout(() => {
          btn.innerHTML = '<i class="fa-regular fa-copy"></i>';
        }, 2000);
      }
    });
  }

  exportM3U() {
    let m3u = '#EXTM3U\n';

    this.channels().forEach(channel => {
      const url = this.getPrimaryOutputUrl(channel);
      if (url && url !== 'Sin salida' && url !== 'URL no disponible') {
        const slug = channel.slug || this.generateSlug(channel.name);
        m3u += `#EXTINF:-1 tvg-id="${slug}" tvg-name="${channel.name}",${channel.name}\n`;
        m3u += `${url}\n`;
      }
    });

    const blob = new Blob([m3u], { type: 'text/plain' });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `atlas_channels_${new Date().toISOString().split('T')[0]}.m3u`;
    link.click();
    window.URL.revokeObjectURL(downloadUrl);
  }

  generateSlug(text: string): string {
    return text
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-');
  }

  onStatusChange(event: any) {
    this.statusFilter.set(event.target.value);
  }

  clearFilters() {
    this.searchQuery.set('');
    this.statusFilter.set('');
    // También limpiar físicamente los inputs en el DOM si es necesario (ya que no usamos ngModel aquí)
    const searchInput = document.querySelector('.search-box input') as HTMLInputElement;
    if (searchInput) searchInput.value = '';
  }

  getRunningCount() {
    return this.channels().filter(c => c.status === 'running').length;
  }

  getStoppedCount() {
    return this.channels().filter(c => c.status === 'stopped').length;
  }

  getErrorCount() {
    return this.channels().filter(c => c.status === 'error').length;
  }

  getTotalUptime() {
    return '99.9%';
  }

  getAvatarColor(name: string): string {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    const index = name.length % colors.length;
    return colors[index];
  }

  onSearch(event: any) {
    this.searchQuery.set(event.target.value);
  }

  startChannel(channel: Channel) {
    this.channelService.startChannel(channel.id).subscribe(() => this.loadChannels());
  }

  stopChannel(channel: Channel) {
    this.channelService.stopChannel(channel.id).subscribe(() => this.loadChannels());
  }

  restartChannel(channel: Channel) {
    this.channelService.restartChannel(channel.id).subscribe(() => this.loadChannels());
  }
}
