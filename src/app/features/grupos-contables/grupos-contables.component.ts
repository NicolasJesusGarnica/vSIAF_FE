import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auxiliar } from '@core/models/auxiliar.model';
import { Codcont } from '@core/models/codcont.model';
import { AtencionDialogComponent } from './components/atencion-dialog.component';
import { GruposContablesService } from './services/grupos-contables.service';

@Component({
  selector: 'app-grupos-contables',
  standalone: true,
  imports: [CommonModule, FormsModule, AtencionDialogComponent],
  templateUrl: './grupos-contables.component.html',
  styleUrl: './grupos-contables.component.scss',
})
export class GruposContablesComponent implements OnInit {
  private readonly service = inject(GruposContablesService);
  private readonly router = inject(Router);

  @ViewChild('comboboxWrapper') comboboxWrapper?: ElementRef<HTMLElement>;
  @ViewChild('dropdownList') dropdownList?: ElementRef<HTMLElement>;
  @ViewChild('auxInput') auxInput?: ElementRef<HTMLInputElement>;
  @ViewChild('vsiafWindow') vsiafWindow?: ElementRef<HTMLElement>;

  // Catálogo completo de grupos contables
  protected readonly codconts = signal<Codcont[]>([]);
  protected readonly selectedCodcont = signal<Codcont | null>(null);
  protected readonly dropdownOpen = signal<boolean>(false);
  protected readonly barraBackground = `url('assets/images/barra.jpg')`;

  // Posición arrastrable de la ventana
  protected readonly posX = signal<number>(0);
  protected readonly posY = signal<number>(0);
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;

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
  protected readonly confirmDeleteAux = signal<Auxiliar | null>(null);
  protected readonly alertMessage = signal<string | null>(null);
  protected readonly alertTitle = signal<string>('VSIAF');
  protected readonly alertType = signal<'info' | 'plain'>('info');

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

  startDrag(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.dragging = true;
    this.dragStartX = event.clientX - this.posX();
    this.dragStartY = event.clientY - this.posY();
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    if (!this.dragging) return;
    let nextX = event.clientX - this.dragStartX;
    let nextY = event.clientY - this.dragStartY;

    const overlayEl = this.vsiafWindow?.nativeElement.parentElement;
    if (overlayEl) {
      const overlayRect = overlayEl.getBoundingClientRect();
      const winRect = this.vsiafWindow!.nativeElement.getBoundingClientRect();
      const maxX = Math.max(0, (overlayRect.width + winRect.width) / 2 - 100);
      const minY = -Math.max(0, (overlayRect.height - winRect.height) / 2);
      const maxY = Math.max(0, (overlayRect.height - winRect.height) / 2 + winRect.height - 32);
      nextX = Math.max(-maxX, Math.min(maxX, nextX));
      nextY = Math.max(minY, Math.min(maxY, nextY));
    }

    this.posX.set(nextX);
    this.posY.set(nextY);
  }

