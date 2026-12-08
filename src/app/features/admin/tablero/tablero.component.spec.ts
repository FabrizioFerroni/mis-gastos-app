import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import TableroComponent from './tablero.component';
import { TableroService } from './service/tablero.service';

// FR-08 Tablero - criterios de aceptación AC-08.1..AC-08.5
describe('TableroComponent (FR-08)', () => {
  let fixture: ComponentFixture<TableroComponent>;
  let component: TableroComponent;
  let tableroService: jasmine.SpyObj<TableroService>;

  const resumenMes = {
    mes: '2026-12',
    ingresosPagados: 2000,
    egresosPagados: 1500,
    neto: 500,
    saldoTotalCuentas: 3200,
    variacionMesAnterior: 12.5,
    presupuestoGlobal: { limite: 2000, usado: 1500, restante: 500, porcentaje: 75, estado: 'normal' },
    topCategoriasEgreso: [
      { categoriaId: 'c1', nombre: 'Alquiler', importe: 800, porcentaje: 53.3 },
    ],
    proximos30Dias: [
      { id: 'r1', concepto: 'Alquiler', fecha: '2026-12-01', importe: 800, tipo: 'recurrente', estado: 'pendiente' },
    ],
    ultimosMovimientos: [
      { id: 'm1', concepto: 'Sueldo', importe: 2000, tipo: 'Ingreso', estado: 'pagado', fecha: '2026-12-01' },
    ],
  };

  beforeEach(async () => {
    tableroService = jasmine.createSpyObj<TableroService>('TableroService', [
      'getResumenMensual',
      'getSaldoTotalCuentas',
      'marcarMovimientoPagado',
    ]);
    tableroService.getResumenMensual.and.returnValue(of(resumenMes));
    tableroService.getSaldoTotalCuentas.and.returnValue(of({ saldoTotal: 3200 }));

    await TestBed.configureTestingModule({
      imports: [TableroComponent],
      providers: [{ provide: TableroService, useValue: tableroService }],
    }).compileComponents();

    fixture = TestBed.createComponent(TableroComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('AC-08.1 muestra neto = ingresos - egresos (2000 - 1500 = 500)', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(component.resumen.neto).toBe(500);
    expect(el.textContent).toContain('500');
    expect(el.querySelector('[data-testid="neto-mes"]')?.textContent).toContain('500');
  });

  it('AC-08.2 muestra saldo total como suma de saldos de cuentas no archivadas', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(component.resumen.saldoTotalCuentas).toBe(3200);
    expect(el.querySelector('[data-testid="saldo-total-cuentas"]')?.textContent).toContain('3.200');
  });

  it('AC-08.3 al cambiar el mes actualiza tarjetas y listas', () => {
    const siguienteMes = { ...resumenMes, mes: '2027-01', ingresosPagados: 100, egresosPagados: 40, neto: 60 };
    tableroService.getResumenMensual.and.returnValue(of(siguienteMes));

    component.cambiarMes('2027-01');
    fixture.detectChanges();

    expect(tableroService.getResumenMensual).toHaveBeenCalledWith('2027-01');
    expect(component.resumen.neto).toBe(60);
    expect(fixture.nativeElement.querySelector('[data-testid="neto-mes"]')?.textContent).toContain('60');
  });

  it('AC-08.4 mes sin datos muestra ceros y estado vacío sin gráficos rotos', () => {
    tableroService.getResumenMensual.and.returnValue(of({
      ...resumenMes,
      ingresosPagados: 0, egresosPagados: 0, neto: 0, saldoTotalCuentas: 0,
      topCategoriasEgreso: [], proximos30Dias: [], ultimosMovimientos: [],
      presupuestoGlobal: { limite: 0, usado: 0, restante: 0, porcentaje: 0, estado: 'sin_presupuesto' },
    }));
    component.cambiarMes('2026-01');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="empty-state-tablero"]')).toBeTruthy();
    expect(el.textContent).toContain('Registrar primer movimiento');
    expect(el.querySelectorAll('canvas').length).toBe(0); // sin gráfico roto
  });

  it('AC-08.5 importes coinciden al centavo con la vista mensual (misma fuente de resumen)', () => {
    // el tablero no calcula por su cuenta: consume el mismo endpoint de resumen mensual
    expect(tableroService.getResumenMensual).toHaveBeenCalledWith(component.mesActual);
    expect(component.resumen.ingresosPagados).toBe(2000);
    expect(component.resumen.egresosPagados).toBe(1500);
    expect(component.resumen.neto).toBe(500);
  });
});
