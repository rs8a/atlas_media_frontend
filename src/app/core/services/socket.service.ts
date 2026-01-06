import { Injectable, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { ChannelStats } from '../models/channel.interface';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket | null = null;
  public isConnected = signal(false);
  
  // Signal para las stats de todos los canales
  public allStats = signal<any[]>([]);
  // Signal para las stats de un canal específico
  public channelStats = signal<ChannelStats | null>(null);

  constructor(private authService: AuthService) {
    this.connect();
  }

  private connect() {
    // Extraemos la base del API (ej: http://192.168.1.8:3000)
    const socketUrl = environment.apiUrl.replace('/api', '');
    const token = this.authService.getToken();
    
    this.socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      auth: {
        token: token
      },
      // Headers opcionales si el auth no es suficiente
      extraHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    this.socket.on('connect', () => {
      this.isConnected.set(true);
      console.log('Socket conectado');
    });

    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
      console.log('Socket desconectado');
    });

    this.socket.on('all:stats', (stats: any[]) => {
      this.allStats.set(stats);
    });

    this.socket.on('channel:stats', (stats: ChannelStats) => {
      this.channelStats.set(stats);
    });

    this.socket.on('channel:error', (error: any) => {
      console.error('Socket error:', error);
    });
  }

  subscribeToAll() {
    this.socket?.emit('subscribe:all');
  }

  unsubscribeFromAll() {
    this.socket?.emit('unsubscribe:all');
  }

  subscribeToChannel(id: string) {
    this.socket?.emit('subscribe:channel', id);
  }

  unsubscribeFromChannel(id: string) {
    this.socket?.emit('unsubscribe:channel', id);
  }

  disconnect() {
    this.socket?.disconnect();
  }
}
