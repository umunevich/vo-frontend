import { Injectable, signal } from '@angular/core';
import { Estimator } from '@entities/euroc-run';

export type VoMode = 'stream' | 'file' | 'euroc';

export interface MediaData {
  ready(mode: VoMode): boolean
}

@Injectable({
  providedIn: 'root',
})
export class VoFormData implements MediaData {
  readonly selectedDevice = signal<MediaDeviceInfo | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly selectedConfigId = signal<string | null>(null);
  /** EuRoC mode: sequence on the backend and estimator (VO or VIO). */
  readonly selectedSequenceId = signal<string | null>(null);
  readonly selectedEstimator = signal<Estimator>('vio');

  ready(mode: VoMode): boolean {
    if (mode === 'euroc') {
      // Calibration comes from the sequence's sensor.yaml, not from a camera profile.
      return this.selectedSequenceId() !== null;
    }
    const modeSelected =  mode === 'stream' ? this.selectedDevice() !== null : this.selectedFile() !== null;

    return modeSelected && this.selectedConfigId() !== null;
  }
}
