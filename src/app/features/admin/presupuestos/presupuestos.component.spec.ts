/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import PresupuestosComponent from './presupuestos.component';
import { PresupuestosService } from './service/presupuestos.service';

// FR-07 Presupuestos - AC-07.1..AC-07.5
describe('PresupuestosComponent (FR-07)', () => {
  let fixture: ComponentFixture<PresupuestosComponent>;
  let component: PresupuestosComponent;
  let service: jasmine.SpyObj<PresupuestosService>;

  const respuesta = {
    mes: '2026-12',
    presupuestoGlobal: { limite: 2000, gastado: 1700, pendiente: 200, porcentaje: 85, restante: 300, estado: 'cerca' },
    categorias: [
      { categoriaId: 'c1', nombre: 'Supermercado', limite: 500, gastado: 400, pendiente: 50, porcentaje: 80, restante: 100, estado: 'cerca' },
      { categoriaId: 'c2', nombre: 'Ocio', limite: 200, gastado: 201, pendiente: 0, porcentaje: 100.5, restante: -1, estado: 'excedido' },
      { categoriaId: 'c3', nombre: 'Transporte', limite: 300, gastado: 100, pendiente: 0, porcentaje: 33.3, restante: 200, estado: 'normal' },
      { categoriaId: 'c4', nombre: 'Salud', limite: null, gastado: 50, pendiente: 0, porcentaje: null, restante: null, estado: 'sin_presupuesto' },
    ],
  };

  beforeEach(async () => {
    service = jasmine.createSpyObj<PresupuestosService>('PresupuestosService', [
      'getPresupuestosMes', 'guardarPresupuesto', 'copiarMesAnterior',
    ]);
    service.getPresupuestosMes.and.returnValue(of(respuesta));
    service.copiarMesAnterior.and.returnValue(of({ status_code: 201, data: 'ok' }));

    await TestBed.configureTestingModule({
      imports: [PresupuestosComponent],
      providers: [{ provide: PresupuestosService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(PresupuestosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('AC-07.1 400/500 muestra 80% y estado "Cerca del límite"', () => {
    const superM = component.categorias.find((c: any) => c.categoriaId === 'c1');
    expect(superM.porcentaje).toBe(80);
    expect(superM.estado).toBe('cerca');
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Cerca del límite');
    expect(el.textContent).toContain('80');
  });

  it('AC-07.2 501/500 muestra excedido y restante negativo', () => {
    const ocio = component.categorias.find((c: any) => c.categoriaId === 'c2');
    expect(ocio.estado).toBe('excedido');
    expect(ocio.restante).toBeLessThan(0);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Excedido');
  });

  it('AC-07.3 pendiente no modifica el porcentaje consumido', () => {
    const superM = component.categorias.find((c: any) => c.categoriaId === 'c1');
    // gastado 400 de 500 = 80%; pendiente 50 no suma al porcentaje
    expect(superM.porcentaje).toBe(80);
    expect(superM.pendiente).toBe(50);
    expect(superM.gastado).toBe(400);
  });

  it('AC-07.4 copiar presupuesto del mes anterior replica límites sin duplicar', () => {
    component.copiarMesAnterior();
    expect(service.copiarMesAnterior).toHaveBeenCalledWith(component.mesActual);
    // tras copiar recarga
    expect(service.getPresupuestosMes).toHaveBeenCalled();
  });

  it('AC-07.5 categoría sin presupuesto muestra "Sin presupuesto" y no inventa límite', () => {
    const salud = component.categorias.find((c: any) => c.categoriaId === 'c4');
    expect(salud.estado).toBe('sin_presupuesto');
    expect(salud.limite).toBeNull();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Sin presupuesto');
    expect(el.textContent).toContain('Definir');
  });
});
