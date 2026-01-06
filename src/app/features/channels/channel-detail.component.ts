import { Component, OnInit, signal, inject, computed, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ChannelService } from '../../core/services/channel.service';
import { DialogService } from '../../core/services/dialog.service';
import { SocketService } from '../../core/services/socket.service';
import { Channel, ChannelLog } from '../../core/models/channel.interface';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-channel-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="detail-container">
      <div class="header-section">
        <div class="title-area">
          <button class="btn-back" (click)="router.navigate(['/channels'])">
            <i class="fa-solid fa-arrow-left"></i>
          </button>
          <div class="text">
            <h1>{{ isNew ? 'Nuevo Canal' : 'Editar Canal' }}</h1>
            <p class="subtitle">{{ isNew ? 'Crea un nuevo canal para tu servicio OTT' : 'Modifica la configuración del canal: ' + channel()?.name }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn-primary main-save" (click)="save()" [disabled]="isSaving() || currentStatus() === 'running'">
            <i class="fa-solid" [class.fa-save]="!isSaving()" [class.fa-spinner]="isSaving()" [class.fa-spin]="isSaving()"></i>
            {{ isSaving() ? 'Guardando...' : (isNew ? 'Crear Canal' : (currentStatus() === 'running' ? 'Bloqueado (En ejecución)' : 'Guardar Cambios')) }}
          </button>
        </div>
      </div>

      <!-- Alertas de Error/Éxito -->
      <div class="alert alert-danger" *ngIf="errorMessage()">
        <i class="fa-solid fa-circle-exclamation"></i>
        <span>{{ errorMessage() }}</span>
        <button class="close-alert" (click)="errorMessage.set(null)">&times;</button>
      </div>

      <div class="alert alert-success" *ngIf="successMessage()">
        <i class="fa-solid fa-circle-check"></i>
        <span>{{ successMessage() }}</span>
        <button class="close-alert" (click)="successMessage.set(null)">&times;</button>
      </div>

      <div class="detail-grid">
        <div class="main-form">
          <!-- Information Card -->
          <div class="premium-card">
            <div class="card-header">
              <h3><i class="fa-solid fa-circle-info"></i> Información Básica</h3>
            </div>
            <div class="card-tabs basic-tabs">
              <button [class.active]="basicInfoTab === 'basic'" (click)="basicInfoTab = 'basic'">
                <i class="fa-solid fa-edit"></i> Configuración
              </button>
              <button *ngIf="!isNew" [class.active]="basicInfoTab === 'stats'" (click)="basicInfoTab = 'stats'">
                <i class="fa-solid fa-chart-line"></i> Estadísticas en Tiempo Real
              </button>
            </div>
            <div class="card-body">
              <!-- Basic Configuration Tab -->
              <div *ngIf="basicInfoTab === 'basic'" class="form-grid">
                <div class="form-group" [class.has-error]="validationErrors().name">
                  <label>Nombre *</label>
                  <input type="text" [(ngModel)]="model.name" (ngModelChange)="onNameChange($event)" placeholder="Ej: Canal Premium HD" [disabled]="currentStatus() === 'running'">
                  <span class="error-text" *ngIf="validationErrors().name">{{ validationErrors().name }}</span>
                </div>
                
                <div class="form-group full-width" [class.has-error]="validationErrors().input_url">
                  <label>URL de Entrada / Stream *</label>
                  <input type="text" [(ngModel)]="model.input_url" placeholder="udp://@239.1.1.1:5000" [disabled]="currentStatus() === 'running'">
                  <span class="error-text" *ngIf="validationErrors().input_url">{{ validationErrors().input_url }}</span>
                </div>

                <div class="form-group full-width checkbox-row">
                  <label class="checkbox-container">
                    <input type="checkbox" [(ngModel)]="model.auto_restart" id="auto_restart" [disabled]="currentStatus() === 'running'">
                    <span class="checkmark"></span>
                    Canal activo (reinicio automático)
                  </label>
                </div>
              </div>

              <!-- Real-time Stats Tab -->
              <div *ngIf="basicInfoTab === 'stats' && !isNew" class="stats-view">
                <div *ngIf="getChannelStats() as stats; else noStats">
                  <!-- FFmpeg Stats -->
                  <div *ngIf="stats.ffmpeg" class="stats-section">
                    <h4 class="stats-section-title">
                      <i class="fa-solid fa-video"></i> Estadísticas de FFmpeg
                    </h4>
                    <div class="stats-grid">
                      <div class="stat-item">
                        <span class="stat-label">Frame</span>
                        <span class="stat-value">{{ stats.ffmpeg.frame || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">FPS</span>
                        <span class="stat-value">{{ stats.ffmpeg.fps ? (stats.ffmpeg.fps | number:'1.2-2') : '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Calidad</span>
                        <span class="stat-value">{{ stats.ffmpeg.quality ? (stats.ffmpeg.quality | number:'1.2-2') : '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Tamaño</span>
                        <span class="stat-value">{{ stats.ffmpeg.sizeFormatted || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Tiempo</span>
                        <span class="stat-value">{{ stats.ffmpeg.timeFormatted || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Bitrate Total</span>
                        <span class="stat-value">{{ stats.ffmpeg.bitrateFormatted || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Velocidad</span>
                        <span class="stat-value">{{ stats.ffmpeg.speed ? (stats.ffmpeg.speed | number:'1.2-2') + 'x' : '---' }}</span>
                      </div>
                      <div class="stat-item" *ngIf="stats.ffmpeg.videoBitrateFormatted">
                        <span class="stat-label">Bitrate Video</span>
                        <span class="stat-value">{{ stats.ffmpeg.videoBitrateFormatted }}</span>
                      </div>
                      <div class="stat-item" *ngIf="stats.ffmpeg.audioBitrateFormatted">
                        <span class="stat-label">Bitrate Audio</span>
                        <span class="stat-value">{{ stats.ffmpeg.audioBitrateFormatted }}</span>
                      </div>
                      <div class="stat-item full-width">
                        <span class="stat-label">Última Actualización</span>
                        <span class="stat-value">{{ stats.ffmpeg.timestamp ? (stats.ffmpeg.timestamp | date:'short') : '---' }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- System Info -->
                  <div *ngIf="stats.processInfo?.systemInfo" class="stats-section">
                    <h4 class="stats-section-title">
                      <i class="fa-solid fa-microchip"></i> Información del Sistema
                    </h4>
                    <div class="stats-grid">
                      <div class="stat-item">
                        <span class="stat-label">PID</span>
                        <span class="stat-value">{{ stats.processInfo.systemInfo.pid || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Tiempo Transcurrido</span>
                        <span class="stat-value">{{ stats.processInfo.systemInfo.elapsedTime || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">CPU</span>
                        <span class="stat-value cpu">{{ stats.processInfo.systemInfo.cpuPercent ? (stats.processInfo.systemInfo.cpuPercent | number:'1.1-1') + '%' : '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Memoria</span>
                        <span class="stat-value memory">{{ stats.processInfo.systemInfo.memoryPercent ? (stats.processInfo.systemInfo.memoryPercent | number:'1.1-1') + '%' : '---' }}</span>
                      </div>
                      <div class="stat-item full-width">
                        <span class="stat-label">Comando</span>
                        <code class="stat-value command">{{ stats.processInfo.systemInfo.command || '---' }}</code>
                      </div>
                    </div>
                  </div>

                  <!-- Network Info -->
                  <div *ngIf="stats.processInfo?.systemInfo?.network" class="stats-section">
                    <h4 class="stats-section-title">
                      <i class="fa-solid fa-network-wired"></i> Red
                    </h4>
                    <div class="stats-grid">
                      <div class="stat-item">
                        <span class="stat-label">Bytes Recibidos</span>
                        <span class="stat-value">{{ stats.processInfo.systemInfo.network.rxBytesFormatted || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Bytes Enviados</span>
                        <span class="stat-value">{{ stats.processInfo.systemInfo.network.txBytesFormatted || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Total Bytes</span>
                        <span class="stat-value">{{ stats.processInfo.systemInfo.network.totalBytesFormatted || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Velocidad Descarga</span>
                        <span class="stat-value net-in">{{ stats.processInfo.systemInfo.network.rxRate || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Velocidad Subida</span>
                        <span class="stat-value net-out">{{ stats.processInfo.systemInfo.network.txRate || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Conexiones Activas</span>
                        <span class="stat-value">{{ stats.processInfo.systemInfo.network.activeConnections || '---' }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Channel Info -->
                  <div *ngIf="stats.channel" class="stats-section">
                    <h4 class="stats-section-title">
                      <i class="fa-solid fa-info-circle"></i> Información del Canal
                    </h4>
                    <div class="stats-grid">
                      <div class="stat-item">
                        <span class="stat-label">Estado</span>
                        <span class="stat-value" [class]="stats.channel.status">
                          {{ stats.channel.status === 'running' ? 'En Ejecución' : 
                             (stats.channel.status === 'stopped' ? 'Detenido' : 
                             (stats.channel.status === 'restarting' ? 'Reiniciando' : 
                             (stats.channel.status === 'error' ? 'Error' : 'Desconocido'))) }}
                        </span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">PID</span>
                        <span class="stat-value">{{ stats.channel.pid || '---' }}</span>
                      </div>
                      <div class="stat-item">
                        <span class="stat-label">Auto Reinicio</span>
                        <span class="stat-value">{{ stats.channel.auto_restart ? 'Sí' : 'No' }}</span>
                      </div>
                      <div class="stat-item full-width">
                        <span class="stat-label">URL de Entrada</span>
                        <code class="stat-value">{{ stats.channel.input_url || '---' }}</code>
                      </div>
                    </div>
                  </div>
                </div>
                <ng-template #noStats>
                  <div class="no-stats-message">
                    <i class="fa-solid fa-circle-info"></i>
                    <p>No hay estadísticas disponibles en este momento.</p>
                    <small>Las estadísticas aparecerán cuando el canal esté en ejecución.</small>
                  </div>
                </ng-template>
              </div>
            </div>
          </div>

          <!-- Configuration Tabs Card -->
          <div class="premium-card config-card">
            <div class="card-tabs">
              <button [class.active]="activeTab === 'advanced'" (click)="activeTab = 'advanced'">
                <i class="fa-solid fa-sliders"></i> Transcodificación
              </button>
              <button [class.active]="activeTab === 'outputs'" (click)="activeTab = 'outputs'">
                <i class="fa-solid fa-share-nodes"></i> Salidas
              </button>
              <button *ngIf="!isNew" [class.active]="activeTab === 'logs'" (click)="activeTab = 'logs'">
                <i class="fa-solid fa-terminal"></i> Logs
              </button>
              <button [class.active]="activeTab === 'debug'" (click)="activeTab = 'debug'">
                <i class="fa-solid fa-bug"></i> Super Experto
              </button>
            </div>
            
            <div class="card-body tab-content-area">
              <!-- Transcoding (Advanced) -->
              <div *ngIf="activeTab === 'advanced'" class="advanced-section">
                <div class="section-subheader">
                  <p>Configuración de FFmpeg para procesamiento de video y audio.</p>
                  <button class="btn-outline-small" (click)="toggleFfmpegExpertMode()">
                    {{ isFfmpegExpertMode() ? '✨ Editor Simple' : '🛠️ Modo Experto' }}
                  </button>
                </div>

                <!-- Simple Editor -->
                <div *ngIf="!isFfmpegExpertMode()" class="ffmpeg-simple-grid">
                  <div class="form-group">
                    <label>Video Codec</label>
                    <select [(ngModel)]="ffmpegSimple.video_codec" [disabled]="currentStatus() === 'running'">
                      <option value="copy">Copiar (Sin transcodificar)</option>
                      <option value="libx264">H.264 (libx264)</option>
                      <option value="libx265">H.265 (libx265)</option>
                      <option value="mpeg2video">MPEG-2 Video</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>Audio Codec</label>
                    <select [(ngModel)]="ffmpegSimple.audio_codec" [disabled]="currentStatus() === 'running'">
                      <option value="copy">Copiar (Sin transcodificar)</option>
                      <option value="aac">AAC</option>
                      <option value="ac3">AC3</option>
                      <option value="mp3">MP3</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label>Pista de Audio (audio_stream_index)</label>
                    <div class="audio-track-selector">
                      <select [(ngModel)]="ffmpegSimple.audio_stream_index" [disabled]="currentStatus() === 'running' || isAnalyzingAudio()">
                        <option value="">Automático (Primera pista disponible)</option>
                        <option *ngFor="let track of audioTracks()" [value]="track.stream_index.toString()">
                          Pista {{ track.index }} - {{ track.codec }} ({{ track.bitrate }}, {{ track.channels }}ch{{ track.language ? ', ' + track.language : '' }}{{ track.title ? ' - ' + track.title : ' - Índice ' + track.stream_index }})
                        </option>
                      </select>
                      <button type="button" class="btn-analyze-audio" (click)="analyzeAudioTracks()" [disabled]="isAnalyzingAudio() || currentStatus() === 'running' || !model.input_url">
                        <i *ngIf="isAnalyzingAudio()" class="fa-solid fa-spinner fa-spin"></i>
                        {{ isAnalyzingAudio() ? 'Analizando...' : 'Analizar' }}
                      </button>
                    </div>
                    <small class="field-hint" *ngIf="audioTracks().length === 0 && !isAnalyzingAudio()">
                      Haz clic en "Analizar" para cargar las pistas de audio disponibles del stream.
                    </small>
                    <small class="field-hint" *ngIf="audioTracks().length > 0">
                      {{ audioTracks().length }} pista(s) de audio disponible(s).
                    </small>
                  </div>

                  <div class="form-group">
                    <label>Bitrate Video (Ej: 2M, 500k)</label>
                    <input type="text" [(ngModel)]="ffmpegSimple.video_bitrate" placeholder="Original" [disabled]="currentStatus() === 'running'">
                  </div>

                  <div class="form-group">
                    <label>Bitrate Audio (Ej: 128k, 192k)</label>
                    <input type="text" [(ngModel)]="ffmpegSimple.audio_bitrate" placeholder="Original" [disabled]="currentStatus() === 'running'">
                  </div>

                  <div class="form-group">
                    <label>Resolución</label>
                    <select [(ngModel)]="ffmpegSimple.resolution" [disabled]="currentStatus() === 'running'">
                      <option value="original">Original</option>
                      <option value="1920x1080">1080p (1920x1080)</option>
                      <option value="1280x720">720p (1280x720)</option>
                      <option value="854x480">480p (854x480)</option>
                      <option value="640x360">360p (640x360)</option>
                    </select>
                  </div>
                  
                  <div class="form-group" *ngIf="ffmpegSimple.video_codec.includes('x26')">
                    <label>Preset de Compresión</label>
                    <select [(ngModel)]="ffmpegSimple.preset" [disabled]="currentStatus() === 'running'">
                      <option value="ultrafast">Ultrafast (Bajo CPU)</option>
                      <option value="superfast">Superfast</option>
                      <option value="veryfast">Veryfast (Recomendado)</option>
                      <option value="faster">Faster</option>
                      <option value="fast">Fast</option>
                      <option value="medium">Medium</option>
                      <option value="slow">Slow</option>
                      <option value="slower">Slower</option>
                      <option value="veryslow">Veryslow (Mejor calidad)</option>
                    </select>
                  </div>

                  <div class="form-group" *ngIf="ffmpegSimple.video_codec.includes('x26')">
                    <label>Tune</label>
                    <select [(ngModel)]="ffmpegSimple.tune" [disabled]="currentStatus() === 'running'">
                      <option value="">Ninguno</option>
                      <option value="film">Film</option>
                      <option value="animation">Animation</option>
                      <option value="grain">Grain</option>
                      <option value="stillimage">Stillimage</option>
                      <option value="psnr">PSNR</option>
                      <option value="ssim">SSIM</option>
                      <option value="fastdecode">Fastdecode</option>
                      <option value="zerolatency">Zerolatency</option>
                    </select>
                  </div>

                  <div class="form-group" *ngIf="ffmpegSimple.video_codec.includes('x26')">
                    <label>Profile</label>
                    <select [(ngModel)]="ffmpegSimple.profile" [disabled]="currentStatus() === 'running'">
                      <option value="">Auto</option>
                      <option value="baseline">Baseline</option>
                      <option value="main">Main</option>
                      <option value="high">High</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label>GOP (G)</label>
                    <input type="text" [(ngModel)]="ffmpegSimple.g" placeholder="Ej: 50" [disabled]="currentStatus() === 'running'">
                  </div>

                  <div class="form-group">
                    <label>Vsync</label>
                    <select [(ngModel)]="ffmpegSimple.vsync" [disabled]="currentStatus() === 'running'">
                      <option value="">Auto</option>
                      <option value="0">0 (Passthrough)</option>
                      <option value="1">1 (CFR)</option>
                      <option value="2">2 (VFR)</option>
                      <option value="drop">Drop</option>
                      <option value="cfr">CFR</option>
                      <option value="vfr">VFR</option>
                    </select>
                  </div>

                  <div class="form-group full-width">
                    <label>Fflags (FFmpeg)</label>
                    <input type="text" [(ngModel)]="ffmpegSimple.fflags" placeholder="+genpts+discardcorrupt" [disabled]="currentStatus() === 'running'">
                  </div>

                  <!-- Input Options Section -->
                  <div class="options-container full-width">
                    <div class="options-header">
                      <label>Input Options (FFmpeg Global)</label>
                      <button type="button" class="btn-add-mini" (click)="addInputOption()" [disabled]="currentStatus() === 'running'">
                        <i class="fa-solid fa-plus"></i> Añadir
                      </button>
                    </div>
                    <div class="options-list">
                      <div class="option-item" *ngFor="let opt of ffmpegSimple.input_options; let i = index">
                        <input type="text" [(ngModel)]="opt.key" placeholder="Key (ej: reconnect)" [disabled]="currentStatus() === 'running'">
                        <input type="text" [(ngModel)]="opt.value" placeholder="Value (ej: 1)" [disabled]="currentStatus() === 'running'">
                        <button type="button" class="btn-remove-mini" (click)="removeInputOption(i)" [disabled]="currentStatus() === 'running'">&times;</button>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Expert Editor -->
                <div *ngIf="isFfmpegExpertMode()" class="json-editor" [class.has-error]="validationErrors().ffmpeg_params">
                   <div class="json-hint">Usa "additional_params" para flags directos de FFmpeg (ej: "-tune zerolatency").</div>
                   <textarea [(ngModel)]="ffmpegParamsStr" rows="10" [disabled]="currentStatus() === 'running'" placeholder='{ "video_codec": "libx264", "additional_params": "-tune zerolatency" }'></textarea>
                   <span class="error-text" *ngIf="validationErrors().ffmpeg_params">{{ validationErrors().ffmpeg_params }}</span>
                </div>
              </div>

              <!-- Outputs -->
              <div *ngIf="activeTab === 'outputs'" class="outputs-section">
                <div class="section-subheader">
                  <p>Define los puntos de distribución (HLS, UDP).</p>
                  <button class="btn-outline-small" (click)="toggleExpertMode()">
                    {{ isExpertMode() ? '✨ Editor Simple' : '🛠️ Modo Experto' }}
                  </button>
                </div>

                <div *ngIf="!isExpertMode()" class="outputs-list">
                  <div class="output-item-row" *ngFor="let output of outputs(); let i = index; trackBy: trackByOutput">
                    <div class="row-fields">
                      <select [(ngModel)]="output.type" (ngModelChange)="onOutputTypeChange(output)" [disabled]="currentStatus() === 'running'">
                        <option value="hls">HLS</option>
                        <option value="udp">UDP</option>
                      </select>
                      <input *ngIf="output.type === 'udp'" type="text" [(ngModel)]="output.host" placeholder="IP/Host" [disabled]="currentStatus() === 'running'">
                      <input *ngIf="output.type === 'udp'" type="number" [(ngModel)]="output.port" placeholder="Puerto" [disabled]="currentStatus() === 'running'">
                      <input *ngIf="output.type === 'hls'" type="text" [(ngModel)]="output.path" placeholder="Ruta (Opcional)" class="full-row" [disabled]="currentStatus() === 'running'">
                    </div>
                    <button class="btn-icon-danger" (click)="removeOutput(i)" [disabled]="currentStatus() === 'running'">×</button>
                  </div>
                  <button class="btn-add-item" (click)="addOutput()" [disabled]="currentStatus() === 'running'">+ Añadir nueva salida</button>
                </div>

                <div *ngIf="isExpertMode()" class="json-editor" [class.has-error]="validationErrors().outputs">
                  <textarea [(ngModel)]="outputsStr" rows="8" [disabled]="currentStatus() === 'running'" placeholder='[ { "type": "hls", "path": "/..." } ]'></textarea>
                  <span class="error-text" *ngIf="validationErrors().outputs">{{ validationErrors().outputs }}</span>
                </div>

                <!-- Global Output Options -->
                <div *ngIf="!isExpertMode()" class="options-container global-output-options">
                   <div class="options-header">
                     <label><i class="fa-solid fa-gears"></i> Parámetros de Salida (Global Output Options)</label>
                     <button type="button" class="btn-add-mini" (click)="addOutputOption()" [disabled]="currentStatus() === 'running'">
                       <i class="fa-solid fa-plus"></i> Añadir opción
                     </button>
                   </div>
                   <div class="options-list">
                     <div class="option-item" *ngFor="let opt of ffmpegSimple.output_options; let i = index">
                       <input type="text" [(ngModel)]="opt.key" placeholder="Key (ej: movflags)" [disabled]="currentStatus() === 'running'">
                       <input type="text" [(ngModel)]="opt.value" placeholder="Value (ej: faststart)" [disabled]="currentStatus() === 'running'">
                       <button type="button" class="btn-remove-mini" (click)="removeOutputOption(i)" [disabled]="currentStatus() === 'running'">&times;</button>
                     </div>
                   </div>
                   <div class="options-hint" *ngIf="ffmpegSimple.output_options.length === 0">
                     No hay opciones de salida adicionales definidas.
                   </div>
                </div>
              </div>

              <!-- Logs -->
              <div *ngIf="activeTab === 'logs'" class="logs-section">
                <div class="section-subheader">
                  <p>Registro de eventos y depuración en tiempo real.</p>
                  <div class="subheader-actions">
                    <button class="btn-outline-small" (click)="manualRefreshLogs()" [disabled]="isRefreshingLogs()">
                      <i class="fa-solid" [class.fa-rotate]="!isRefreshingLogs()" [class.fa-spinner]="isRefreshingLogs()" [class.fa-spin]="isRefreshingLogs()"></i> 
                      Actualizar
                    </button>
                    <button class="btn-outline-small btn-danger-subtle" (click)="clearLogs()" [disabled]="logs().length === 0">
                      <i class="fa-solid fa-trash-can"></i> Limpiar
                    </button>
                  </div>
                </div>
                <div class="logs-console" #logsRef>
                  <div *ngFor="let log of logs()" class="log-line" [class]="log.level">
                    <span class="time">{{ log.created_at | date:'HH:mm:ss' }}</span>
                    <span class="msg">{{ log.message }}</span>
                  </div>
                  <div *ngIf="logs().length === 0" class="empty-msg">No hay logs recientes.</div>
                </div>
              </div>

              <!-- Debug (Raw JSON) -->
              <div *ngIf="activeTab === 'debug'" class="debug-section">
                <div class="section-subheader">
                  <p>Representación JSON del canal tal como se enviaría al backend.</p>
                </div>
                <pre class="raw-json-pre">{{ getRawJson() }}</pre>
              </div>
            </div>
          </div>
        </div>

        <div class="side-panel">
          <!-- Control Card -->
          <div class="premium-card control-card" *ngIf="!isNew">
            <div class="card-header">
              <h3><i class="fa-solid fa-play"></i> Control del Stream</h3>
            </div>
            <div class="card-body">
              <div class="status-indicator" [class]="currentStatus()">
                <span class="dot"></span>
                <span class="text">{{ getStatusText() }}</span>
              </div>
              <div class="control-actions">
                <!-- Start Button -->
                <button *ngIf="currentStatus() !== 'running' && currentStatus() !== 'restarting'" 
                        class="btn-control start" 
                        (click)="start()" 
                        [disabled]="pendingAction() !== null">
                  <i class="fa-solid" [class.fa-play]="pendingAction() !== 'start'" [class.fa-spinner]="pendingAction() === 'start'" [class.fa-spin]="pendingAction() === 'start'"></i>
                  {{ pendingAction() === 'start' ? 'Iniciando...' : 'Iniciar' }}
                </button>

                <!-- Stop Button -->
                <button *ngIf="currentStatus() === 'running' || currentStatus() === 'error' || currentStatus() === 'restarting'" 
                        class="btn-control stop" 
                        (click)="stop()" 
                        [disabled]="pendingAction() !== null">
                  <i class="fa-solid" [class.fa-stop]="pendingAction() !== 'stop'" [class.fa-spinner]="pendingAction() === 'stop'" [class.fa-spin]="pendingAction() === 'stop'"></i>
                  {{ pendingAction() === 'stop' ? 'Deteniendo...' : 'Detener' }}
                </button>

                <!-- Restart Button -->
                <button class="btn-control restart" 
                        (click)="restart()" 
                        [disabled]="pendingAction() !== null">
                  <i class="fa-solid" [class.fa-rotate]="pendingAction() !== 'restart'" [class.fa-spinner]="pendingAction() === 'restart'" [class.fa-spin]="pendingAction() === 'restart'"></i>
                  {{ pendingAction() === 'restart' ? 'Reiniciando...' : 'Reiniciar' }}
                </button>
              </div>
            </div>
          </div>

          <!-- Slug Card -->
          <div class="premium-card">
            <div class="card-header">
              <h3><i class="fa-solid fa-link"></i> Salidas</h3>
            </div>
            <div class="card-body">
              <div class="outputs-list-container" *ngIf="getAllOutputUrls().length > 0; else noOutputs">
                <div class="output-url-item" *ngFor="let urlItem of getAllOutputUrls(); let i = index">
                  <div class="output-url-header">
                    <span class="url-type-badge" [class]="getTypeClass(urlItem.type)">{{ urlItem.type }}</span>
                    <span class="url-number">#{{ i + 1 }}</span>
                  </div>
                  <div class="output-url-content">
                    <code class="output-url-text">{{ urlItem.fullUrl }}</code>
                    <button class="mini-copy-btn" (click)="copyUrl(urlItem.fullUrl, $event)" title="Copiar URL">
                      <i class="fa-regular fa-copy"></i>
                    </button>
                  </div>
                </div>
              </div>
              <ng-template #noOutputs>
                <div class="no-outputs-message">
                  <i class="fa-solid fa-circle-info"></i>
                  <span>No hay URLs de salida disponibles para este canal.</span>
                </div>
              </ng-template>
            </div>
          </div>

          <!-- Actions Card -->
          <div class="premium-card danger-card" *ngIf="!isNew">
            <div class="card-header">
              <h3>Acciones Críticas</h3>
            </div>
            <div class="card-body">
              <p>Eliminar este canal detendrá todas las transmisiones asociadas permanentemente.</p>
              <button class="btn-danger-outline" (click)="delete()">
                <i class="fa-solid fa-trash"></i> Eliminar Canal
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .detail-container { display: flex; flex-direction: column; gap: 2rem; }
    .header-section {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;
      .title-area {
        display: flex; align-items: center; gap: 1.5rem;
        .btn-back {
          width: 40px; height: 40px; border-radius: 12px; background: var(--surface);
          border: 1px solid var(--border); display: flex; align-items: center;
          justify-content: center; color: var(--text-muted); transition: all 0.2s;
          &:hover { color: var(--accent); border-color: var(--accent); }
        }
        .text {
          h1 { font-size: 1.75rem; font-weight: 700; margin-bottom: 0.25rem; }
          .subtitle { color: var(--text-muted); font-size: 0.95rem; }
        }
      }
      .header-actions .btn-primary.main-save {
        padding: 0.75rem 2rem; font-weight: 700; font-size: 1rem; border-radius: 12px;
        background: #475569; color: white; display: flex; align-items: center;
        gap: 0.75rem; transition: all 0.2s;
        &:hover:not(:disabled) { background: #1e293b; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        &:disabled { opacity: 0.6; cursor: not-allowed; }
      }
    }

    .detail-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; align-items: start; }
    .premium-card {
      background: var(--surface); border-radius: 16px; border: 1px solid var(--border);
      box-shadow: var(--shadow-sm); overflow: hidden; margin-bottom: 1.5rem;
      .card-header {
        padding: 1.25rem 1.75rem; border-bottom: 1px solid var(--border);
        background: rgba(248, 250, 252, 0.5);
        h3 { font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 0.75rem; color: #1e293b; }
        h3 i { color: var(--accent); font-size: 0.9rem; }
      }
      .card-body { padding: 1.75rem; }
    }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; .full-width { grid-column: 1 / -1; } }
    .form-group {
      display: flex; flex-direction: column; gap: 0.5rem;
      label { font-size: 0.85rem; font-weight: 700; color: #475569; }
      input, select, textarea {
        padding: 0.85rem 1.25rem; border: 1px solid #e2e8f0; border-radius: 12px;
        background: #f8fafc; font-size: 0.95rem; transition: all 0.2s;
        &:focus { border-color: var(--accent); outline: none; background: white; box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1); }
        &::placeholder { color: #94a3b8; }
      }
    }

    .checkbox-row {
      margin-top: 0.5rem;
      .checkbox-container {
        display: flex; align-items: center; gap: 0.75rem; font-weight: 600;
        font-size: 0.9rem; color: #1e293b; cursor: pointer; user-select: none;
        input { width: 18px; height: 18px; cursor: pointer; }
      }
    }
    .config-card {
      .card-tabs {
        display: flex; background: #f1f5f9; padding: 0.5rem; gap: 0.5rem;
        button {
          flex: 1; padding: 0.75rem; border-radius: 10px; background: transparent;
          font-weight: 600; font-size: 0.9rem; color: #64748b; transition: all 0.2s;
          display: flex; align-items: center; justify-content: center; gap: 0.5rem;
          &.active { background: white; color: var(--accent); box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
          &:not(.active):hover { color: #1e293b; background: rgba(255,255,255,0.5); }
        }
      }
      .tab-content-area { padding-top: 1.5rem; }
    }

    .basic-tabs {
      display: flex; background: #f1f5f9; padding: 0.5rem; gap: 0.5rem; border-bottom: 1px solid var(--border);
      button {
        flex: 1; padding: 0.75rem; border-radius: 10px; background: transparent;
        font-weight: 600; font-size: 0.9rem; color: #64748b; transition: all 0.2s;
        display: flex; align-items: center; justify-content: center; gap: 0.5rem;
        border: none; cursor: pointer;
        &.active { background: white; color: var(--accent); box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
        &:not(.active):hover { color: #1e293b; background: rgba(255,255,255,0.5); }
      }
    }

    .stats-view {
      padding-top: 1rem;
    }

    .stats-section {
      margin-bottom: 2rem;
      &:last-child { margin-bottom: 0; }
    }

    .stats-section-title {
      font-size: 1rem; font-weight: 700; color: #1e293b; margin-bottom: 1rem;
      display: flex; align-items: center; gap: 0.5rem;
      padding-bottom: 0.75rem; border-bottom: 2px solid #e2e8f0;
      i { color: var(--accent); }
    }

    .stats-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;
      .stat-item {
        display: flex; flex-direction: column; gap: 0.25rem;
        &.full-width { grid-column: 1 / -1; }
        .stat-label {
          font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .stat-value {
          font-size: 0.95rem; font-weight: 700; color: #1e293b;
          &.cpu { color: #6366f1; }
          &.memory { color: #f59e0b; }
          &.net-in { color: #22c55e; }
          &.net-out { color: #3b82f6; }
          &.running { color: #22c55e; }
          &.stopped { color: #64748b; }
          &.restarting { color: #f59e0b; }
          &.error { color: #ef4444; }
          &.command {
            font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; background: #f8fafc;
            padding: 0.5rem; border-radius: 6px; border: 1px solid #e2e8f0; word-break: break-all;
            font-weight: 400; color: #475569;
          }
        }
      }
    }

    .no-stats-message {
      text-align: center; padding: 3rem 2rem; color: #94a3b8;
      i { font-size: 3rem; margin-bottom: 1rem; color: #cbd5e1; display: block; }
      p { font-size: 1rem; font-weight: 600; margin-bottom: 0.5rem; color: #64748b; }
      small { font-size: 0.85rem; color: #94a3b8; }
    }

    .section-subheader {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 1.5rem; padding-bottom: 0.75rem; border-bottom: 1px dashed var(--border);
      p { color: var(--text-muted); font-size: 0.85rem; font-weight: 500; }
      .subheader-actions { display: flex; gap: 0.5rem; }
    }
    .ffmpeg-simple-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
    .outputs-list { display: flex; flex-direction: column; gap: 1rem; }

    .output-item-row {
      display: flex; gap: 1rem; align-items: center; padding: 1rem;
      background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;
      .row-fields {
        flex: 1; display: flex; gap: 0.75rem;
        input, select { padding: 0.6rem 0.85rem; font-size: 0.9rem; border-radius: 8px; }
        .full-row { flex: 1; }
      }
      .btn-icon-danger {
        width: 32px; height: 32px; border-radius: 8px; background: #fef2f2;
        color: #ef4444; font-weight: bold;
        &:hover { background: #ef4444; color: white; }
      }
    }
    .btn-add-item {
      width: 100%; padding: 0.75rem; border: 2px dashed #e2e8f0; border-radius: 12px;
      background: transparent; color: #64748b; font-weight: 600; transition: all 0.2s;
      &:hover { border-color: var(--accent); color: var(--accent); background: rgba(99, 102, 241, 0.05); }
    }

    .json-editor textarea, .raw-json-pre {
      width: 100%; background: #0f172a; color: #38bdf8; font-family: 'JetBrains Mono', monospace;
      padding: 1rem; border-radius: 12px; resize: vertical; border: 1px solid #334155;
      font-size: 0.85rem; line-height: 1.5; margin: 0;
    }
    .raw-json-pre { max-height: 500px; overflow-y: auto; white-space: pre-wrap; word-break: break-all; }
    .json-hint { font-size: 0.75rem; color: #64748b; margin-bottom: 0.5rem; font-style: italic; }

    .outputs-list-container {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .output-url-item {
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

    .output-url-header {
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

    .output-url-content {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .output-url-text {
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

    .mini-copy-btn {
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

    .no-outputs-message {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1.5rem;
      background: #f8fafc;
      border: 1px dashed #e2e8f0;
      border-radius: 12px;
      color: var(--text-muted);
      font-size: 0.9rem;
      i {
        color: #94a3b8;
      }
    }

    .options-container {
      background: #f8fafc; padding: 1rem; border-radius: 12px; border: 1px solid #e2e8f0; margin-top: 0.5rem;
      .options-header {
        display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;
        label { font-size: 0.8rem; font-weight: 700; color: #475569; }
      }
      .options-list { display: flex; flex-direction: column; gap: 0.5rem; }
      .option-item { display: flex; gap: 0.5rem; align-items: center; input { flex: 1; padding: 0.5rem 0.75rem; font-size: 0.85rem; } }
      .btn-add-mini {
        font-size: 0.75rem; padding: 0.35rem 0.75rem; background: #f1f5f9; color: #475569;
        font-weight: 600; border: 1px solid #cbd5e1;
        &:hover { background: #e2e8f0; }
      }
      .btn-remove-mini {
        width: 24px; height: 24px; border-radius: 50%; background: #fee2e2; color: #ef4444;
        display: flex; align-items: center; justify-content: center; font-size: 1rem; font-weight: bold;
        &:hover { background: #fecaca; }
      }
    }

    .dark .options-container {
      background: #1f2937; border-color: #374151;
      .btn-add-mini { background: #374151; color: white; border-color: #4b5563; }
      .btn-remove-mini { background: #450a0a; color: #f87171; }
    }
    .danger-card {
      border-color: #fecaca;
      .card-header { background: #fef2f2; h3 { color: #991b1b; i { color: #dc2626; } } }
      p { font-size: 0.85rem; color: #991b1b; margin-bottom: 1.25rem; }
      .btn-danger-outline {
        width: 100%; padding: 0.75rem; background: white; color: #dc2626;
        border: 1px solid #dc2626; border-radius: 10px; font-weight: 700;
        display: flex; align-items: center; justify-content: center; gap: 0.5rem;
        &:hover { background: #dc2626; color: white; }
      }
    }

    .control-card {
      .status-indicator {
        display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem;
        font-weight: 700; padding: 0.75rem 1rem; background: #f1f5f9; border-radius: 12px;
        .dot { width: 10px; height: 10px; border-radius: 50%; background: #94a3b8; }
        &.running { background: #ecfdf5; color: #059669; .dot { background: #10b981; box-shadow: 0 0 8px #10b981; animation: pulse 2s infinite; } }
        &.error { background: #fef2f2; color: #dc2626; .dot { background: #ef4444; box-shadow: 0 0 8px #ef4444; } }
        &.restarting { background: #fef3c7; color: #d97706; .dot { background: #f59e0b; box-shadow: 0 0 8px #f59e0b; animation: pulse 2s infinite; } }
      }
      .control-actions { display: grid; grid-template-columns: 1fr; gap: 0.75rem; }
      .btn-control {
        padding: 0.75rem; border-radius: 10px; font-weight: 700; display: flex;
        align-items: center; justify-content: center; gap: 0.6rem; transition: all 0.2s;
        &.start { background: #10b981; color: white; &:hover { background: #059669; } }
        &.stop { background: #ef4444; color: white; &:hover { background: #dc2626; } }
        &.restart { background: #6366f1; color: white; &:hover { background: #4f46e5; } }
        &:disabled { opacity: 0.5; cursor: not-allowed; }
      }
    }

    @keyframes pulse { 0% { transform: scale(0.95); opacity: 0.8; } 50% { transform: scale(1.05); opacity: 1; } 100% { transform: scale(0.95); opacity: 0.8; } }
    .logs-console {
      background: #0f172a; padding: 1rem; border-radius: 12px; height: 350px;
      overflow-y: auto; font-family: 'JetBrains Mono', monospace; font-size: 0.8rem;
      .log-line {
        margin-bottom: 0.25rem; .time { color: #64748b; margin-right: 0.75rem; }
        .msg { color: #e2e8f0; } &.error .msg { color: #f87171; } &.warning .msg { color: #fbbf24; }
      }
      .empty-msg { color: #475569; text-align: center; margin-top: 2rem; font-style: italic; }
    }

    .btn-outline-small {
      background: white; border: 1px solid #e2e8f0; padding: 0.4rem 0.85rem;
      font-size: 0.75rem; font-weight: 700; border-radius: 8px; color: #64748b;
      display: flex; align-items: center; gap: 0.5rem;
      &:hover { border-color: var(--accent); color: var(--accent); }
      &.btn-danger-subtle:hover { border-color: #ef4444; color: #ef4444; background: #fef2f2; }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }
    .dark {
      .premium-card { background: #111827; border-color: #1f2937; }
      .premium-card .card-header { background: rgba(31, 41, 55, 0.5); h3 { color: #f3f4f6; } }
      .form-group label { color: #94a3b8; }
      .form-group input, .form-group select, .form-group textarea { background: #1f2937; border-color: #374151; color: white; }
      .output-url-item {
        background: #1f2937;
        border-color: #374151;
        &:hover {
          background: #374151;
        }
      }
      .output-url-text {
        background: #0f172a;
        color: #e2e8f0;
        border-color: #374151;
      }
      .mini-copy-btn {
        background: #1f2937;
        border-color: #374151;
        color: #94a3b8;
        &:hover {
          background: #374151;
          color: white;
        }
      }
      .no-outputs-message {
        background: #1f2937;
        border-color: #374151;
        color: #94a3b8;
      }
      .config-card .card-tabs { background: #1f2937; button.active { background: #374151; color: white; } }
      .basic-tabs { background: #1f2937; button.active { background: #374151; color: white; } }
      .output-item-row { background: #1f2937; border-color: #374151; }
      .stats-section-title { color: #f3f4f6; border-bottom-color: #374151; }
      .stat-item .stat-value { color: #e2e8f0; }
      .stat-item .stat-value.command { background: #1f2937; border-color: #374151; color: #94a3b8; }
      .no-stats-message { color: #94a3b8; }
    }
    .has-error {
      input, select, textarea { border-color: #ef4444 !important; background: #fef2f2 !important; }
      label { color: #ef4444 !important; }
      .error-text { color: #ef4444; font-size: 0.75rem; font-weight: 600; margin-top: 0.25rem; display: block; }
    }
    .audio-track-selector {
      display: flex; gap: 0.5rem; align-items: center; select { flex: 1; }
      .btn-analyze-audio {
        padding: 0.6rem 1rem; background: #6366f1; color: white; border: none; border-radius: 8px;
        font-weight: 600; font-size: 0.85rem; display: flex; align-items: center;
        justify-content: center; gap: 0.5rem; cursor: pointer; transition: all 0.2s; white-space: nowrap;
        i { width: 1em; text-align: center; display: inline-flex; align-items: center; justify-content: center; }
        &:hover:not(:disabled) { background: #4f46e5; transform: translateY(-1px); }
        &:disabled { opacity: 0.6; cursor: not-allowed; }
      }
    }
    .field-hint { display: block; margin-top: 0.5rem; font-size: 0.75rem; color: #64748b; font-style: italic; }

    .alert {
      padding: 1rem 1.5rem; border-radius: 12px; margin-bottom: 1.5rem;
      display: flex; align-items: center; gap: 1rem; font-weight: 600;
      position: relative; animation: slideIn 0.3s ease-out;
      &.alert-danger { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
      &.alert-success { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
      .close-alert {
        position: absolute; right: 1rem; background: transparent; border: none;
        font-size: 1.25rem; color: inherit; cursor: pointer; opacity: 0.5;
        &:hover { opacity: 1; }
      }
    }
    @keyframes slideIn { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  `]
})
export class ChannelDetailComponent implements OnInit, OnDestroy {
  isNew = false;
  activeTab = 'advanced';
  basicInfoTab = 'basic';
  channel = signal<Channel | null>(null);
  logs = signal<ChannelLog[]>([]);
  isSaving = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  isExpertMode = signal(false);
  isFfmpegExpertMode = signal(false);
  validationErrors = signal<any>({});
  isRefreshingLogs = signal(false);
  
  outputs = signal<any[]>([]);
  
  model: any = {
    name: '',
    slug: '',
    input_url: '',
    auto_restart: true
  };
  
  ffmpegParamsStr = '{}';
  ffmpegSimple = {
    video_codec: 'copy',
    audio_codec: 'copy',
    video_bitrate: '',
    audio_bitrate: '',
    resolution: 'original',
    preset: 'veryfast',
    tune: '',
    profile: '',
    g: '',
    vsync: '',
    fflags: '',
    audio_stream_index: '',
    input_options: [] as { key: string, value: string }[],
    output_options: [] as { key: string, value: string }[]
  };
  audioTracks = signal<any[]>([]);
  isAnalyzingAudio = signal(false);
  private ffmpegParamsOther: any = {};
  outputsStr = '[]';

  private channelService = inject(ChannelService);
  private dialogService = inject(DialogService);
  private socketService = inject(SocketService);
  private route = inject(ActivatedRoute);
  public router = inject(Router);

  pendingAction = signal<'start' | 'stop' | 'restart' | null>(null);

  constructor() {
    // Observamos cambios en el status para limpiar el estado de carga
    effect(() => {
      const status = this.currentStatus();
      if (this.pendingAction()) {
        if ((this.pendingAction() === 'start' && status === 'running') ||
            (this.pendingAction() === 'stop' && (status === 'stopped' || status === 'error')) ||
            (this.pendingAction() === 'restart' && (status === 'running' || status === 'restarting'))) {
          this.pendingAction.set(null);
        }
      }
    });
    
    // Actualizar el estado del canal desde el socket
    effect(() => {
      const channelId = this.channel()?.id;
      if (!channelId) return;
      
      const stats = this.socketService.allStats();
      const live = stats.find(s => {
        const liveId = s.channel?.id || s.id;
        return String(liveId) === String(channelId);
      });
      
      if (live && live.channel) {
        // Actualizar el estado del canal si viene en las stats del socket
        const currentChannel = this.channel();
        if (currentChannel && live.channel.status && live.channel.status !== currentChannel.status) {
          this.channel.set({ ...currentChannel, status: live.channel.status });
        }
      }
    });
  }

  
  // Status en tiempo real con detección mejorada de desconexión/parada
  currentStatus = computed(() => {
    const channelId = this.channel()?.id;
    if (!channelId) return 'stopped';
    
    // Primero verificamos el estado del canal (viene del backend y tiene prioridad)
    const channel = this.channel();
    if (!channel) return 'stopped';
    
    const channelStatus = channel.status;
    
    // Si el estado es 'error' o 'restarting', siempre lo respetamos
    if (channelStatus === 'error') return 'error';
    if (channelStatus === 'restarting') return 'restarting';
    
    // Si el socket no está conectado, tiramos del valor estático del canal
    if (!this.socketService.isConnected()) {
      return (channelStatus === 'running') ? 'running' : 'stopped';
    }

    const stats = this.socketService.allStats();
    
    // Buscamos el canal en el stream de stats
    const live = stats.find(s => {
      const liveId = s.channel?.id || s.id;
      return String(liveId) === String(channelId);
    });

    if (live) {
      // Si el canal tiene estado 'restarting' o 'error' en el backend, lo respetamos
      const liveChannelStatus = live.channel?.status;
      if (liveChannelStatus === 'restarting') return 'restarting';
      if (liveChannelStatus === 'error') return 'error';
      
      const isRunning = live.isRunning === true || !!(live.processInfo || live.process);
      return isRunning ? 'running' : 'stopped';
    }

    // Si el socket está conectado y NO hay rastro del canal en las stats,
    // es que el proceso FFmpeg no existe en el servidor.
    // Retornamos el estado del canal (ya verificamos 'restarting' y 'error' arriba)
    return (channelStatus === 'running') ? 'running' : 'stopped';
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    
    // Nos aseguramos de recibir actualizaciones del socket
    this.socketService.subscribeToAll();

    if (id === 'new') {
      this.isNew = true;
      this.addOutput();
    } else if (id) {
      this.loadChannel(id);
      this.loadLogs(id);
      this.socketService.subscribeToChannel(id);
    }
  }

  ngOnDestroy() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.socketService.unsubscribeFromChannel(id);
    }
    // No desuscribimos de All aquí porque otros componentes podrían usarlo,
    // pero si es la página de detalle, tal vez querríamos limpiar.
  }

  loadChannel(id: string) {
    this.channelService.getChannel(id).subscribe(channel => {
      if (!channel.slug) {
        channel.slug = this.generateSlug(channel.name);
      }
      this.channel.set(channel);
      this.model = { ...channel };
      this.ffmpegParamsStr = JSON.stringify(channel.ffmpeg_params, null, 2);
      this.syncFfmpegToSimple(channel.ffmpeg_params || {});
      this.outputsStr = JSON.stringify(channel.outputs, null, 2);
      this.outputs.set(JSON.parse(JSON.stringify(channel.outputs || [])));
      
      // Analizar pistas de audio automáticamente si hay URL de entrada
      if (channel.input_url && channel.input_url.trim()) {
        setTimeout(() => this.analyzeAudioTracks(), 300);
      }
    });
  }

  syncFfmpegToSimple(params: any) {
    const { 
      video_codec, audio_codec, video_bitrate, audio_bitrate, resolution, preset, 
      tune, profile, g, vsync,
      fflags, audio_stream_index, input_options, output_options, ...other 
    } = params || {};
    
    this.ffmpegSimple = {
      video_codec: video_codec || 'copy',
      audio_codec: audio_codec || 'copy',
      video_bitrate: video_bitrate || '',
      audio_bitrate: audio_bitrate || '',
      resolution: resolution || 'original',
      preset: preset || 'veryfast',
      tune: tune || '',
      profile: profile || '',
      g: g || '',
      vsync: vsync || '',
      fflags: fflags || '',
      audio_stream_index: audio_stream_index !== undefined && audio_stream_index !== null ? String(audio_stream_index) : '',
      input_options: input_options ? Object.entries(input_options).map(([key, value]) => ({ key, value: String(value) })) : [],
      output_options: output_options ? Object.entries(output_options).map(([key, value]) => ({ key, value: String(value) })) : []
    };
    this.ffmpegParamsOther = other;
  }

  syncFfmpegFromSimple(): any {
    const params: any = {
      ...this.ffmpegParamsOther,
      video_codec: this.ffmpegSimple.video_codec,
      audio_codec: this.ffmpegSimple.audio_codec,
    };
    if (this.ffmpegSimple.video_bitrate) params.video_bitrate = this.ffmpegSimple.video_bitrate;
    if (this.ffmpegSimple.audio_bitrate) params.audio_bitrate = this.ffmpegSimple.audio_bitrate;
    if (this.ffmpegSimple.resolution !== 'original') params.resolution = this.ffmpegSimple.resolution;
    if (this.ffmpegSimple.video_codec.includes('x26')) {
      params.preset = this.ffmpegSimple.preset;
      if (this.ffmpegSimple.tune) params.tune = this.ffmpegSimple.tune;
      if (this.ffmpegSimple.profile) params.profile = this.ffmpegSimple.profile;
    }
    if (this.ffmpegSimple.g) params.g = this.ffmpegSimple.g;
    if (this.ffmpegSimple.vsync) params.vsync = this.ffmpegSimple.vsync;
    if (this.ffmpegSimple.fflags) params.fflags = this.ffmpegSimple.fflags;
    if (this.ffmpegSimple.audio_stream_index && this.ffmpegSimple.audio_stream_index.trim() !== '') {
      const streamIndex = parseInt(this.ffmpegSimple.audio_stream_index.trim());
      if (!isNaN(streamIndex)) {
        params.audio_stream_index = streamIndex;
      }
    }

    if (this.ffmpegSimple.input_options.length > 0) {
      params.input_options = {};
      this.ffmpegSimple.input_options.forEach(opt => {
        if (opt.key.trim()) params.input_options[opt.key.trim()] = opt.value;
      });
    }

    if (this.ffmpegSimple.output_options.length > 0) {
      params.output_options = {};
      this.ffmpegSimple.output_options.forEach(opt => {
        if (opt.key.trim()) params.output_options[opt.key.trim()] = opt.value;
      });
    }

    return params;
  }

  addInputOption() {
    this.ffmpegSimple.input_options.push({ key: '', value: '' });
  }

  removeInputOption(index: number) {
    this.ffmpegSimple.input_options.splice(index, 1);
  }

  addOutputOption() {
    this.ffmpegSimple.output_options.push({ key: '', value: '' });
  }

  removeOutputOption(index: number) {
    this.ffmpegSimple.output_options.splice(index, 1);
  }

  loadLogs(id: string) {
    this.channelService.getChannelLogs(id).subscribe({
      next: res => {
        this.logs.set(res.logs);
        this.isRefreshingLogs.set(false);
      },
      error: () => this.isRefreshingLogs.set(false)
    });
  }

  manualRefreshLogs() {
    const id = this.channel()?.id;
    if (!id) return;
    this.isRefreshingLogs.set(true);
    this.loadLogs(id);
  }

  save() {
    this.errorMessage.set(null);
    this.validationErrors.set({});
    
    const errors: any = {};
    if (!this.model.name?.trim()) errors.name = 'El nombre es obligatorio';
    if (!this.model.input_url?.trim()) errors.input_url = 'La URL de entrada es obligatoria';
    
    let ffmpegParams = {};
    if (this.isFfmpegExpertMode()) {
      try { ffmpegParams = JSON.parse(this.ffmpegParamsStr); } catch (e) { errors.ffmpeg_params = 'Formato JSON inválido'; }
    } else { ffmpegParams = this.syncFfmpegFromSimple(); }

    let outputs = this.isExpertMode() ? [] : this.outputs();
    if (this.isExpertMode()) {
      try { outputs = JSON.parse(this.outputsStr); } catch (e) { errors.outputs = 'Formato JSON de salidas inválido'; }
    }

    if (!Array.isArray(outputs) || outputs.length === 0) {
      errors.outputs = 'Al menos una salida es obligatoria';
    } else {
      outputs.forEach((out, index) => {
        if (out.type === 'hls' && !out.path?.trim() && !this.isNew) {
           // En nuevo canal el path es opcional si el backend lo maneja
        }
        if (out.type === 'udp' && (!out.host?.trim() || !out.port)) {
          errors.outputs = `La salida UDP #${index + 1} requiere Host y Puerto`;
        }
      });
    }

    if (Object.keys(errors).length > 0) {
      this.validationErrors.set(errors);
      return;
    }

    this.isSaving.set(true);
    const { outputs: _, slug: __, ffmpeg_params: ___, ...cleanModel } = this.model;
    const data = {
      ...cleanModel,
      slug: this.model.slug,
      ffmpeg_params: ffmpegParams,
      outputs: outputs.map((out: any) => out.type === 'udp' ? { ...out, port: Number(out.port) } : out)
    };

    const action = this.isNew 
      ? this.channelService.createChannel(data)
      : this.channelService.updateChannel(this.channel()!.id, data);

    action.subscribe({
      next: (updatedChannel) => {
        this.isSaving.set(false);
        this.successMessage.set('Canal guardado correctamente.');
        if (this.isNew) {
          this.router.navigate(['/channels']);
        } else {
          // Actualizamos el modelo local para reflejar cambios sin recargar
          this.channel.set(updatedChannel);
          this.model = { ...updatedChannel };
          
          // Sincronizar editores para evitar pérdida de datos al cambiar de modo después de guardar
          this.ffmpegParamsStr = JSON.stringify(updatedChannel.ffmpeg_params, null, 2);
          this.syncFfmpegToSimple(updatedChannel.ffmpeg_params);
          this.outputsStr = JSON.stringify(updatedChannel.outputs, null, 2);
          this.outputs.set(JSON.parse(JSON.stringify(updatedChannel.outputs || [])));
          
          setTimeout(() => this.successMessage.set(null), 3000);
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err.error?.message || 'Error al guardar el canal.');
      }
    });
  }

  onNameChange(name: string) {
    if (this.isNew || !this.channel()?.slug) {
      this.model.slug = this.generateSlug(name);
    }
  }

  generateSlug(text: string): string {
    return text.toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-');
  }

  toggleFfmpegExpertMode() {
    if (this.isFfmpegExpertMode()) {
      try {
        const parsed = JSON.parse(this.ffmpegParamsStr);
        this.syncFfmpegToSimple(parsed);
        this.isFfmpegExpertMode.set(false);
      } catch (e) {
        if (confirm('JSON inválido. ¿Perder cambios?')) this.isFfmpegExpertMode.set(false);
      }
    } else {
      this.ffmpegParamsStr = JSON.stringify(this.syncFfmpegFromSimple(), null, 2);
      this.isFfmpegExpertMode.set(true);
    }
  }

  toggleExpertMode() {
    if (this.isExpertMode()) {
      try {
        this.outputs.set(JSON.parse(this.outputsStr));
        this.isExpertMode.set(false);
      } catch (e) {
        if (confirm('JSON de salidas inválido. ¿Perder cambios?')) this.isExpertMode.set(false);
      }
    } else {
      this.outputsStr = JSON.stringify(this.outputs(), null, 2);
      this.isExpertMode.set(true);
    }
  }

  addOutput() {
    this.outputs.update(list => [...list, { type: 'hls', path: '' }]);
  }

  onOutputTypeChange(output: any) {
    if (output.type === 'hls') {
      delete output.host; delete output.port;
    } else {
      delete output.path; output.host = ''; output.port = 5000;
    }
  }

  removeOutput(index: number) {
    this.outputs.update(list => list.filter((_, i) => i !== index));
  }

  trackByOutput(index: number, item: any): string {
    return `${index}-${item.type}`;
  }

  async delete() {
    const confirmed = await this.dialogService.confirm({
      title: 'Eliminar Canal',
      message: '¿Estás seguro de que deseas eliminar este canal? Esta acción es irreversible.',
      type: 'danger'
    });
    if (confirmed) this.channelService.deleteChannel(this.channel()!.id).subscribe(() => this.router.navigate(['/channels']));
  }

  async clearLogs() {
    const id = this.channel()?.id;
    if (!id) return;
    
    const confirmed = await this.dialogService.confirm({
      title: 'Limpiar Logs',
      message: '¿Estás seguro de que deseas limpiar todos los logs de este canal?',
      type: 'danger'
    });

    if (confirmed) {
      this.channelService.clearChannelLogs(id).subscribe({
        next: () => this.logs.set([]),
        error: (err) => console.error('Error clearing logs:', err)
      });
    }
  }

  // Acciones de Control
  start() {
    const id = this.channel()?.id;
    if (!id) return;
    this.pendingAction.set('start');
    this.channelService.startChannel(id).subscribe({
      next: () => {
        // Reducimos el timeout de seguridad a 5s para que no se "loquee"
        setTimeout(() => { if (this.pendingAction() === 'start') this.pendingAction.set(null); }, 5000);
      },
      error: () => this.pendingAction.set(null)
    });
  }

  stop() {
    const id = this.channel()?.id;
    if (!id) return;
    this.pendingAction.set('stop');
    this.channelService.stopChannel(id).subscribe({
      next: () => {
        setTimeout(() => { if (this.pendingAction() === 'stop') this.pendingAction.set(null); }, 5000);
      },
      error: () => this.pendingAction.set(null)
    });
  }

  restart() {
    const id = this.channel()?.id;
    if (!id) return;
    this.pendingAction.set('restart');
    this.channelService.restartChannel(id).subscribe({
      next: () => {
        setTimeout(() => { if (this.pendingAction() === 'restart') this.pendingAction.set(null); }, 5000);
      },
      error: () => this.pendingAction.set(null)
    });
  }

  getPrimaryOutputUrl(): string {
    const channel = this.channel();
    if (!channel) return 'Generando...';
    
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

  getAllOutputUrls(): Array<{ type: string; fullUrl: string }> {
    const channel = this.channel();
    if (!channel || !channel.urlOutputs) return [];
    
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
    if (url === 'Generando...' || url === 'Sin salida' || url === 'URL no disponible') return;
    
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
 
  getRawJson(): string {
    try {
      let ffmpegParams = {};
      if (this.isFfmpegExpertMode()) {
        ffmpegParams = JSON.parse(this.ffmpegParamsStr || '{}');
      } else {
        ffmpegParams = this.syncFfmpegFromSimple();
      }
 
      let outputs = [];
      if (this.isExpertMode()) {
        outputs = JSON.parse(this.outputsStr || '[]');
      } else {
        outputs = this.outputs();
      }
 
      const { outputs: _, slug: __, ffmpeg_params: ___, ...cleanModel } = this.model;
      const payload = {
        ...cleanModel,
        slug: this.model.slug,
        ffmpeg_params: ffmpegParams,
        outputs: outputs.map((out: any) => out.type === 'udp' ? { ...out, port: Number(out.port) } : out)
      };
      
      return JSON.stringify(payload, null, 2);
    } catch (e) {
      return "JSON inválido en los editores expertos.";
    }
  }

  getStatusText(): string {
    const status = this.currentStatus();
    switch (status) {
      case 'running':
        return 'En ejecución';
      case 'error':
        return 'Error';
      case 'restarting':
        return 'Reiniciando';
      default:
        return 'Detenido';
    }
  }

  analyzeAudioTracks() {
    const url = this.model.input_url?.trim();
    if (!url) {
      this.errorMessage.set('Por favor, ingresa una URL de entrada primero.');
      return;
    }

    this.isAnalyzingAudio.set(true);
    this.errorMessage.set(null);
    this.audioTracks.set([]);

    this.channelService.analyzeAudio(url).subscribe({
      next: (response) => {
        this.isAnalyzingAudio.set(false);
        if (response.audio_tracks && response.audio_tracks.tracks) {
          this.audioTracks.set(response.audio_tracks.tracks);
          if (response.audio_tracks.tracks.length === 0) {
            this.errorMessage.set('No se encontraron pistas de audio en el stream.');
          } else {
            // Si el valor actual no coincide con ninguna pista disponible, resetear a "Automático"
            const currentValue = this.ffmpegSimple.audio_stream_index;
            if (currentValue && currentValue.trim() !== '') {
              const trackExists = response.audio_tracks.tracks.some(
                (track: any) => String(track.stream_index) === currentValue.trim()
              );
              if (!trackExists) {
                this.ffmpegSimple.audio_stream_index = '';
              }
            }
          }
        } else {
          this.errorMessage.set('No se pudieron obtener las pistas de audio.');
        }
      },
      error: (err) => {
        this.isAnalyzingAudio.set(false);
        this.errorMessage.set(err.error?.message || 'Error al analizar las pistas de audio.');
      }
    });
  }

  getChannelStats(): any {
    const channelId = this.channel()?.id;
    if (!channelId) return null;
    
    const stats = this.socketService.allStats();
    const channelStats = stats.find(s => {
      const liveId = s.channel?.id || s.id;
      return String(liveId) === String(channelId);
    });
    
    return channelStats || null;
  }

}
