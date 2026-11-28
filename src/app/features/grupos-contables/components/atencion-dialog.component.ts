import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-atencion-dialog',
  standalone: true,
  template: `
    <div class="win-modal-backdrop" (keydown.escape)="cancel.emit()">
      <div class="win-modal" role="alertdialog" aria-modal="true" aria-labelledby="atencionTitle">
        <div class="win-modal__header">
          <span id="atencionTitle">{{ title }}</span>
          <button type="button" class="win-modal__close" (click)="cancel.emit()" aria-label="Cerrar">×</button>
        </div>
        <div class="win-modal__body">
          @if (type !== 'plain') {
            <span class="win-modal__icon" aria-hidden="true">{{ type === 'info' ? 'i' : '?' }}</span>
          }
          <span class="win-modal__text">{{ message }}</span>
        </div>
        <div class="win-modal__footer">
          @if (type === 'confirm') {
            <button #siBtn type="button" class="win-btn win-btn--primary" (click)="confirm.emit()">Sí</button>
            <button type="button" class="win-btn" (click)="cancel.emit()">No</button>
          } @else {
            <button #siBtn type="button" class="win-btn win-btn--primary" (click)="cancel.emit()">Aceptar</button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .win-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 200;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.08);
    }
    .win-modal {
      min-width: 330px;
      max-width: 450px;
      background: #fff;
      border: 1px solid #b5b5b5;
      border-radius: 6px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      font-family: 'Segoe UI', Arial, sans-serif;
    }
    .win-modal__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px 4px;
      font-size: 12px;
      color: #1f1f1f;
    }
    .win-modal__close {
      border: none;
      background: transparent;
      font-size: 16px;
      line-height: 1;
      color: #888;
      cursor: pointer;
    }
    .win-modal__body {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 20px 18px;
    }
    .win-modal__icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: linear-gradient(180deg, #2791eb 0%, #0d68c4 100%);
      color: #fff;
      font-size: 19px;
      font-weight: bold;
    }
    .win-modal__text {
      font-size: 12px;
      color: #111;
      white-space: pre-wrap;
    }
    .win-modal__footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 0 14px 12px;
      background: #fff;
    }
    .win-btn {
      min-width: 78px;
      height: 24px;
      background: #fff;
      border: 1px solid #cfcfcf;
      border-radius: 3px;
      font-size: 12px;
      color: #111;
      cursor: pointer;
    }
    .win-btn--primary {
      border-color: #0078d7;
    }
    .win-btn:hover {
      background: #eef6fd;
    }
  `],
})
export class AtencionDialogComponent implements OnInit {
  @Input() title = 'ATENCION';
  @Input() message = '';
  @Input() type: 'confirm' | 'info' | 'plain' = 'confirm';
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
  @ViewChild('siBtn') siBtn?: ElementRef<HTMLButtonElement>;

  ngOnInit(): void {
    setTimeout(() => this.siBtn?.nativeElement.focus());
  }
}
