import { Component, input, model } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Estimator } from '@entities/euroc-run';

/** VO / VIO switch. VIO fuses the IMU with the camera, so only EuRoC input offers it. */
@Component({
  selector: 'app-estimator-toggle',
  imports: [MatButtonToggleModule, MatTooltipModule],
  template: `
    <mat-button-toggle-group
      class="estimator-toggle"
      aria-label="Estimator"
      [value]="value()"
      [disabled]="disabled()"
      (change)="value.set($event.value)">
      <mat-button-toggle value="vo" matTooltip="Camera only. Monocular VO has no metric scale.">
        VO
      </mat-button-toggle>
      <mat-button-toggle value="vio" matTooltip="Camera + IMU (error-state EKF). Metric scale from the IMU.">
        VIO
      </mat-button-toggle>
    </mat-button-toggle-group>
  `,
  styles: `.estimator-toggle { width: 100%; } .estimator-toggle mat-button-toggle { flex: 1; }`,
})
export class EstimatorToggle {
  value = model<Estimator>('vio');
  disabled = input(false);
}