  @HostListener('window:pointerup')
  @HostListener('window:pointercancel')
  stopDrag(): void {
    this.dragging = false;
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

  onAuxNombreChange(val: string): void {
    if (val.length > 50) {
      this.editNombre.set('');
      if (this.auxInput?.nativeElement) {
        this.auxInput.nativeElement.value = '';
      }
      return;
    }
    this.editNombre.set(val);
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
    setTimeout(() => this.auxInput?.nativeElement.focus());
  }

  onModificar(): void {
    const aux = this.selectedAuxiliar();
    if (!aux) return;
    this.dropdownOpen.set(false);
    this.loading.set(false);
    this.editCodigo.set(aux.codigo);
    this.editNombre.set(aux.nombre);
    this.mode.set('EDIT');
    setTimeout(() => this.auxInput?.nativeElement.focus());
  }

  onGuardar(): void {
    const grupo = this.selectedCodcont();
    if (!grupo) return;

    const nombreAux = this.editNombre().trim().toUpperCase();
    if (!nombreAux) {
      this.mostrarAlerta('El nombre de auxiliar no debe estar vacio.');
      return;
    }

    const editandoId = this.mode() === 'EDIT' ? this.selectedAuxiliar()?.id : null;
    const duplicado = this.auxiliares().some(
      (a) => a.nombre.trim().toUpperCase() === nombreAux && a.id !== editandoId,
    );
    if (duplicado) {
      this.mostrarAlerta('Ya se encuentra registrado el auxiliar.');
      if (this.mode() === 'NEW') {
        this.editNombre.set('');
      }
      return;
    }

    if (this.mode() === 'NEW') {
      const nuevoAux: Auxiliar = {
        entidad: '143',
        unidad: 'UATF',
        codigo: this.editCodigo().trim(),
        nombre: nombreAux,
        usuar: 'admin',
        codcontId: grupo.id,
      };

      this.loading.set(true);
      this.service.createAuxiliar(nuevoAux).subscribe({
        next: (created) => {
          this.loading.set(false);
          this.mode.set('VIEW');
          this.auxiliares.set(this.service.getLocalAuxiliares(grupo.id));
          this.selectedAuxiliar.set(created);
        },
        error: (err) => {
          this.loading.set(false);
          this.mostrarAlerta('Error al registrar auxiliar: ' + (err?.error?.mensaje || err?.error?.message || err.message));
        },
      });
    } else if (this.mode() === 'EDIT') {
      const aux = this.selectedAuxiliar();
      if (!aux || !aux.id) return;

      const auxModificado: Auxiliar = {
        ...aux,
        nombre: nombreAux,
      };

      this.loading.set(true);
      this.service.updateAuxiliar(aux.id, auxModificado).subscribe({
        next: (updatedAux) => {
          this.loading.set(false);
          this.mode.set('VIEW');
          this.auxiliares.set(this.service.getLocalAuxiliares(grupo.id));
          this.selectedAuxiliar.set(updatedAux);
        },
        error: (err) => {
          this.loading.set(false);
          this.mostrarAlerta('Error al modificar auxiliar: ' + (err?.error?.mensaje || err?.error?.message || err.message));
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
  }

  private mostrarAlerta(mensaje: string, titulo = 'VSIAF', tipo: 'info' | 'plain' = 'info'): void {
    this.alertTitle.set(titulo);
    this.alertType.set(tipo);
    this.alertMessage.set(mensaje);
  }

  onEliminar(): void {
    const aux = this.selectedAuxiliar();
    if (!aux || !aux.id) return;

    this.service.tieneDependencias(aux.id).subscribe((tiene) => {
      if (tiene) {
        this.mostrarAlerta(
          'No se puede Eliminar este Auxiliar por existir Dependencias',
          'Microsoft Visual FoxPro',
          'plain',
        );
      } else {
        this.confirmDeleteAux.set(aux);
      }
    });
  }

  cancelarEliminar(): void {
    this.confirmDeleteAux.set(null);
  }

  confirmarEliminar(): void {
    const aux = this.confirmDeleteAux();
    const grupo = this.selectedCodcont();
    this.confirmDeleteAux.set(null);
    if (!aux || !aux.id || !grupo) return;

    this.loading.set(true);
    this.service.deleteAuxiliar(aux.id).subscribe({
      next: () => {
        this.loading.set(false);
        const restantes = this.service.getLocalAuxiliares(grupo.id);
        this.auxiliares.set(restantes);
        this.selectedAuxiliar.set(restantes.length > 0 ? restantes[0] : null);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err?.error?.mensaje || err?.error?.message || 'No se puede Eliminar este Auxiliar por existir Dependencias';
        this.mostrarAlerta(msg, 'Microsoft Visual FoxPro', 'plain');
      },
    });
  }

  onSalir(): void {
    this.router.navigateByUrl('/home');
  }
}
