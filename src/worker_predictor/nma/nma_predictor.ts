import type { PredictionInput } from "../../entity/PredictionInput";
import { DynamicModulusPredictorOutput } from "../../entity/PredictionOutput";
import { asyncRun } from "../../workerApi";
import pyScriptCode from "./worker_nma.py?raw";

const K_B = 1.380649e-23; // J/K
const N_A = 6.02214076e23; // 1/mol

/**
 * The normal-mode moduli are returned without prefactor (sum over modes).
 * The physical prefactor is k_B T / V, with the volume V = N / n_b given by
 * the number of beads N and the bead number density n_b = rho N_A / M_b.
 * See Gusev & Bernhard, Macromolecules 2024, doi:10.1021/acs.macromol.4c01429.
 */
export function computeModulusScaleMPa(
  input: PredictionInput,
  nBeads: number
): number {
  if (!nBeads || nBeads <= 0) return NaN;
  const rho = input.density.to("kg/m^3").scalar;
  const beadMass = input.bead_mass.to("kg/mol").scalar;
  const temperature = input.temperature.to("tempK").scalar;
  const beadNumberDensity = (rho / beadMass) * N_A; // 1/m^3
  return (K_B * temperature * beadNumberDensity) / nBeads / 1e6;
}

export class NMAPredictor {
  async predict(
    input: PredictionInput
  ): Promise<DynamicModulusPredictorOutput> {
    let result = await asyncRun(pyScriptCode, {
      prediction_input: input.toSimpleObject(),
    });

    if (result.hasOwnProperty("result")) {
      result = result.result;
    }
    if (result && result.hasOwnProperty("frequencies")) {
      let res = new DynamicModulusPredictorOutput();
      res.frequencies = result.frequencies;
      res.g_prime = result.g_prime;
      res.g_double_prime = result.g_double_prime;
      res.times = result.times;
      res.g_t = result.g_t;
      res.n_beads = result.n_beads;
      res.polymer_name = input.polymer_name;
      res.modulus_scale_mpa = computeModulusScaleMPa(input, result.n_beads);
      return res;
    }

    throw new Error(
      "Failed to predict NMA results: " + (result.hasOwnProperty("error") ? result.error : JSON.stringify(result))
    );
  }
}
