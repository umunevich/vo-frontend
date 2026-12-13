import { Inject, Injectable } from '@angular/core';
import { VoRouter } from '@entities/vo-router';
import { VoFormData } from '../vo-form-data';
import { Switch, VoReady, VoStart } from './interface';

@Injectable({
  providedIn: 'root',
})
export class EurocStrategy implements VoStart, VoReady, Switch {
  constructor(
    @Inject(VoRouter) private voRouter: VoRouter,
    private voData: VoFormData,
  ) {}

  launch(): void {
    this.voRouter.navigate('/monocular-visual-odometry/workspace/euroc');
  }

  ready(): boolean {
    return this.voData.ready('euroc');
  }

  switchOn(): void {
    this.voData.selectedDevice.set(null);
    this.voData.selectedFile.set(null);
  }
}
