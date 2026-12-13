import { Component, OnInit, signal } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { EstimatorToggle } from '@components/shared/estimator-toggle/estimator-toggle';
import { EurocRunSequence } from '@entities/euroc-run';
import { EurocRunService } from '@services/euroc-run.service';
import { VoFormData } from '@services/vo-form-data';

@Component({
  selector: 'app-euroc-tab',
  imports: [MatFormFieldModule, MatSelectModule, EstimatorToggle],
  templateUrl: './euroc-tab.html',
  styleUrl: './euroc-tab.css',
})
export class EurocTab implements OnInit {
  sequences = signal<EurocRunSequence[]>([]);
  loadError = signal<string | null>(null);

  constructor(
    protected voFormData: VoFormData,
    private eurocRun: EurocRunService,
  ) {}

  ngOnInit(): void {
    this.eurocRun.listSequences().subscribe({
      next: (list) => {
        this.sequences.set(list);
        const current = list.find((s) => s.id === this.voFormData.selectedSequenceId() && s.available);
        if (!current) {
          this.voFormData.selectedSequenceId.set(list.find((s) => s.available)?.id ?? null);
        }
      },
      error: () => this.loadError.set('Cannot load sequences from the backend.'),
    });
  }
}
