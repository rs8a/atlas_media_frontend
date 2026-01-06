import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Channel, ChannelStats, ChannelLog } from '../models/channel.interface';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChannelService {
  private readonly apiUrl = environment.apiUrl + '/channels';

  constructor(private http: HttpClient) {}

  getChannels(): Observable<Channel[]> {
    return this.http.get<Channel[]>(this.apiUrl);
  }

  getChannel(id: string): Observable<Channel> {
    return this.http.get<Channel>(`${this.apiUrl}/${id}`);
  }

  createChannel(channel: Partial<Channel>): Observable<Channel> {
    return this.http.post<Channel>(this.apiUrl, channel);
  }

  updateChannel(id: string, channel: Partial<Channel>): Observable<Channel> {
    return this.http.put<Channel>(`${this.apiUrl}/${id}`, channel);
  }

  deleteChannel(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  startChannel(id: string): Observable<Channel> {
    return this.http.post<Channel>(`${this.apiUrl}/${id}/start`, {});
  }

  stopChannel(id: string): Observable<Channel> {
    return this.http.post<Channel>(`${this.apiUrl}/${id}/stop`, {});
  }

  restartChannel(id: string): Observable<Channel> {
    return this.http.post<Channel>(`${this.apiUrl}/${id}/restart`, {});
  }

  getChannelStatus(id: string): Observable<ChannelStats> {
    return this.http.get<ChannelStats>(`${this.apiUrl}/${id}/status`);
  }

  getChannelLogs(id: string, limit = 100, offset = 0, level?: string): Observable<{ logs: ChannelLog[], pagination: any }> {
    let url = `${this.apiUrl}/${id}/logs?limit=${limit}&offset=${offset}`;
    if (level) url += `&level=${level}`;
    return this.http.get<{ logs: ChannelLog[], pagination: any }>(url);
  }

  clearChannelLogs(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/logs`);
  }

  analyzeAudio(url: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/analyze-audio`, { url });
  }
}
