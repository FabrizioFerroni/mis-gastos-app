/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import CategoriasComponent from '../admin/categorias/categorias.component';
import { CategoriasService } from '../admin/categorias/service/categorias.service';
import PresupuestosComponent from '../admin/presupuestos/presupuestos.component';
import { PresupuestosService } from '../admin/presupuestos/service/presupuestos.service';
import ReportesComponent from '../admin/reportes/reportes.component';
import { ReportesService } from '../admin/reportes/service/reportes.service';
import { NotificationService } from '@app/shared/services/notification.service';
import { ConfirmationService } from 'primeng/api';

describe('Flujos E2E: categorías, presupuestos, reportes', () => {
  it('categorías: lista y bloquea cambio de tipo cuando tiene movimientos (AC-02.3)', async () => {
    const service = jasmine.createSpyObj<CategoriasService>('CategoriasService', ['getCategorias', 'getCategories']);
    (service as any).getCategorias = jasmine.createSpy().and.returnValue(of({
      data: { categorias: [{ id: 'c1', nombre: 'Supermercado', tipo: 'Egreso', tieneMovimientos: true, archivada: false }], meta: { totalItems: 1 } }
    }));
    service.getCategories.and.returnValue(of({ data: { categorias: [{ id: 'c1', nombre: 'Supermercado', tipo: 'Egreso' }], meta: { totalItems: 1 } } } as any));

    await TestBed.configureTestingModule({
      imports: [CategoriasComponent],
      providers: [provideRouter([]), { provide: CategoriasService, useValue: service }, { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['showToast']) }, ConfirmationService],
    }).compileComponents();

    const fixture = TestBed.createComponent(CategoriasComponent);
    fixture.detectChanges();
    const comp: any = fixture.componentInstance;
    const cat = { id: 'c1', nombre: 'Supermercado', tipo: 'Egreso', tieneMovimientos: true };
    expect(comp.puedeCambiarTipo(cat)).toBeFalse();
  });

  it('presupuestos: muestra excedido y opción copiar mes anterior (AC-07.2/AC-07.4)', async () => {
    const service = jasmine.createSpyObj<PresupuestosService>('PresupuestosService', ['getPresupuestosMes', 'copiarMesAnterior']);
    service.getPresupuestosMes.and.returnValue(of({
      mes: '2026-12', presupuestoGlobal: { limite: 200, gastado: 250, pendiente: 0, porcentaje: 125, restante: -50, estado: 'excedido' },
      categorias: [{ categoriaId: 'c1', nombre: 'Ocio', limite: 200, gastado: 250, pendiente: 0, porcentaje: 125, restante: -50, estado: 'excedido' }],
    }));
    service.copiarMesAnterior.and.returnValue(of({ status_code: 201, data: 'ok' }));

    await TestBed.configureTestingModule({
      imports: [PresupuestosComponent],
      providers: [provideRouter([]), { provide: PresupuestosService, useValue: service }],
    }).compileComponents();

    const fixture = TestBed.createComponent(PresupuestosComponent);
    fixture.detectChanges();
    const comp: any = fixture.componentInstance;
    expect(comp.categorias[0].estado).toBe('excedido');
    comp.copiarMesAnterior();
    expect(service.copiarMesAnterior).toHaveBeenCalled();
  });

  it('reportes: carga evolución 12 meses y exporta con rango (AC-09.3/AC-09.4)', async () => {
    const service = jasmine.createSpyObj<ReportesService>('ReportesService', ['getReportePorCategoria', 'getReportePorCuenta', 'getEvolucionMensual', 'getResumenAnual', 'exportar']);
    service.getReportePorCategoria.and.returnValue(of({ rango: { desde: '2026-12-01', hasta: '2026-12-31' }, totalEgresos: 0, items: [] }));
    service.getReportePorCuenta.and.returnValue(of({ items: [] }));
    service.getEvolucionMensual.and.returnValue(of({ meses: Array.from({length:12}, (_,i)=>({ mes:`2026-${String(i+1).padStart(2,'0')}`, ingresos:0, egresos:0, neto:0 })) }));
    service.getResumenAnual.and.returnValue(of({ meses: [] }));
    service.exportar.and.returnValue(of(new Blob(['x'])));

    await TestBed.configureTestingModule({
      imports: [ReportesComponent],
      providers: [provideRouter([]), { provide: ReportesService, useValue: service }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ReportesComponent);
    fixture.detectChanges();
    const comp: any = fixture.componentInstance;
    expect(comp.evolucion.meses.length).toBe(12);
    comp.exportar('xlsx');
    expect(service.exportar).toHaveBeenCalled();
  });
});
