import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReportesService } from './reportes.service';

describe('ReportesService (FR-09)', () => {
  let service: ReportesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ReportesService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ReportesService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('pide reporte por categoría con rango e incluirPendientes', () => {
    service.getReportePorCategoria({ desde: '2026-12-01', hasta: '2026-12-31', incluirPendientes: true }).subscribe();
    const req = http.expectOne(r => r.url.includes('/reportes/categorias'));
    expect(req.request.params.get('desde')).toBe('2026-12-01');
    expect(req.request.params.get('hasta')).toBe('2026-12-31');
    expect(req.request.params.get('incluirPendientes')).toBe('true');
    req.flush({ data: { totalEgresos: 0, items: [] } });
  });

  it('pide evolución 12 meses', () => {
    service.getEvolucionMensual({ hasta: '2026-12' }).subscribe();
    const req = http.expectOne(r => r.url.includes('/reportes/evolucion'));
    expect(req.request.method).toBe('GET');
    req.flush({ data: { meses: [] } });
  });

  it('exporta movimientos filtrados con formato y rango', () => {
    service.exportar({ formato: 'csv', desde: '2026-01-01', hasta: '2026-12-31', incluirPendientes: false }).subscribe();
    const req = http.expectOne(r => r.url.includes('/reportes/exportar'));
    expect(req.request.params.get('formato')).toBe('csv');
    expect(req.request.params.get('desde')).toBe('2026-01-01');
    req.flush(new Blob(['a,b']));
  });
});
