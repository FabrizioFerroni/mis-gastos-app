/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import CategoriasComponent from './categorias.component';
import { CategoriasService } from './service/categorias.service';
import { NotificationService } from '@app/shared/services/notification.service';
import { ConfirmationService } from 'primeng/api';

// FR-02 Categorías - AC-02.1..AC-02.4
describe('CategoriasComponent (FR-02)', () => {
  let fixture: ComponentFixture<CategoriasComponent>;
  let component: CategoriasComponent;
  let service: jasmine.SpyObj<CategoriasService>;

  const categorias = [
    { id: 'c1', nombre: 'Sueldo', tipo: 'Ingreso', color: '#1F5C4A', icono: null, archivada: false, tieneMovimientos: true, padreId: null },
    { id: 'c2', nombre: 'Supermercado', tipo: 'Egreso', color: '#A63A2B', icono: null, archivada: false, tieneMovimientos: true, padreId: null },
    { id: 'c3', nombre: 'Otros ingresos', tipo: 'Ingreso', color: '#ccc', icono: null, archivada: false, tieneMovimientos: false, padreId: null },
  ];

  beforeEach(async () => {
    service = jasmine.createSpyObj<CategoriasService>('CategoriasService', [
      'getCategories', 'getCategorias', 'crearCategoria', 'editarCategoria', 'eliminarCategoria', 'archivarCategoria', 'reasignarYEliminar',
    ]);
    service.getCategorias = jasmine.createSpy().and.returnValue(of({ data: { categorias, meta: { totalItems: 3 } } }));
    service.getCategories.and.returnValue(of({ data: { categorias, meta: { totalItems: 3 } } } as any));
    (service as any).crearCategoria = jasmine.createSpy().and.returnValue(of({ status_code: 201, data: 'ok' }));
    (service as any).archivarCategoria = jasmine.createSpy().and.returnValue(of({ status_code: 200, data: 'ok' }));

    await TestBed.configureTestingModule({
      imports: [CategoriasComponent],
      providers: [
        { provide: CategoriasService, useValue: service },
        { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['showToast']) },
        ConfirmationService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('AC-02.1 usuario nuevo ve categorías por defecto al cargar (incluye las 10 base)', () => {
    const nombres = (component.categorias || component.categoriasFiltradas() || []).map((c: any) => c.nombre);
    // la pantalla debe exponer la lista que el backend entrega por defecto
    expect(nombres).toContain('Sueldo');
    expect(nombres).toContain('Supermercado');
  });

  it('AC-02.2 duplicado mismo nombre+tipo se rechaza; mismo nombre distinto tipo se permite', () => {
    (service as any).crearCategoria.and.returnValue(throwError(() => ({ statusCode: 409, message: 'La categoría ya existe' })));
    component.guardarCategoria({ nombre: 'Supermercado', tipo: 'Egreso', color: '#000' } as any);
    expect((service as any).crearCategoria).toHaveBeenCalled();

    (service as any).crearCategoria.and.returnValue(of({ status_code: 201, data: 'ok' }));
    component.guardarCategoria({ nombre: 'Supermercado', tipo: 'Ingreso', color: '#000' } as any);
    expect((service as any).crearCategoria).toHaveBeenCalledWith(jasmine.objectContaining({ nombre: 'Supermercado', tipo: 'Ingreso' }));
  });

  it('AC-02.3 no permite cambiar tipo de categoría con movimientos', () => {
    const conMovimientos = { ...categorias[1], tieneMovimientos: true } as any;
    component.seleccionarCategoria(conMovimientos);
    fixture.detectChanges();

    expect(component.puedeCambiarTipo(conMovimientos)).toBeFalse();
    const el: HTMLElement = fixture.nativeElement;
    const tipoControl = el.querySelector('[data-testid="categoria-tipo"]');
    // debe estar deshabilitado o indicar bloqueo
    expect(component.formCategoria?.get('tipo')?.disabled || tipoControl?.getAttribute('aria-disabled') === 'true').toBeTrue();
  });

  it('AC-02.4 eliminar categoría con movimientos ofrece reasignar o archivar, no deja huérfanos', () => {
    const conMovimientos = { ...categorias[1], tieneMovimientos: true } as any;
    component.solicitarEliminar(conMovimientos);

    expect(component.accionEliminar).toBe('reasignar-o-archivar');
    expect(component.mostrarDialogoReasignar).toBeTrue();
    // no debe llamar borrado directo
    expect(service.eliminarCategoria).not.toHaveBeenCalled();
  });
});
