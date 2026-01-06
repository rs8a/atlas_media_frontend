import { Component, OnInit, signal, computed, inject, ViewChild, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChannelService } from '../../core/services/channel.service';
import { SocketService } from '../../core/services/socket.service';
import { Channel } from '../../core/models/channel.interface';
import { RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions, ChartType } from 'chart.js';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler 
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, BaseChartDirective],
  template: `
    <div class="dashboard-container">
      <div class="header-section">
        <div class="title-area">
          <h1>Dashboard</h1>
          <p class="subtitle">Panel de control de ATLAS</p>
        </div>
        <button class="btn-primary" routerLink="/channels/new">
          + Nuevo Canal
        </button>
      </div>

      <div class="stats-grid">
        <!-- Total Channels -->
        <div class="stat-card">
          <div class="card-body">
            <div class="info">
              <span class="label">Total Canales</span>
              <span class="value">{{ channels().length }}</span>
            </div>
            <div class="icon-box primary">
              <i class="fa-solid fa-building"></i>
            </div>
          </div>
          <div class="card-footer">
            <span class="trend up">↑ 12%</span>
            <span class="trend-text">vs mes anterior</span>
          </div>
        </div>

        <!-- Active Channels -->
        <div class="stat-card">
          <div class="card-body">
            <div class="info">
              <span class="label">Canales Activos</span>
              <span class="value">{{ runningCount() }}</span>
            </div>
            <div class="icon-box success">
              <i class="fa-solid fa-circle-check"></i>
            </div>
          </div>
          <div class="card-footer col">
            <div class="progress-bar">
              <div class="progress" [style.width]="(runningCount() / (channels().length || 1) * 100) + '%'"></div>
            </div>
            <span class="footer-text">{{ (runningCount() / (channels().length || 1) * 100) | number:'1.0-0' }}% del total</span>
          </div>
        </div>

        <!-- Total Clients/Connections -->
        <div class="stat-card">
          <div class="card-body">
            <div class="info">
              <span class="label">Total Conexiones</span>
              <span class="value">0</span>
            </div>
            <div class="icon-box info">
              <i class="fa-solid fa-users"></i>
            </div>
          </div>
          <div class="card-footer">
            <span class="footer-text">Suma de todos los canales</span>
          </div>
        </div>

        <!-- Error/Attention -->
        <div class="stat-card">
          <div class="card-body">
            <div class="info">
              <span class="label">Requieren Atención</span>
              <span class="value">{{ errorCount() }}</span>
            </div>
            <div class="icon-box warning">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
          </div>
          <div class="card-footer">
            <span class="sub-stat warning">{{ errorCount() }} errores</span>
            <span class="sub-stat danger">0 suspendidos</span>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="recent-channels-card glass">
          <div class="card-header">
            <h3>Canales Activos</h3>
            <button class="btn-text" routerLink="/channels">Ver todos →</button>
          </div>
          <table class="recent-table">
            <thead>
              <tr>
                <th>CANAL</th>
                <th>ESTADO</th>
                <th>RED</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let channel of liveChannels()">
                <td>
                  <div class="channel-cell">
                    <div class="avatar" [style.background]="getAvatarColor(channel.name)">{{ channel.name[0].toUpperCase() }}</div>
                    <div class="text">
                       <span class="name">{{ channel.name }}</span>
                       <span class="sub">{{ channel.slug }}</span>
                    </div>
                  </div>
                </td>
                <td>
                   <span class="status-pill" [class]="channel.status">
                     <i class="fa-solid fa-circle dot"></i>
                     {{ channel.status === 'running' ? 'Activo' : (channel.status === 'error' ? 'Error' : 'Detenido') }}
                   </span>
                </td>
                <td>
                   <span class="net-val" [class.active]="channel.bitrate !== '0 Kbps'">
                     <i class="fa-solid fa-arrow-trend-up"></i> {{ channel.bitrate || '0 Kbps' }}
                   </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="resources-card glass">
          <div class="card-header">
            <h3>Recursos del Sistema</h3>
            <div class="legend">
              <span class="legend-item"><span class="dot cpu"></span> CPU</span>
              <span class="legend-item"><span class="dot ram"></span> RAM</span>
            </div>
          </div>
          <div class="chart-container">
            <canvas baseChart
              [data]="lineChartData"
              [options]="lineChartOptions"
              [type]="'line'">
            </canvas>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      display: flex;
      flex-direction: column;
      gap: 2.5rem;
    }

    .header-section {
      display: flex;
      justify-content: space-between;
      align-items: center;
      .title-area {
        h1 { font-size: 2rem; font-weight: 700; margin-bottom: 0.25rem; }
        .subtitle { color: var(--text-muted); font-size: 1rem; }
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.5rem;
    }

    .stat-card {
      background: var(--surface);
      border-radius: 16px;
      border: 1px solid var(--border);
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      box-shadow: var(--shadow-sm);
      
      .card-body {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        
        .info {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          .label { color: var(--text-muted); font-size: 0.9rem; font-weight: 600; }
          .value { font-size: 2.25rem; font-weight: 700; color: var(--text); }
        }

         .icon-box {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
          &.primary { background: #f1f5f9; color: #475569; }
          &.success { background: #ecfdf5; color: #10b981; }
          &.info { background: #eff6ff; color: #3b82f6; }
          &.warning { background: #fff7ed; color: #ea580c; }
        }
      }

      .card-footer {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding-top: 0.5rem;
        
        &.col { flex-direction: column; align-items: flex-start; gap: 0.75rem; }

        .trend {
          font-weight: 600;
          font-size: 0.85rem;
          &.up { color: #10b981; }
        }
        .trend-text, .footer-text { color: #94a3b8; font-size: 0.85rem; font-weight: 500; }

        .progress-bar {
          width: 100%;
          height: 6px;
          background: #f1f5f9;
          border-radius: 10px;
          overflow: hidden;
          .progress { height: 100%; background: #10b981; border-radius: 10px; }
        }

        .sub-stat {
          font-size: 0.85rem;
          font-weight: 600;
          &.warning { color: #f59e0b; }
          &.danger { color: #ef4444; }
          & + .sub-stat { margin-left: 0.5rem; }
        }
      }
    }

    .dashboard-grid {
      display: grid;
      grid-template-columns: 2fr 1.2fr;
      gap: 1.5rem;
    }

    .recent-channels-card, .activity-card {
      background: var(--surface);
      border-radius: 16px;
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      
      .card-header {
        padding: 1.5rem;
        border-bottom: 1px solid var(--border);
        display: flex;
        justify-content: space-between;
        align-items: center;
        h3 { font-size: 1.1rem; font-weight: 700; }
        .btn-text { background: transparent; color: var(--accent); font-weight: 600; font-size: 0.9rem; }
      }
    }

    .recent-table {
      width: 100%;
      border-collapse: collapse;
      th { padding: 0.75rem 1.5rem; text-align: left; background: #f8fafc; color: #94a3b8; font-size: 0.7rem; letter-spacing: 0.05em; }
      td { padding: 1rem 1.5rem; border-bottom: 1px solid var(--border); vertical-align: middle; }
      
      .channel-cell {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        .avatar { width: 32px; height: 32px; background: #f1f5f9; color: #64748b; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem; }
        .text { display: flex; flex-direction: column; .name { font-weight: 600; font-size: 0.9rem; } .sub { font-size: 0.75rem; color: #94a3b8; } }
      }

      .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.2rem 0.6rem;
        border-radius: 12px;
        font-size: 0.75rem;
        font-weight: 700;
        text-transform: capitalize;
        .dot { font-size: 0.4rem; }
        &.running { background: #f0fdf4; color: #166534; .dot { color: #22c55e; } }
        &.stopped { background: #f1f5f9; color: #475569; .dot { color: #94a3b8; } }
        &.error { background: #fef2f2; color: #991b1b; .dot { color: #ef4444; } }
      }
      
      .net-val { 
        font-size: 0.85rem; 
        font-weight: 600; 
        color: #94a3b8;
        display: flex;
        align-items: center;
        gap: 0.4rem;
        &.active { color: #3b82f6; }
      }
    }

    .resources-card {
      background: var(--surface);
      border-radius: 16px;
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      
      .card-header {
        padding: 1.5rem;
        border-bottom: 1px solid var(--border);
        display: flex;
        justify-content: space-between;
        align-items: center;
        h3 { font-size: 1.1rem; font-weight: 700; }
        
        .legend {
          display: flex;
          gap: 1rem;
          .legend-item {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.8rem;
            font-weight: 600;
            color: var(--text-muted);
            .dot { width: 8px; height: 8px; border-radius: 50%; }
            .dot.cpu { background: #6366f1; }
            .dot.ram { background: #10b981; }
          }
        }
      }

      .chart-container {
        flex: 1;
        padding: 1.5rem;
        position: relative;
        min-height: 250px;
      }
    }

    .dark {
      .recent-table th { background: #1f2937; }
      .recent-channels-card, .resources-card, .stat-card { border-color: #1f2937; }
      .resources-card .card-header .legend .legend-item { color: #94a3b8; }
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  channels = signal<Channel[]>([]);
  socketService = inject(SocketService);
  
  // Filtra y muestra ÚNICAMENTE los canales que están reportando actividad REAL por Socket
  liveChannels = computed(() => {
    const allStats = this.socketService.allStats();
    const list = this.channels();
    
    // Filtramos los stats para quedarnos solo con los que están marcados como isRunning
    const activeStats = allStats.filter(s => s.isRunning === true || !!(s.processInfo || s.process));

    return activeStats
      .map(s => {
        const channelId = s.channel?.id || s.id;
        const channelBase = list.find(c => c.id === channelId);
        
        if (!channelBase) return null;

        const pInfo = s.processInfo || s.process;
        const net = pInfo?.systemInfo?.network;
        
        let bitrate = '0 Kbps';
        if (net?.txRate) {
          bitrate = net.txRate;
        } else if (this.calculatedRates[channelId]) {
          bitrate = this.calculatedRates[channelId].tx;
        }

        return {
          ...channelBase,
          status: 'running' as const,
          bitrate: bitrate
        };
      })
      .filter((c): c is any => c !== null)
      .slice(0, 8);
  });

  // El conteo real de canales activos filtrado por ejecución real
  runningCount = computed(() => {
    const stats = this.socketService.allStats();
    return stats.filter(s => s.isRunning === true || !!(s.processInfo || s.process)).length;
  });
  
  errorCount = computed(() => this.channels().filter(c => c.status === 'error').length);

  private previousStats: Record<string, { tx: number, time: number }> = {};
  private calculatedRates: Record<string, { tx: string }> = {};

  // Chart Data
  public lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: Array(20).fill(''),
    datasets: [
      {
        data: Array(20).fill(10), // Datos iniciales para verificar renderizado
        label: 'CPU %',
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointBackgroundColor: '#6366f1'
      },
      {
        data: Array(20).fill(5), // Datos iniciales para verificar renderizado
        label: 'RAM %',
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointBackgroundColor: '#10b981'
      }
    ]
  };

  public lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 0 }, // Disable animation for real-time smoothness
    scales: {
      y: { 
        min: 0, 
        max: 100, 
        grid: { color: 'rgba(200, 200, 200, 0.05)' }, 
        ticks: { color: '#94a3b8', font: { size: 10 } } 
      },
      x: { 
        display: false 
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: { 
        enabled: true,
        backgroundColor: '#1e293b',
        titleColor: '#f8fafc',
        bodyColor: '#f8fafc',
        padding: 10,
        cornerRadius: 8
      }
    }
  };

  constructor(private channelService: ChannelService) {
    effect(() => {
      const stats = this.socketService.allStats();
      if (stats.length > 0) {
        this.updateCharts(stats);
      }
    });
  }

  ngOnInit() {
    this.channelService.getChannels().subscribe(channels => {
      this.channels.set(channels);
    });
    this.socketService.subscribeToAll();
  }

  ngOnDestroy() {
    this.socketService.unsubscribeFromAll();
  }

  updateCharts(stats: any[]) {
    let totalCpu = 0;
    let totalRam = 0;
    let activeChannels = 0;

    stats.forEach(s => {
      // Normalización: el backend puede enviar 'process' o 'processInfo'
      const pInfo = s.processInfo || s.process;
      const info = pInfo?.systemInfo;
      
      if (info) {
        totalCpu += info.cpuPercent || 0;
        totalRam += info.memoryPercent || 0;
        activeChannels++;
      }
    });

    const avgCpu = activeChannels > 0 ? (totalCpu / activeChannels) : 0;
    const avgRam = activeChannels > 0 ? (totalRam / activeChannels) : 0;

    // Calcular bitrates locales por canal si no vienen del backend
    const now = Date.now();
    stats.forEach(s => {
      const id = s.channel?.id || s.id;
      const pInfo = s.processInfo || s.process;
      const net = pInfo?.systemInfo?.network;
      
      if (net && id) {
        const prev = this.previousStats[id];
        if (prev) {
          const seconds = (now - prev.time) / 1000;
          const txDiff = net.txBytes - prev.tx;
          if (seconds > 0) {
            const txRate = (txDiff * 8) / seconds;
            this.calculatedRates[id] = { tx: this.formatBitrate(txRate) };
          }
        }
        this.previousStats[id] = { tx: net.txBytes, time: now };
      }
    });

    // Actualizar datasets (shifting)
    const newCpuData = [...this.lineChartData.datasets[0].data];
    newCpuData.push(avgCpu);
    newCpuData.shift();

    const newRamData = [...this.lineChartData.datasets[1].data];
    newRamData.push(avgRam);
    newRamData.shift();

    // Crear un nuevo objeto de data para disparar la detección de cambios de ng2-charts
    this.lineChartData = {
      ...this.lineChartData,
      datasets: [
        { ...this.lineChartData.datasets[0], data: newCpuData },
        { ...this.lineChartData.datasets[1], data: newRamData }
      ]
    };
  }

  private formatBitrate(bps: number): string {
    if (bps <= 0) return '0 Kbps';
    const mbps = bps / 1000000;
    if (mbps >= 1) return `${mbps.toFixed(2)} Mbps`;
    return `${Math.round(bps / 1000)} Kbps`;
  }

  getAvatarColor(name: string): string {
    const colors = ['#eff6ff', '#ecfdf5', '#fffbeb', '#fef2f2', '#f5f3ff'];
    const index = name.length % colors.length;
    return colors[index];
  }
}
