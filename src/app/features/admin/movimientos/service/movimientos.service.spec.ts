/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MovimientosService } from './movimientos.service';

describe('MovimientosService (contratos API v1)', () => {
  let service: MovimientosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MovimientosService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MovimientosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista movimientos por mes con filtros y paginación en servidor (FR-04)', () => {
    service.getMovimientosMensuales('2026-12', { page: 2, limit: 10 }, { texto: 'alqui', cuentaId: 'c1', categoriaId: 'cat1', tipo: 'Egreso', estado: 'pagado' }).subscribe();
    const req = http.expectOne(r => r.url.includes('/movimientos') && r.params.get('mes') === '2026-12');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('10');
    expect(req.request.params.get('texto')).toBe('alqui');
    expect(req.request.params.get('cuentaId')).toBe('c1');
    expect(req.request.params.get('categoriaId')).toBe('cat1');
    expect(req.request.params.get('tipo')).toBe('Egreso');
    expect(req.request.params.get('estado')).toBe('pagado');
    req.flush({ data: { movimientos: [], meta: { page: 2, limit: 10, totalItems: 0 }, resumen: { ingresosPagados: 0, egresosPagados: 0, neto: 0, pendientesMes: 0 } } });
  });

  it('crea movimiento con importe positivo y estado (FR-03)', () => {
    service.crearMovimiento({ tipo: 'Egreso', estado: 'pagado', fecha: '2026-12-05', concepto: 'Super', movimiento: 100, cuenta_id: 'cta1', categoria_id: 'cat1' } as any).subscribe();
    const req = http.expectOne(r => r.url.includes('/movimientos') && r.method === 'POST');
    expect(req.request.body.movimiento).toBe(100);
    expect(req.request.body.estado).toBe('pagado');
    req.flush({ status_code: 201, data: 'ok' });
  });

  it('marca pendiente como pagado (AC-03.2)', () => {
    service.marcarComoPagado('m2').subscribe();
    const req = http.expectOne(r => r.url.includes('/movimientos/m2') && (r.method === 'PATCH' || r.method === 'PUT'));
    expect(req.request.body).toEqual(jasmine.objectContaining({ estado: 'pagado' }));
    req.flush({ status_code: 200, data: 'ok' });
  });

  it('crea transferencia entre cuentas propias (FR-05)', () => {
    (service as any).crearTransferencia({ cuentaOrigenId: 'a', cuentaDestinoId: 'b', importe: 300, fecha: '2026-12-05', concepto: 'Ahorro' }).subscribe();
    const req = http.expectOne(r => r.url.includes('/transferencias') && r.method === 'POST');
    expect(req.request.body.cuentaOrigenId).toBe('a');
    expect(req.request.body.cuentaDestinoId).toBe('b');
    expect(req.request.body.importe).toBe(300);
    req.flush({ status_code: 201, data: 'ok' });
  });
});
