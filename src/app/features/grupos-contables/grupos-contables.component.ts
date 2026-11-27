import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, OnInit, ViewChild, inject, signal } from '@angular/core';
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

  @ViewChild('comboboxWrapper') comboboxWrapper?: ElementRef<HTMLElement>;
  @ViewChild('dropdownList') dropdownList?: ElementRef<HTMLElement>;

  // Catálogo completo de grupos contables
  protected readonly codconts = signal<Codcont[]>([]);
  protected readonly selectedCodcont = signal<Codcont | null>(null);
  protected readonly dropdownOpen = signal<boolean>(false);
  protected readonly barraBackground = `url('assets/images/barra.jpg')`;

  // Campos principales del Grupo Contable (editables en modo EDIT)
  protected readonly grupoId = signal<number>(1);
  protected readonly vidaUtil = signal<number>(40);
  protected readonly nombre = signal<string>('EDIFICACIONES');
  protected readonly observaciones = signal<string>('');
  protected readonly deprecia = signal<boolean>(true);
  protected readonly actualiza = signal<boolean>(true);

  // Subtabla de Auxiliares
  protected readonly auxiliares = signal<Auxiliar[]>([]);
  protected readonly selectedAuxiliar = signal<Auxiliar | null>(null);

  // Modo de operación: 'VIEW' | 'NEW' | 'EDIT'
  protected readonly mode = signal<'VIEW' | 'NEW' | 'EDIT'>('VIEW');

  // Campos temporales para crear/editar auxiliar
  protected readonly editCodigo = signal<string>('');
  protected readonly editNombre = signal<string>('');
  protected readonly loading = signal<boolean>(false);
  protected readonly statusMessage = signal<string | null>(null);

  constructor() {
    // Inicialización inmediata síncrona con el catálogo local para evitar cualquier pantalla vacía
    const iniciales = this.service.getLocalCodconts();
    this.codconts.set(iniciales);
    if (iniciales.length > 0) {
      this.aplicarGrupo(iniciales[0]);
    }
  }

  ngOnInit(): void {
    this.cargarGruposDesdeServidor();
  }

  cargarGruposDesdeServidor(): void {
    // Sincronización silenciosa en segundo plano: NO bloquea Guardar/Eliminar ni sobrescribe ediciones activas
    this.service.getCodconts().subscribe({
      next: (data) => {
        if (data && data.length > 0 && this.mode() === 'VIEW') {
          this.codconts.set(data);
          const actualId = this.grupoId();
          const actual = data.find((c) => c.id === actualId) || data[0];
          this.aplicarGrupo(actual);
        }
      },
    });
  }

  aplicarGrupo(c: Codcont): void {
    this.selectedCodcont.set(c);
    this.grupoId.set(c.id);
    this.vidaUtil.set(c.vidaUtilAnios || 0);
    this.nombre.set(c.descripcion || '');
    this.observaciones.set(c.observaciones || '');
    this.deprecia.set(Boolean(c.deprecia));
    this.actualiza.set(Boolean(c.actualiza));

    this.cargarAuxiliares(c.id);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.dropdownOpen()) return;
    const target = event.target as Node | null;
    if (this.comboboxWrapper && target && !this.comboboxWrapper.nativeElement.contains(target)) {
      this.dropdownOpen.set(false);
    }
  }

  toggleDropdown(): void {
    if (this.mode() !== 'VIEW') return;
    const next = !this.dropdownOpen();
    this.dropdownOpen.set(next);
    if (next) {
      this.scrollToSelectedOption();
    }
  }

  selectGrupoFromDropdown(c: Codcont, event: MouseEvent): void {
    event.stopPropagation();
    this.dropdownOpen.set(false);
    this.aplicarGrupo(c);
  }

  onComboKeydown(event: KeyboardEvent): void {
    if (this.mode() !== 'VIEW') return;
    const list = this.codconts();
    if (!list.length) return;

    if (event.key === 'Escape') {
      this.dropdownOpen.set(false);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.toggleDropdown();
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const idx = list.findIndex((c) => c.id === this.grupoId());
      const nextIdx =
        event.key === 'ArrowDown'
          ? Math.min(idx + 1, list.length - 1)
          : Math.max(idx - 1, 0);
      if (nextIdx >= 0 && list[nextIdx]) {
        this.aplicarGrupo(list[nextIdx]);
        if (this.dropdownOpen()) {
          this.scrollToSelectedOption();
        }
      }
    }
  }

  private scrollToSelectedOption(): void {
    setTimeout(() => {
      const container = this.dropdownList?.nativeElement;
      if (!container) return;
      const selected = container.querySelector('.fox-combobox__item--selected') as HTMLElement | null;
      if (selected) {
        selected.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  onGrupoIdChange(val: string): void {
    const num = parseInt(val, 10);
    if (isNaN(num)) return;
    const found = this.codconts().find((c) => c.id === num);
    if (found) {
      this.aplicarGrupo(found);
    } else {
      this.grupoId.set(num);
    }
  }

  cargarAuxiliares(codcontId: number): void {
    // Carga síncrona inmediata de la memoria local
    const locales = this.service.getLocalAuxiliares(codcontId);
    this.auxiliares.set(locales);
    this.selectedAuxiliar.set(locales.length > 0 ? locales[0] : null);

    // Y sincronización asíncrona con el backend
    this.service.getAuxiliaresByCodcontId(codcontId).subscribe({
      next: (remotos) => {
        this.auxiliares.set(remotos);
        if (remotos.length > 0 && !this.selectedAuxiliar()) {
          this.selectedAuxiliar.set(remotos[0]);
        }
      },
    });
  }

  selectAuxiliar(aux: Auxiliar): void {
    if (this.mode() !== 'VIEW') return;
    this.selectedAuxiliar.set(aux);
  }

  toggleFlag(flag: 'deprecia' | 'actualiza'): void {
    if (this.mode() !== 'EDIT') return;
    if (flag === 'deprecia') {
      this.deprecia.update((v) => !v);
    } else {
      this.actualiza.update((v) => !v);
    }
  }

  onNuevo(): void {
    this.dropdownOpen.set(false);
    this.loading.set(false);
    // En modo NUEVO se agrega un nuevo auxiliar al grupo actual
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
    this.statusMessage.set('Ingrese el nombre del auxiliar y presione Guardar.');
  }

  onModificar(): void {
    this.dropdownOpen.set(false);
    this.loading.set(false);
    this.mode.set('EDIT');
    const aux = this.selectedAuxiliar();
    if (aux) {
      this.editCodigo.set(aux.codigo);
      this.editNombre.set(aux.nombre);
    }
    this.statusMessage.set('Modifique los campos (Vida Útil, Deprecia, Actualiza, Observaciones o Auxiliar) y presione Guardar.');
  }

  onGuardar(): void {
    const grupo = this.selectedCodcont();
    if (!grupo) return;

    if (this.mode() === 'NEW') {
      const nombreAux = this.editNombre().trim().toUpperCase();
      if (!nombreAux) {
        alert('Debe ingresar el nombre del auxiliar.');
        return;
      }

      const nuevoAux: Auxiliar = {
        codigo: this.editCodigo().trim(),
        nombre: nombreAux,
        codcontId: grupo.id,
      };

      this.loading.set(true);
      this.service.createAuxiliar(nuevoAux).subscribe({
        next: (created) => {
          this.loading.set(false);
          this.mode.set('VIEW');
          this.auxiliares.set(this.service.getLocalAuxiliares(grupo.id));
          this.selectedAuxiliar.set(created);
          this.statusMessage.set('Auxiliar agregado exitosamente.');
        },
        error: (err) => {
          this.loading.set(false);
          alert('Error al registrar auxiliar: ' + (err.error?.message || err.message));
        },
      });
    } else if (this.mode() === 'EDIT') {
      // Guardar cambios del Grupo Contable (Vida Útil, Observaciones, Deprecia, Actualiza)
      const codcontModificado: Codcont = {
        ...grupo,
        vidaUtilAnios: this.vidaUtil(),
        observaciones: this.observaciones().trim() || null,
        deprecia: this.deprecia(),
        actualiza: this.actualiza(),
      };

      this.loading.set(true);
      this.service.updateCodcont(grupo.id, codcontModificado).subscribe({
        next: (updatedCodcont) => {
          this.selectedCodcont.set(updatedCodcont);

          // Si también se estaba editando un auxiliar existente
          const aux = this.selectedAuxiliar();
          const nuevoNombreAux = this.editNombre().trim().toUpperCase();

          if (aux && aux.id && nuevoNombreAux && nuevoNombreAux !== aux.nombre) {
            const auxModificado: Auxiliar = {
              ...aux,
              nombre: nuevoNombreAux,
            };
            this.service.updateAuxiliar(aux.id, auxModificado).subscribe({
              next: (updatedAux) => {
                this.loading.set(false);
                this.mode.set('VIEW');
                this.auxiliares.set(this.service.getLocalAuxiliares(grupo.id));
                this.selectedAuxiliar.set(updatedAux);
                this.statusMessage.set('Cambios guardados exitosamente.');
              },
              error: () => {
                this.loading.set(false);
                this.mode.set('VIEW');
                this.auxiliares.set(this.service.getLocalAuxiliares(grupo.id));
                this.statusMessage.set('Grupo guardado.');
              },
            });
          } else {
            this.loading.set(false);
            this.mode.set('VIEW');
            this.statusMessage.set('Cambios guardados exitosamente.');
          }
        },
        error: (err) => {
          this.loading.set(false);
          alert('Error al guardar cambios: ' + (err.error?.message || err.message));
        },
      });
    }
  }

  onDeshacer(): void {
    this.loading.set(false);
    const grupo = this.selectedCodcont();
    if (grupo) {
      this.aplicarGrupo(grupo);
    }
    this.mode.set('VIEW');
    this.editCodigo.set('');
    this.editNombre.set('');
    this.statusMessage.set(null);
  }

  onEliminar(): void {
    const aux = this.selectedAuxiliar();
    if (!aux || !aux.id) {
      alert('Seleccione un auxiliar de la tabla para eliminar.');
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
        const restantes = this.service.getLocalAuxiliares(grupo.id);
        this.auxiliares.set(restantes);
        this.selectedAuxiliar.set(restantes.length > 0 ? restantes[0] : null);
        this.statusMessage.set('Auxiliar eliminado correctamente.');
      },
      error: (err) => {
        this.loading.set(false);
        alert('No se pudo eliminar el auxiliar: ' + (err.error?.message || err.message));
      },
    });
  }

  onSalir(): void {
    this.router.navigateByUrl('/home');
  }
}
