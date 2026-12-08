import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PresupuestosService } from './presupuestos.service';

describe('PresupuestosService (FR-07)', () => {
  let service: PresupuestosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [PresupuestosService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PresupuestosService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('obtiene presupuestos por mes', () => {
    service.getPresupuestosMes('2026-12').subscribe();
    const req = http.expectOne(r => r.url.includes('/presupuestos') && r.params.get('mes') === '2026-12');
    expect(req.request.method).toBe('GET');
    req.flush({ data: { mes: '2026-12', categorias: [] } });
  });

  it('copia presupuesto del mes anterior', () => {
    service.copiarMesAnterior('2026-12').subscribe();
    const req = http.expectOne(r => r.url.includes('/presupuestos/copiar-mes-anterior'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(jasmine.objectContaining({ mesDestino: '2026-12' }));
    req.flush({ status_code: 201, data: 'ok' });
  });
});
