import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, tap, throwError, timeout } from 'rxjs';
import { API_BASE_URL } from '@core/config/api.config';
import { Codcont } from '@core/models/codcont.model';
import { Auxiliar } from '@core/models/auxiliar.model';

@Injectable({
  providedIn: 'root',
})
export class GruposContablesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  // Catálogo oficial D.S. 24051 precargado para modo offline/demo
  private localCodconts: Codcont[] = [
    { id: 1, cuentaContable: '12301', descripcion: 'EDIFICACIONES', vidaUtilAnios: 40, coeficienteDepreciacion: 2.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 2, cuentaContable: '12302', descripcion: 'MUEBLES Y ENSERES DE OFICINA', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 3, cuentaContable: '12303', descripcion: 'MAQUINARIA EN GENERAL', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 4, cuentaContable: '12304', descripcion: 'EQUIPO MEDICO Y DE LABORATORIO', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 5, cuentaContable: '12305', descripcion: 'EQUIPO DE COMUNICACIONES', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 6, cuentaContable: '12306', descripcion: 'EQUIPO EDUCACIONAL Y RECREATIVO', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 7, cuentaContable: '12307', descripcion: 'BARCOS Y LANCHAS EN GENERAL', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 8, cuentaContable: '12308', descripcion: 'VEHICULOS AUTOMOTORES', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 9, cuentaContable: '12309', descripcion: 'AVIONES', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 10, cuentaContable: '12310', descripcion: 'MAQUINARIA PARA LA CONSTRUCCION', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 11, cuentaContable: '12311', descripcion: 'MAQUINARIA AGRICOLA', vidaUtilAnios: 4, coeficienteDepreciacion: 25.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 12, cuentaContable: '12312', descripcion: 'ANIMALES DE TRABAJO', vidaUtilAnios: 4, coeficienteDepreciacion: 25.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 13, cuentaContable: '12313', descripcion: 'HERRAMIENTAS EN GENERAL', vidaUtilAnios: 4, coeficienteDepreciacion: 25.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 14, cuentaContable: '12314', descripcion: 'REPRODUCTORES Y HEMBRAS DE PEDIGREE', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 15, cuentaContable: '12315', descripcion: 'EQUIPOS DE COMPUTACION', vidaUtilAnios: 4, coeficienteDepreciacion: 25.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 16, cuentaContable: '12316', descripcion: 'CANALES DE REGADIO Y POZOS', vidaUtilAnios: 20, coeficienteDepreciacion: 5.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 17, cuentaContable: '12317', descripcion: 'ESTANQUES, BAÑADEROS Y ABREVADEROS', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 18, cuentaContable: '12318', descripcion: 'ALAMBRADOS, TRANQUERAS Y VALLAS', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 19, cuentaContable: '12319', descripcion: 'VIVIENDAS PARA EL PERSONAL', vidaUtilAnios: 20, coeficienteDepreciacion: 5.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 20, cuentaContable: '12320', descripcion: 'MUEBLES Y ENSERES EN VIVIENDAS DE PERSONAL', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 21, cuentaContable: '12321', descripcion: 'SILOS, ALMACENES Y GALPONES', vidaUtilAnios: 20, coeficienteDepreciacion: 5.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 22, cuentaContable: '12322', descripcion: 'TINGLADOS Y COBERTIZOS DE MADERA', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 23, cuentaContable: '12323', descripcion: 'TINGLADOS Y COBERTIZOS DE METAL', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 24, cuentaContable: '12324', descripcion: 'INSTALACION DE ELECTRIFICACION Y TELEFONIA RURAL', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 25, cuentaContable: '12325', descripcion: 'CAMINOS INTERIORES', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 26, cuentaContable: '12326', descripcion: 'CAÑA DE AZUCAR', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 27, cuentaContable: '12327', descripcion: 'VIDES', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 28, cuentaContable: '12328', descripcion: 'FRUTALES', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 29, cuentaContable: '12329', descripcion: 'LINEAS DE RECOLECCION DE LA INDUSTRIA PETROLERA', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 30, cuentaContable: '12330', descripcion: 'POZOS PETROLEROS', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 31, cuentaContable: '12331', descripcion: 'EQUIPOS DE CAMPO DE LA INDUSTRIA PETROLERA', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 32, cuentaContable: '12332', descripcion: 'PLANTA DE PROCESAMIENTO DE LA INDUSTRIA PETROLERA', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 33, cuentaContable: '12333', descripcion: 'DUCTOS DE LA INDUSTRIA PETROLERA', vidaUtilAnios: 10, coeficienteDepreciacion: 10.0, deprecia: true, actualiza: true, observaciones: null },
    { id: 34, cuentaContable: '12334', descripcion: 'TERRENOS', vidaUtilAnios: 0, coeficienteDepreciacion: 0.0, deprecia: false, actualiza: true, observaciones: null },
    { id: 36, cuentaContable: '12336', descripcion: 'OTROS ACTIVOS FIJOS', vidaUtilAnios: 0, coeficienteDepreciacion: 0.0, deprecia: false, actualiza: false, observaciones: null },
    { id: 37, cuentaContable: '12337', descripcion: 'ACTIVOS INTANGIBLES', vidaUtilAnios: 5, coeficienteDepreciacion: 20.0, deprecia: true, actualiza: true, observaciones: 'Vida util cambiado de 4 anos a 5 anos en fecha 19/12/2000, por instrucciones de Ximena Rodriguez y Lic. Mario Costas. Existe una nota de respaldo del Colegio de Auditores y/o Contadores.' },
    { id: 38, cuentaContable: '12338', descripcion: 'EQUIPO E INSTALACIONES', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 39, cuentaContable: '12339', descripcion: 'OTRAS PLANTACIONES', vidaUtilAnios: 8, coeficienteDepreciacion: 12.5, deprecia: true, actualiza: true, observaciones: null },
    { id: 40, cuentaContable: '12340', descripcion: 'ACTIVOS MUSEOLOGICOS Y CULTURALES', vidaUtilAnios: 0, coeficienteDepreciacion: 0.0, deprecia: false, actualiza: false, observaciones: null }
  ];

  // Auxiliares precargados exactamente como en el VSIAF original (auxiliar.DBF)
  private localAuxiliares: Auxiliar[] = [
    { id: 1, entidad: '143', unidad: 'UATF', codigo: '1', nombre: 'CASA DE 50 M', observaciones: null, usuar: 'admin', codcontId: 1 },
    { id: 2, entidad: '143', unidad: 'UATF', codigo: '2', nombre: 'OFICINA 40 M', observaciones: null, usuar: 'admin', codcontId: 1 },
    { id: 3, entidad: '143', unidad: 'UATF', codigo: '1', nombre: 'TELEFONO CELULAR J7', observaciones: null, usuar: 'admin', codcontId: 5 },
    { id: 4, entidad: '143', unidad: 'UATF', codigo: '1', nombre: 'TERRENO DE 70 M2', observaciones: null, usuar: 'admin', codcontId: 34 }
  ];

  getLocalCodconts(): Codcont[] {
    return [...this.localCodconts];
  }

  getLocalAuxiliares(codcontId: number): Auxiliar[] {
    return this.localAuxiliares.filter(a => a.codcontId === codcontId);
  }

  getCodconts(): Observable<Codcont[]> {
    return this.http.get<Codcont[]>(`${this.baseUrl}/codcont`).pipe(
      timeout(45000),
      tap((data) => {
        if (data && data.length > 0) {
          this.localCodconts = data;
        }
      }),
      catchError(() => of(this.localCodconts))
    );
  }

  updateCodcont(id: number, codcont: Codcont): Observable<Codcont> {
    return this.http.put<Codcont>(`${this.baseUrl}/codcont/${id}`, codcont).pipe(
      timeout(25000),
      tap((updated) => {
        const idx = this.localCodconts.findIndex(c => c.id === id);
        if (idx !== -1) {
          this.localCodconts[idx] = updated;
        }
      }),
      catchError(() => {
        const idx = this.localCodconts.findIndex(c => c.id === id);
        if (idx !== -1) {
          this.localCodconts[idx] = { ...this.localCodconts[idx], ...codcont };
          return of(this.localCodconts[idx]);
        }
        return of(codcont);
      })
    );
  }

  getAuxiliaresByCodcontId(codcontId: number): Observable<Auxiliar[]> {
    return this.http.get<Auxiliar[]>(`${this.baseUrl}/auxiliares/por-codcont/${codcontId}`).pipe(
      timeout(25000),
      map((list) =>
        list.map((a) => ({
          ...a,
          codcontId: a.codcontId ?? (a as unknown as { codcont?: { id?: number } }).codcont?.id ?? codcontId,
        }))
      ),
      tap((remotos) => {
        // Sincronizar caché local para este grupo manteniendo consistencia
        this.localAuxiliares = [
          ...this.localAuxiliares.filter((a) => a.codcontId !== codcontId),
          ...remotos,
        ];
      }),
      catchError(() => of(this.getLocalAuxiliares(codcontId)))
    );
  }

  createAuxiliar(auxiliar: Auxiliar): Observable<Auxiliar> {
    return this.http.post<Auxiliar>(`${this.baseUrl}/auxiliares`, auxiliar).pipe(
      timeout(25000),
      map((created) => ({
        ...created,
        codcontId: created.codcontId ?? auxiliar.codcontId,
      })),
      tap((created) => {
        this.localAuxiliares.push(created);
      }),
      catchError((err) => {
        if (err?.status >= 400) return throwError(() => err);
        const newId = (this.localAuxiliares.length ? Math.max(...this.localAuxiliares.map(a => a.id || 0)) : 0) + 1;
        const created: Auxiliar = { ...auxiliar, id: newId };
        this.localAuxiliares.push(created);
        return of(created);
      })
    );
  }

  updateAuxiliar(id: number, auxiliar: Auxiliar): Observable<Auxiliar> {
    return this.http.put<Auxiliar>(`${this.baseUrl}/auxiliares/${id}`, auxiliar).pipe(
      timeout(25000),
      map((updated) => ({
        ...updated,
        codcontId: updated.codcontId ?? auxiliar.codcontId,
      })),
      tap((updated) => {
        const idx = this.localAuxiliares.findIndex((a) => a.id === id);
        if (idx !== -1) {
          this.localAuxiliares[idx] = { ...this.localAuxiliares[idx], ...updated };
        }
      }),
      catchError((err) => {
        if (err?.status >= 400) return throwError(() => err);
        const idx = this.localAuxiliares.findIndex((a) => a.id === id);
        if (idx !== -1) {
          this.localAuxiliares[idx] = { ...this.localAuxiliares[idx], ...auxiliar };
          return of(this.localAuxiliares[idx]);
        }
        return of(auxiliar);
      })
    );
  }

  tieneDependencias(id: number): Observable<boolean> {
    return this.http.get<{ tieneDependencias: boolean }>(`${this.baseUrl}/auxiliares/${id}/dependencias`).pipe(
      timeout(10000),
      map((res) => Boolean(res?.tieneDependencias)),
      catchError(() => of(id === 1 || id === 3))
    );
  }

  deleteAuxiliar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/auxiliares/${id}`).pipe(
      timeout(25000),
      tap(() => {
        this.localAuxiliares = this.localAuxiliares.filter((a) => a.id !== id);
      }),
      catchError((err) => {
        if (err?.status >= 400) return throwError(() => err);
        this.localAuxiliares = this.localAuxiliares.filter((a) => a.id !== id);
        return of(void 0);
      })
    );
  }
}
