import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { EstimatorToggle } from '@components/shared/estimator-toggle/estimator-toggle';
import { EurocRunDone, EurocRunMessage, EurocRunSequence, Estimator } from '@entities/euroc-run';
import { EurocRunService } from '@services/euroc-run.service';
import { VoFormData } from '@services/vo-form-data';
import * as Plotly from 'plotly.js-dist-min';
import { Subscription } from 'rxjs';

const COLORS: Record<Estimator, string> = { vo: '#1f6feb', vio: '#d4570b' };

@Component({
  selector: 'app-euroc-workspace',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    EstimatorToggle,
  ],
  templateUrl: './euroc.html',
  styleUrl: './euroc.css',
})
export class EurocWorkspace implements OnInit, OnDestroy {
  @ViewChild('plotElement', { static: true }) plotElement!: ElementRef<HTMLDivElement>;

  sequences = signal<EurocRunSequence[]>([]);
  running = signal(false);
  frame = signal(0);
  nFrames = signal(0);
  tracking = signal<'ok' | 'lost' | null>(null);
  vioInitialized = signal<boolean | null>(null);
  scale = signal<number | null>(null);
  result = signal<EurocRunDone | null>(null);
  error = signal<string | null>(null);
  /** Finished runs in this session, newest first, so VO and VIO can be compared side by side. */
  history = signal<EurocRunDone[]>([]);

  progressPct = computed(() => (this.nFrames() > 0 ? (100 * this.frame()) / this.nFrames() : 0));
  runMode = signal<Estimator>('vio');

  private run$: Subscription | null = null;
  private listSub: Subscription | null = null;

  constructor(
    protected voFormData: VoFormData,
    private eurocRun: EurocRunService,
  ) {}

  ngOnInit(): void {
    this.initLivePlot('vio');
    this.listSub = this.eurocRun.listSequences().subscribe({
      next: (list) => {
        this.sequences.set(list);
        if (!this.voFormData.selectedSequenceId()) {
          this.voFormData.selectedSequenceId.set(list.find((s) => s.available)?.id ?? null);
        }
      },
      error: () => this.error.set('Cannot load sequences from the backend.'),
    });
  }

  ngOnDestroy(): void {
    this.stop();
    this.listSub?.unsubscribe();
  }

  start(): void {
    const sequenceId = this.voFormData.selectedSequenceId();
    if (!sequenceId || this.running()) return;
    const mode = this.voFormData.selectedEstimator();

    this.runMode.set(mode);
    this.result.set(null);
    this.error.set(null);
    this.frame.set(0);
    this.nFrames.set(0);
    this.tracking.set(null);
    this.vioInitialized.set(null);
    this.scale.set(null);
    this.running.set(true);
    this.initLivePlot(mode);

    this.run$ = this.eurocRun.run(sequenceId, mode).subscribe({
      next: (msg) => this.onMessage(msg),
      error: (err: Error) => {
        this.error.set(err.message);
        this.running.set(false);
      },
      complete: () => this.running.set(false),
    });
  }

  stop(): void {
    this.run$?.unsubscribe();
    this.run$ = null;
    this.running.set(false);
  }

  private onMessage(msg: EurocRunMessage): void {
    switch (msg.type) {
      case 'start':
        this.nFrames.set(msg.n_frames);
        break;
      case 'progress':
        this.frame.set(msg.frame);
        if (msg.tracking !== null) this.tracking.set(msg.tracking);
        if (msg.vio_initialized !== null) this.vioInitialized.set(msg.vio_initialized);
        if (msg.scale !== null) this.scale.set(msg.scale);
        if (msg.points.length) {
          Plotly.extendTraces(
            this.plotElement.nativeElement,
            {
              x: [msg.points.map((p) => p[0])],
              y: [msg.points.map((p) => p[1])],
              z: [msg.points.map((p) => p[2])],
            },
            [0],
          );
        }
        break;
      case 'done':
        this.result.set(msg);
        this.history.update((h) => [msg, ...h]);
        if (msg.error) {
          this.error.set(msg.error);
        } else {
          this.renderResultPlot(msg);
        }
        break;
      case 'error':
        this.error.set(msg.detail);
        break;
    }
  }

  private initLivePlot(mode: Estimator): void {
    const trace: Plotly.Data = {
      x: [], y: [], z: [],
      mode: 'lines',
      line: { width: 3, color: COLORS[mode] },
      type: 'scatter3d',
      name: mode === 'vio' ? 'VIO (metres, gravity-aligned)' : 'VO (arbitrary units)',
    };
    const layout: Partial<Plotly.Layout> = {
      title: { text: mode === 'vio' ? 'VIO trajectory (live)' : 'VO trajectory (live)' },
      margin: { l: 0, r: 0, b: 0, t: 40 },
      scene: { aspectmode: 'data' },
      uirevision: 'euroc-live',
      showlegend: true,
    };
    Plotly.purge(this.plotElement.nativeElement);
    Plotly.newPlot(this.plotElement.nativeElement, [trace], layout, { responsive: true });
  }

  private renderResultPlot(r: EurocRunDone): void {
    const gt = r.ground_truth_positions ?? [];
    const est = r.aligned_positions ?? [];
    const traces: Plotly.Data[] = [
      {
        x: gt.map((p) => p[0]), y: gt.map((p) => p[1]), z: gt.map((p) => p[2]),
        mode: 'lines', line: { width: 3, color: '#2da44e' }, type: 'scatter3d', name: 'Ground truth',
      },
      {
        x: est.map((p) => p[0]), y: est.map((p) => p[1]), z: est.map((p) => p[2]),
        mode: 'lines', line: { width: 3, color: COLORS[r.mode] }, type: 'scatter3d',
        name: `${r.mode.toUpperCase()} · ${r.alignment}`,
      },
    ];
    const layout: Partial<Plotly.Layout> = {
      title: {
        text: `${r.mode.toUpperCase()} vs ${r.sequence_id}: ATE RMSE ${r.ate_rmse_m?.toFixed(3)} m`,
      },
      margin: { l: 0, r: 0, b: 0, t: 40 },
      scene: {
        xaxis: { title: { text: 'X [m]' } },
        yaxis: { title: { text: 'Y [m]' } },
        zaxis: { title: { text: 'Z [m]' } },
        aspectmode: 'data',
      },
      uirevision: 'euroc-result',
    };
    // Fresh plot: the live view's camera/zoom would otherwise carry over to the result.
    Plotly.purge(this.plotElement.nativeElement);
    Plotly.newPlot(this.plotElement.nativeElement, traces, layout, { responsive: true });
  }
}
