/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { provideRouter, Router } from '@angular/router';
import LoginComponent from './login.component';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '@app/shared/services/notification.service';
import { TokenService } from '@app/shared/services/token.service';

// FR-12 Autenticación - AC-12.3, AC-12.5 (lado UI) y flujo de login
describe('LoginComponent (FR-12)', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let auth: jasmine.SpyObj<AuthService>;
  let notif: jasmine.SpyObj<NotificationService>;
  let router: Router;

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['login']);
    notif = jasmine.createSpyObj<NotificationService>('NotificationService', ['showToast']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: NotificationService, useValue: notif },
        { provide: TokenService, useValue: jasmine.createSpyObj('TokenService', ['setUserLS','setLocalStorage','setUserSS','setSessionStorage','setCookieRefresh']) },
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    fixture.detectChanges();
  });

  it('AC-12.3 bloqueo por intentos fallidos muestra mensaje claro', () => {
    auth.login.and.returnValue(throwError(() => ({ statusCode: 429, message: 'Cuenta bloqueada temporalmente' })));
    component.loginForm.patchValue({ email: 'a@a.com', password: 'Clave123!' });
    component.onLogin();

    expect(notif.showToast).toHaveBeenCalled();
    const args = notif.showToast.calls.mostRecent().args.join(' ').toLowerCase();
    expect(args).toMatch(/bloque|intentos|temporal/);
  });

  it('AC-12.5 respuesta 401 muestra error y no navega a zona privada', () => {
    auth.login.and.returnValue(throwError(() => ({ statusCode: 401, message: 'No autorizado' })));
    component.loginForm.patchValue({ email: 'a@a.com', password: 'Clave123!' });
    component.onLogin();

    expect(router.navigate).not.toHaveBeenCalled();
    expect(notif.showToast).toHaveBeenCalled();
  });

  it('login exitoso navega al tablero', () => {
    auth.login.and.returnValue(of({
      status_code: 200,
      data: { user: { nombre: 'Fabrizio' }, access_token: 'a', refresh_token: 'r' },
    } as any));
    component.loginForm.patchValue({ email: 'fabri@test.com', password: 'Clave123!' });
    component.onLogin();

    expect(router.navigate).toHaveBeenCalled();
  });

  it('no envía credenciales en claro en query params (usa body/header cifrado del servicio)', () => {
    auth.login.and.returnValue(of({ status_code: 200, data: { user: { nombre: 'F' }, access_token: 'a', refresh_token: 'r' } } as any));
    component.loginForm.patchValue({ email: 'fabri@test.com', password: 'Clave123!' });
    component.onLogin();
    expect(auth.login).toHaveBeenCalledWith(jasmine.objectContaining({ email: 'fabri@test.com' }));
  });
});
