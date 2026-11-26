export interface Codcont {
  id: number;
  cuentaContable: string;
  descripcion: string;
  vidaUtilAnios: number;
  coeficienteDepreciacion: number;
  deprecia: boolean;
  actualiza: boolean;
  observaciones: string | null;
}
