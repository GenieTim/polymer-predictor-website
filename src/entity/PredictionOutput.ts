import Qty from "js-quantities";

export class ModulusPredictionOutput {
  phantom_modulus!: Qty;
  entanglement_modulus!: Qty;
  w_soluble!: Qty;
  w_dangling!: Qty;

  public get w_active(): Qty {
    return Qty(1, "").sub(this.w_soluble).sub(this.w_dangling);
  }

  public get modulus(): Qty {
    return this.phantom_modulus.add(this.entanglement_modulus);
  }
}

export class DynamicModulusPredictorOutput {
  frequencies!: number[];
  g_prime!: number[];
  g_double_prime!: number[];
  /** Times in units of the Langevin time ζ/k. */
  times!: number[];
  /** Relaxation modulus G(t) at `times`, in the same reduced units as g_prime. */
  g_t!: number[];
  /**
   * Number of beads in the simulated network. The moduli above are in
   * reduced units (sum over normal modes); multiplying by k_B T / V with
   * V = n_beads / bead_density yields physical units.
   */
  n_beads!: number;
  /** k_B T / V in MPa, i.e. the factor converting g_prime/g_double_prime to MPa. */
  modulus_scale_mpa!: number;
  /** Name of the polymer preset the result was computed for. */
  polymer_name!: string;
}
