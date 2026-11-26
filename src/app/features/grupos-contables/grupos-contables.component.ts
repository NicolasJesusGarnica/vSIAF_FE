import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auxiliar } from '@core/models/auxiliar.model';
import { Codcont } from '@core/models/codcont.model';
import { GruposContablesService } from './services/grupos-contables.service';

@Component({
  selector: 'app-grupos-contables',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './grupos-contables.component.html',
  styleUrl: './grupos-contables.component.scss',
})
export class GruposContablesComponent implements OnInit {
  private readonly service = inject(GruposContablesService);
  private readonly router = inject(Router);

  // Estados reactivos (Signals)
  protected readonly codconts = signal<Codcont[]>([]);
  protected readonly selectedCodcont = signal<Codcont | null>(null);
  protected readonly auxiliares = signal<Auxiliar[]>([]);
  protected readonly selectedAuxiliar = signal<Auxiliar | null>(null);

  // Modo de operación: 'VIEW' (lectura), 'NEW' (creando nuevo auxiliar), 'EDIT' (modificando auxiliar)
  protected readonly mode = signal<'VIEW' | 'NEW' | 'EDIT'>('VIEW');

  // Campos para edición/creación del auxiliar
  protected readonly editCodigo = signal<string>('');
  protected readonly editNombre = signal<string>('');
  protected readonly loading = signal<boolean>(false);
  protected readonly statusMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarGrupos();
  }

  cargarGrupos(): void {
    this.loading.set(true);
    this.service.getCodconts().subscribe({
      next: (data) => {
        this.codconts.set(data);
        this.loading.set(false);
        if (data.length > 0) {
          // Seleccionar Edificaciones (ID 1) por defecto si existe
          const inicial = data.find((c) => c.id === 1) || data[0];
          this.seleccionarGrupo(inicial);
        }
      },
      error: () => this.loading.set(false),
    });
  }

  seleccionarGrupo(codcont: Codcont): void {
    this.selectedCodcont.set(codcont);
    this.selectedAuxiliar.set(null);
    this.mode.set('VIEW');
    this.statusMessage.set(null);
    this.cargarAuxiliares(codcont.id);
  }

  onGrupoChange(idStr: string): void {
    const id = Number(idStr);
    const found = this.codconts().find((c) => c.id === id);
    if (found) {
      this.seleccionarGrupo(found);
    }
  }

  cargarAuxiliares(codcontId: number): void {
    this.service.getAuxiliaresByCodcontId(codcontId).subscribe({
      next: (list) => {
        this.auxiliares.set(list);
        if (list.length > 0) {
          this.selectedAuxiliar.set(list[0]);
        }
      },
    });
  }

  selectAuxiliar(aux: Auxiliar): void {
    if (this.mode() !== 'VIEW') return;
    this.selectedAuxiliar.set(aux);
  }

  onNuevo(): void {
    const grupo = this.selectedCodcont();
    if (!grupo) return;

    // Calcular siguiente código correlativo numérico
    const existentes = this.auxiliares();
    let maxCodigo = 0;
    existentes.forEach((a) => {
      const num = parseInt(a.codigo, 10);
      if (!isNaN(num) && num > maxCodigo) {
        maxCodigo = num;
      }
    });
    const siguienteCodigo = (maxCodigo + 1).toString();

    this.editCodigo.set(siguienteCodigo);
    this.editNombre.set('');
    this.mode.set('NEW');
    this.statusMessage.set('Ingrese el nombre del nuevo auxiliar y presione Guardar.');
  }

  onModificar(): void {
    const aux = this.selectedAuxiliar();
    if (!aux) return;

    this.editCodigo.set(aux.codigo);
    this.editNombre.set(aux.nombre);
    this.mode.set('EDIT');
    this.statusMessage.set('Modifique el nombre del auxiliar y presione Guardar.');
  }

  onGuardar(): void {
    const nombre = this.editNombre().trim().toUpperCase();
    if (!nombre) {
      alert('Debe ingresar el nombre del auxiliar.');
      return;
    }

    const grupo = this.selectedCodcont();
    if (!grupo) return;

    if (this.mode() === 'NEW') {
      const nuevo: Auxiliar = {
        codigo: this.editCodigo().trim(),
        nombre: nombre,
        codcontId: grupo.id,
      };

      this.loading.set(true);
      this.service.createAuxiliar(nuevo).subscribe({
        next: (created) => {
          this.loading.set(false);
          this.mode.set('VIEW');
          this.cargarAuxiliares(grupo.id);
          this.selectedAuxiliar.set(created);
          this.statusMessage.set('Auxiliar registrado exitosamente.');
        },
        error: (err) => {
          this.loading.set(false);
          alert('Error al registrar auxiliar: ' + (err.error?.message || err.message));
        },
      });
    } else if (this.mode() === 'EDIT') {
      const actual = this.selectedAuxiliar();
      if (!actual || !actual.id) return;

      const modificado: Auxiliar = {
        ...actual,
        codigo: this.editCodigo().trim(),
        nombre: nombre,
      };

      this.loading.set(true);
      this.service.updateAuxiliar(actual.id, modificado).subscribe({
        next: (updated) => {
          this.loading.set(false);
          this.mode.set('VIEW');
          this.cargarAuxiliares(grupo.id);
          this.selectedAuxiliar.set(updated);
          this.statusMessage.set('Auxiliar modificado exitosamente.');
        },
        error: (err) => {
          this.loading.set(false);
          alert('Error al modificar auxiliar: ' + (err.error?.message || err.message));
        },
      });
    }
  }

  onEliminar(): void {
    const aux = this.selectedAuxiliar();
    if (!aux || !aux.id) {
      alert('Seleccione un auxiliar para eliminar.');
      return;
    }

    const conf = confirm(`¿Está seguro de eliminar el auxiliar "${aux.nombre}"?`);
    if (!conf) return;

    const grupo = this.selectedCodcont();
    if (!grupo) return;

    this.loading.set(true);
    this.service.deleteAuxiliar(aux.id).subscribe({
      next: () => {
        this.loading.set(false);
        this.selectedAuxiliar.set(null);
        this.cargarAuxiliares(grupo.id);
        this.statusMessage.set('Auxiliar eliminado correctamente.');
      },
      error: (err) => {
        this.loading.set(false);
        alert('No se pudo eliminar el auxiliar: ' + (err.error?.message || err.message));
      },
    });
  }

  onDeshacer(): void {
    this.mode.set('VIEW');
    this.editCodigo.set('');
    this.editNombre.set('');
    this.statusMessage.set(null);
  }

  onSalir(): void {
    this.router.navigateByUrl('/home');
  }
}
