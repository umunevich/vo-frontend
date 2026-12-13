import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { EurocRunMessage, EurocRunSequence, Estimator } from '@entities/euroc-run';
import { Observable } from 'rxjs';

/**
 * VO / VIO on EuRoC sequences stored on the backend (frames + IMU are read there:
 * the browser has no IMU stream, so VIO is not available for webcam or .mp4 input).
 */
@Injectable({
  providedIn: 'root',
})
export class EurocRunService {
  constructor(private http: HttpClient) {}

  listSequences(): Observable<EurocRunSequence[]> {
    return this.http.get<EurocRunSequence[]>(`${environment.voBackendApiUrl}/vio/sequences`);
  }

  /** Starts a run; unsubscribing closes the socket, which stops the run on the backend. */
  run(sequenceId: string, mode: Estimator): Observable<EurocRunMessage> {
    return new Observable<EurocRunMessage>((subscriber) => {
      const url =
        `${environment.voBackendWsUrl}/euroc-run` +
        `?sequence_id=${encodeURIComponent(sequenceId)}&mode=${mode}`;
      const ws = new WebSocket(url);
      let finished = false;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as EurocRunMessage;
          subscriber.next(msg);
          if (msg.type === 'done' || msg.type === 'error') {
            finished = true;
            subscriber.complete();
          }
        } catch (error) {
          subscriber.error(error);
        }
      };
      ws.onerror = () => subscriber.error(new Error('Cannot reach the VO backend'));
      ws.onclose = () => {
        if (!finished) {
          subscriber.error(new Error('Connection closed before the run finished'));
        }
      };

      return () => {
        finished = true;
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
      };
    });
  }
}
