import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-selector-hora',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './selector-hora.component.html',
  styleUrl: './selector-hora.component.css'
})
export class SelectorHoraComponent implements OnChanges {

  @Input() valor = '';                 // 'HH:mm' en 24 h
  @Output() valorChange = new EventEmitter<string>();

  readonly horas: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11','12'];
  readonly minutos: string[] = ['00', '15', '30', '45'];

  hora = '';
  minuto = '00';
  periodo: 'AM' | 'PM' = 'AM';

  ngOnChanges(): void {
    if (!this.valor) {
      this.hora = '';
      this.minuto = '00';
      return;
    }
    const [h24, min] = this.valor.split(':').map(Number);
    this.periodo = h24 >= 12 ? 'PM' : 'AM';
    this.hora = String(h24 % 12 || 12);
    this.minuto = String(min).padStart(2, '0');
  }

  cambiarHora(hora: string): void {
    this.hora = hora;
    this.emitir();
  }

  cambiarMinuto(minuto: string): void {
    this.minuto = minuto;
    this.emitir();
  }

  cambiarPeriodo(periodo: 'AM' | 'PM'): void {
    this.periodo = periodo;
    this.emitir();
  }

  private emitir(): void {
    if (!this.hora) return;
    const h24 = (Number(this.hora) % 12) + (this.periodo === 'PM' ? 12 : 0);
    this.valorChange.emit(`${String(h24).padStart(2, '0')}:${this.minuto}`);
  }
}