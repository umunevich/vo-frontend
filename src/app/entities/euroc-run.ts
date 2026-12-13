/** Estimator run on an EuRoC sequence: VO = camera only, VIO = camera + IMU (EKF). */
export type Estimator = 'vo' | 'vio';

export interface EurocRunSequence {
  id: string;
  label: string;
  available: boolean;
  frame_count: number;
}

export interface EurocRunStart {
  type: 'start';
  sequence_id: string;
  mode: Estimator;
  n_frames: number;
}

export interface EurocRunProgress {
  type: 'progress';
  frame: number;
  n_frames: number;
  tracking: 'ok' | 'lost' | null;
  vio_initialized: boolean | null;
  scale: number | null;
  /** Poses produced since the previous message: VO in arbitrary units, VIO in metres. */
  points: [number, number, number][];
}

export interface EurocRunStats {
  frames: number;
  vo_ok_frames: number;
  vo_sessions: number;
  vo_ms_per_frame: number;
  ekf_ms_per_frame: number;
  vio_initialized: boolean;
  vio_init_time_s: number | null;
  vio_updates: number;
  vio_rejected: number;
  vio_realignments: number;
  vio_final_scale: number | null;
}

export interface EurocRunDone {
  type: 'done';
  sequence_id: string;
  mode: Estimator;
  n_poses: number;
  stats: EurocRunStats;
  error?: string;
  alignment?: string;
  ate_rmse_m?: number;
  ate_median_m?: number;
  ate_max_m?: number;
  sim3_scale?: number;
  scale_err_pct?: number | null;
  gt_path_length_m?: number;
  est_path_length_m?: number;
  end_error_m?: number;
  end_error_pct?: number | null;
  aligned_positions?: number[][];
  ground_truth_positions?: number[][];
}

export interface EurocRunError {
  type: 'error';
  detail: string;
}

export type EurocRunMessage = EurocRunStart | EurocRunProgress | EurocRunDone | EurocRunError;
