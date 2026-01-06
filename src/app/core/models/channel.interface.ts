export interface Channel {
  id: string;
  name: string;
  slug: string;
  status: 'running' | 'stopped' | 'error' | 'restarting';
  input_url: string;
  ffmpeg_params: any;
  outputs: any[];
  urlOutputs?: {
    hls?: Array<{ url?: string; fullUrl: string; [key: string]: any }>;
    udp?: Array<{ host?: string; port?: number; fullUrl: string; [key: string]: any }>;
    dvb?: Array<{ fullUrl: string; [key: string]: any }>;
    file?: Array<{ fullUrl: string; [key: string]: any }>;
  };
  auto_restart: boolean;
  pid: number | null;
  created_at: string;
  updated_at: string;
}

export interface ChannelStats {
  channel: Channel;
  isRunning: boolean;
  processInfo?: {
    pid: number;
    systemInfo?: {
      pid: number;
      elapsedTime: string;
      cpuPercent: number;
      memoryPercent: number;
      command: string;
      network: {
        rxBytes: number;
        txBytes: number;
        totalBytes: number;
        activeConnections: number;
        rxBytesFormatted: string;
        txBytesFormatted: string;
        totalBytesFormatted: string;
        rxRate?: string;
        txRate?: string;
      };
    };
  };
}

export interface ChannelLog {
  id: number;
  channel_id: string;
  level: 'info' | 'warning' | 'error';
  message: string;
  created_at: string;
}
