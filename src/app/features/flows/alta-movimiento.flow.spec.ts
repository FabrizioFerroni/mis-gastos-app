/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import MovimientosComponent from '../admin/movimientos/movimientos.component';
import { MovimientosService } from '../admin/movimientos/service/movimientos.service';
import { NotificationService } from '@app/shared/services/notification.service';
import { ConfirmationService } from 'primeng/api';

// Flujo E2E: alta de movimiento (CU-01) - registrar gasto en < 2 min
describe('Flujo alta de movimiento (E2E integración)', () => {
  it('registra egreso pagado y refresca resumen/lista (AC-03.1)', async () => {
    const service = jasmine.createSpyObj<MovimientosService>('MovimientosService', [
      'getMovimientosMensuales', 'getResumenMensual', 'crearMovimiento', 'getAllCategories', 'getAllAccounts', 'getMovements', 'getAllAccounts', 'getAllCategories'
    ]);
    (service as any).crearMovimiento = jasmine.createSpy().and.returnValue(of({ status_code: 201, data: 'ok' }));
    service.getMovimientosMensuales.and.returnValue(of({
      movimientos: [],
      meta: { page: 1, limit: 10, totalItems: 0, totalPages: 0 },
      resumen: { ingresosPagados: 0, egresosPagados: 0, neto: 0, pendientesMes: 0 },
    }));
    service.getAllCategories.and.returnValue(of({ data: { categorias: [{ id: 'cat1', nombre: 'Supermercado', tipo: 'Egreso' }] } } as any));
    service.getAllAccounts.and.returnValue(of({ data: { cuentas: [{ id: 'cta1', nombre: 'Banco', saldo: 1000 }] } } as any));
    service.getMovements?.and?.returnValue(of({ movimientos: [], meta: { page: 1, limit: 10, totalItems: 0 } } as any));

    await TestBed.configureTestingModule({
      imports: [MovimientosComponent],
      providers: [
        provideRouter([]),
        { provide: MovimientosService, useValue: service },
        { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['showToast']) },
        ConfirmationService,
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(MovimientosComponent);
    fixture.detectChanges();

    fixture.componentInstance.abrirNuevoMovimiento();
    fixture.componentInstance.guardarMovimiento({
      tipo: 'Egreso', estado: 'pagado', fecha: '2026-12-08', concepto: 'Café',
      movimiento: 3.5, cuenta_id: 'cta1', categoria_id: 'cat1',
    } as any);
    fixture.detectChanges();

    expect((service as any).crearMovimiento).toHaveBeenCalledWith(jasmine.objectContaining({ tipo: 'Egreso', movimiento: 3.5, estado: 'pagado' }));
    expect(service.getMovimientosMensuales).toHaveBeenCalled();
  });
});
