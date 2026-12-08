/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Location } from '@angular/common';
import { of, throwError } from 'rxjs';
import LoginComponent from '../auth/login/login.component';
import { AuthService } from '../auth/services/auth.service';
import { NotificationService } from '@app/shared/services/notification.service';
import { TokenService } from '@app/shared/services/token.service';
import { routes } from '../../app.routes';

// Flujo E2E (integración con Router): login
describe('Flujo login (E2E integración)', () => {
  it('credenciales válidas -> navega a /app/tablero', async () => {
    const auth = jasmine.createSpyObj<AuthService>('AuthService', ['login', 'profile', 'refreshToken']);
    auth.login.and.returnValue(of({ status_code: 200, data: { user: { nombre: 'Fabrizio' }, access_token: 'a', refresh_token: 'r' } } as any));
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: auth },
        { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['showToast']) },
        { provide: TokenService, useValue: jasmine.createSpyObj('TokenService', ['setUserLS','setLocalStorage','setUserSS','setSessionStorage','setCookieRefresh','isAuthenticated','getToken']) },
      ],
    }).compileComponents();
    const router = TestBed.inject(Router);
    const location = TestBed.inject(Location);
    router.initialNavigation();
    await router.navigate(['/iniciarsesion']);
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    fixture.componentInstance.loginForm.patchValue({ email: 'fabri@test.com', password: 'Clave123!' });
    fixture.componentInstance.onLogin();
    await fixture.whenStable();
    expect(location.path()).toContain('/app/tablero');
  });

  it('5 intentos fallidos -> muestra bloqueo y no navega (AC-12.3)', async () => {
    const auth = jasmine.createSpyObj<AuthService>('AuthService', ['login']);
    auth.login.and.returnValue(throwError(() => ({ statusCode: 429, message: 'Cuenta bloqueada temporalmente' })));
    const notif = jasmine.createSpyObj('NotificationService', ['showToast']);
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: auth },
        { provide: NotificationService, useValue: notif },
        { provide: TokenService, useValue: jasmine.createSpyObj('TokenService', ['setUserLS','setLocalStorage','setUserSS','setSessionStorage','setCookieRefresh']) },
      ],
    }).compileComponents();
    const router = TestBed.inject(Router);
    const location = TestBed.inject(Location);
    await router.navigate(['/iniciarsesion']);
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    fixture.componentInstance.loginForm.patchValue({ email: 'a@a.com', password: 'MalaClave1!' });
    fixture.componentInstance.onLogin();
    await fixture.whenStable();
    expect(location.path()).not.toContain('/app/tablero');
    expect(notif.showToast.calls.mostRecent().args.join(' ').toLowerCase()).toContain('bloque');
  });
});
