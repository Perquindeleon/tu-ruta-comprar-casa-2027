import phase20ModalidadASimulation from '../../../src/ruta55/data/phase20ModalidadASimulation.json';
import type { RawSheetPayload } from './normalizer';

export function getPreviewSimulationPayload(_hostname?: string): RawSheetPayload {
  const payload = phase20ModalidadASimulation as unknown as RawSheetPayload;
  return {
    ...payload,
    Programs: phase20ModalidadASimulation.Programs.map(program =>
      program.program_id === 'SNAP'
        ? {
            ...program,
            allowed_jurisdictions: 'FL,US-50+DC',
            allowed_guide_variants: 'SNAP_FL',
          }
        : program
    ),
  };
}
