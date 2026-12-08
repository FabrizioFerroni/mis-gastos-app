/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import MovimientosComponent from './movimientos.component';
import { MovimientosService } from './service/movimientos.service';
import { NotificationService } from '@app/shared/services/notification.service';
import { ConfirmationService } from 'primeng/api';

// FR-03 Movimientos + FR-04 Vista mensual + FR-05 Transferencias
describe('MovimientosComponent (FR-03/FR-04/FR-05)', () => {
  let fixture: ComponentFixture<MovimientosComponent>;
  let component: MovimientosComponent;
  let service: jasmine.SpyObj<MovimientosService>;

  const movimientoPagado = {
    id: 'm1', concepto: 'Supermercado', tipo: 'Egreso', estado: 'pagado', estadoCodigo: 1,
    fecha: new Date('2026-12-05'), movimiento: 100, monto: 100,
    categoria: { id: 'cat1', nombre: 'Supermercado', tipo: 'Egreso' },
    cuenta: { id: 'cta1', nombre: 'Banco', saldo: 400 },
  };
  const movimientoPendiente = {
    ...movimientoPagado, id: 'm2', concepto: 'Alquiler', estado: 'pendiente', estadoCodigo: 0, movimiento: 800, monto: 800,
  };

  beforeEach(async () => {
    service = jasmine.createSpyObj<MovimientosService>('MovimientosService', [
      'getMovimientosMensuales', 'getResumenMensual', 'crearMovimiento', 'editarMovimiento',
      'eliminarMovimiento', 'marcarComoPagado', 'getAllCategories', 'getAllAccounts', 'downloadExcel',
    ]);
    service.getMovimientosMensuales.and.returnValue(of({
      movimientos: [movimientoPagado, movimientoPendiente],
      meta: { page: 1, limit: 10, totalItems: 2, totalPages: 1 },
      resumen: { ingresosPagados: 2000, egresosPagados: 100, neto: 1900, pendientesMes: 800 },
    }));
    service.getResumenMensual.and.returnValue(of({ ingresosPagados: 2000, egresosPagados: 100, neto: 1900, pendientesMes: 800 }));
    service.getAllCategories.and.returnValue(of({ data: { categorias: [] } } as any));
    service.getAllAccounts.and.returnValue(of({ data: { cuentas: [] } } as any));
    service.marcarComoPagado.and.returnValue(of({ status_code: 200, data: 'ok' } as any));

    await TestBed.configureTestingModule({
      imports: [MovimientosComponent],
      providers: [
        { provide: MovimientosService, useValue: service },
        { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['showToast']) },
        ConfirmationService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MovimientosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('AC-03.1 diferencia pagado/pendiente en el resumen (pendiente no impacta neto)', () => {
    expect(component.resumen.ingresosPagados).toBe(2000);
    expect(component.resumen.egresosPagados).toBe(100); // solo pagado
    expect(component.resumen.pendientesMes).toBe(800);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="total-egresos-pagados"]')?.textContent).toContain('100');
    expect(el.querySelector('[data-testid="total-pendientes"]')?.textContent).toContain('800');
  });

  it('AC-03.2 marcar pendiente como pagado actualiza estado y recalcula totales', () => {
    component.marcarPagado('m2');
    fixture.detectChanges();

    expect(service.marcarComoPagado).toHaveBeenCalledWith('m2');
    expect(service.getResumenMensual).toHaveBeenCalled(); // refresca totales
  });

  it('AC-03.5 rechaza categoría de tipo distinto al movimiento (validación de formulario)', () => {
    component.abrirNuevoMovimiento();
    component.movimientoForm.patchValue({ tipo: 'Egreso', categoria_id: 'cat-ingreso' });
    component.categoriasDisponibles = [
      { id: 'cat-ingreso', nombre: 'Sueldo', tipo: 'Ingreso' } as any,
      { id: 'cat-egreso', nombre: 'Supermercado', tipo: 'Egreso' } as any,
    ];
    component.onTipoChange('Egreso');
    fixture.detectChanges();

    const opciones = component.categoriasFiltradas.map((c: any) => c.id);
    expect(opciones).toContain('cat-egreso');
    expect(opciones).not.toContain('cat-ingreso');
    expect(component.movimientoForm.get('categoria_id')?.valid).toBeFalse();
  });

  it('AC-03.6 crear/editar/borrar pendiente no cambia el total del mes', () => {
    const netoAntes = component.resumen.neto;
    service.crearMovimiento.and.returnValue(of({ status_code: 201, data: 'ok' } as any));
    component.guardarMovimiento({ tipo: 'Egreso', estado: 'pendiente', movimiento: 999, concepto: 'Test', cuenta_id: 'cta1', categoria_id: 'cat1', fecha: '2026-12-10' } as any);
    fixture.detectChanges();

    // el servicio de resumen devuelve el mismo neto porque pendiente no impacta
    expect(component.resumen.neto).toBe(netoAntes);
  });

  it('AC-04.1 al abrir muestra el mes actual con totales correctos', () => {
    const mesActual = new Date().toISOString().slice(0, 7);
    expect(service.getMovimientosMensuales).toHaveBeenCalled();
    const args = service.getMovimientosMensuales.calls.mostRecent().args;
    expect(args[0]).toContain(mesActual.slice(0, 4)); // año actual
    expect(component.resumen.neto).toBe(1900);
  });

  it('AC-04.2 mes sin movimientos muestra totales en 0 y estado vacío', () => {
    service.getMovimientosMensuales.and.returnValue(of({
      movimientos: [], meta: { page: 1, limit: 10, totalItems: 0, totalPages: 0 },
      resumen: { ingresosPagados: 0, egresosPagados: 0, neto: 0, pendientesMes: 0 },
    }));
    component.cambiarMes('2020-01');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('0');
    expect(el.querySelector('[data-testid="empty-state-movimientos"]')).toBeTruthy();
    expect(el.textContent).toContain('Registrar primer movimiento');
  });

  it('AC-04.4 totales de vista mensual coinciden con el resumen del servicio (misma fuente que tablero)', () => {
    expect(component.resumen.ingresosPagados).toBe(2000);
    expect(component.resumen.egresosPagados).toBe(100);
    expect(component.resumen.neto).toBe(component.resumen.ingresosPagados - component.resumen.egresosPagados);
  });

  it('AC-04.5 cambiar de mes mantiene filtros y actualiza totales', () => {
    component.filtros = { texto: 'super', cuentaId: 'cta1', categoriaId: 'cat1', tipo: 'Egreso', estado: 'pagado' };
    component.cambiarMes('2026-11');
    fixture.detectChanges();

    const args = service.getMovimientosMensuales.calls.mostRecent().args;
    expect(args[0]).toBe('2026-11');
    expect(args[2]).toEqual(jasmine.objectContaining({ texto: 'super', cuentaId: 'cta1', categoriaId: 'cat1' }));
    expect(component.filtros.texto).toBe('super');
  });

  it('AC-05.1 transferencia actualiza saldos de origen y destino (vía servicio)', () => {
    service.crearTransferencia = jasmine.createSpy().and.returnValue(of({ status_code: 201, data: 'ok' }));
    component.guardarTransferencia({ cuentaOrigenId: 'a', cuentaDestinoId: 'b', importe: 300, fecha: '2026-12-05' } as any);
    expect((service as any).crearTransferencia).toHaveBeenCalledWith(jasmine.objectContaining({ cuentaOrigenId: 'a', cuentaDestinoId: 'b', importe: 300 }));
  });

  it('AC-05.2 transferencia no cambia totales de ingresos/egresos del mes', () => {
    const resumenAntes = { ...component.resumen };
    (service as any).crearTransferencia = jasmine.createSpy().and.returnValue(of({ status_code: 201 }));
    component.guardarTransferencia({ cuentaOrigenId: 'a', cuentaDestinoId: 'b', importe: 300, fecha: '2026-12-05' } as any);
    expect(component.resumen.ingresosPagados).toBe(resumenAntes.ingresosPagados);
    expect(component.resumen.egresosPagados).toBe(resumenAntes.egresosPagados);
  });

  it('AC-05.4 rechaza transferencia a la misma cuenta', () => {
    component.abrirTransferencia();
    component.transferenciaForm.patchValue({ cuentaOrigenId: 'a', cuentaDestinoId: 'a', importe: 50 });
    expect(component.transferenciaForm.valid).toBeFalse();
    expect(component.transferenciaForm.errors?.['mismaCuenta'] || component.transferenciaForm.get('cuentaDestinoId')?.errors?.['mismaCuenta']).toBeTruthy();
  });
});
