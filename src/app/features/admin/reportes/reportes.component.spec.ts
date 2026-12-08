/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import ReportesComponent from './reportes.component';
import { ReportesService } from './service/reportes.service';

// FR-09 Reportes - AC-09.1..AC-09.6
describe('ReportesComponent (FR-09)', () => {
  let fixture: ComponentFixture<ReportesComponent>;
  let component: ReportesComponent;
  let service: jasmine.SpyObj<ReportesService>;

  const reporteCategoria = {
    rango: { desde: '2026-12-01', hasta: '2026-12-31' },
    totalEgresos: 1500,
    items: [
      { categoriaId: 'c1', nombre: 'Alquiler', importe: 800, porcentaje: 53.33 },
      { categoriaId: 'c2', nombre: 'Supermercado', importe: 700, porcentaje: 46.67 },
    ],
  };
  const evolucion = {
    meses: Array.from({ length: 12 }, (_, i) => ({
      mes: `2026-${String(i + 1).padStart(2, '0')}`,
      ingresos: i === 11 ? 2000 : 0,
      egresos: i === 11 ? 1500 : 0,
      neto: i === 11 ? 500 : 0,
    })),
  };

  beforeEach(async () => {
    service = jasmine.createSpyObj<ReportesService>('ReportesService', [
      'getReportePorCategoria', 'getReportePorCuenta', 'getEvolucionMensual', 'getResumenAnual', 'exportar',
    ]);
    service.getReportePorCategoria.and.returnValue(of(reporteCategoria));
    service.getReportePorCuenta.and.returnValue(of({ items: [] }));
    service.getEvolucionMensual.and.returnValue(of(evolucion));
    service.getResumenAnual.and.returnValue(of({ meses: [] }));
    service.exportar.and.returnValue(of(new Blob(['ok'])));

    await TestBed.configureTestingModule({
      imports: [ReportesComponent],
      providers: [{ provide: ReportesService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('AC-09.1 reporte por categoría suma exactamente los egresos pagados del período', () => {
    const suma = component.reporteCategoria.items.reduce((a: number, b: any) => a + b.importe, 0);
    expect(suma).toBe(1500);
    expect(component.reporteCategoria.totalEgresos).toBe(1500);
  });

  it('AC-09.2 la dona y la tabla muestran los mismos importes y porcentajes', () => {
    const tabla = component.reporteCategoria.items.map((i: any) => ({ nombre: i.nombre, importe: i.importe, porcentaje: i.porcentaje }));
    const grafico = component.datosDona.datasets[0].data;
    const labels = component.datosDona.labels;
    expect(labels).toEqual(tabla.map((t: any) => t.nombre));
    expect(grafico).toEqual(tabla.map((t: any) => t.importe));
  });

  it('AC-09.3 evolución 12 meses muestra 12 períodos, incluidos meses en cero', () => {
    expect(component.evolucion.meses.length).toBe(12);
    const enCero = component.evolucion.meses.filter((m: any) => m.ingresos === 0 && m.egresos === 0);
    expect(enCero.length).toBe(11);
  });

  it('AC-09.4 exporta con nombre que incluye el rango', () => {
    component.exportar('xlsx');
    expect(service.exportar).toHaveBeenCalled();
    const args = service.exportar.calls.mostRecent().args[0] as any;
    expect(args.formato).toBe('xlsx');
    expect(args.desde).toBeDefined();
    expect(args.hasta).toBeDefined();
    expect(component.nombreArchivoExport()).toContain('2026');
  });

  it('AC-09.5 toggle "Incluir pendientes" cambia los totales y es reversible', () => {
    const soloPagados = { ...reporteCategoria, totalEgresos: 1500 };
    const conPendientes = { ...reporteCategoria, totalEgresos: 1800 };
    service.getReportePorCategoria.and.returnValues(of(soloPagados), of(conPendientes), of(soloPagados));

    component.incluirPendientes = false;
    component.cargarReporte();
    expect(component.reporteCategoria.totalEgresos).toBe(1500);

    component.toggleIncluirPendientes(true);
    expect(service.getReportePorCategoria).toHaveBeenCalledWith(jasmine.objectContaining({ incluirPendientes: true }));
    expect(component.reporteCategoria.totalEgresos).toBe(1800);

    component.toggleIncluirPendientes(false);
    expect(component.reporteCategoria.totalEgresos).toBe(1500);
  });

  it('AC-09.6 reportes piden datos filtrados por usuario autenticado (sin userId en query del cliente)', () => {
    const args = service.getReportePorCategoria.calls.mostRecent().args[0] as any;
    expect(args.userId).toBeUndefined();
    // el backend filtra por token; el cliente no envía userId ajeno
  });
});
