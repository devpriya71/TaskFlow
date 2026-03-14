import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { authInterceptor } from './core/guards/guards';
import { authGuard } from './core/guards/guards';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAnimations(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter([
      { path: '', redirectTo: 'lobby', pathMatch: 'full' },
      {
        path: 'auth',
        loadComponent: () => import('./auth/auth.component').then(m => m.AuthComponent),
        children: [
          { path: 'login', loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent) },
          { path: 'register', loadComponent: () => import('./auth/register/register.component').then(m => m.RegisterComponent) },
          { path: '', redirectTo: 'login', pathMatch: 'full' }
        ]
      },
      {
        path: 'lobby',
        loadComponent: () => import('./lobby/lobby.component').then(m => m.LobbyComponent),
        canActivate: [authGuard]
      },
      {
        path: 'session/:id',
        loadComponent: () => import('./negotiation/negotiation-room/negotiation-room.component').then(m => m.NegotiationRoomComponent),
        canActivate: [authGuard]
      },
      {
        path: 'session/:id/results',
        loadComponent: () => import('./debrief/debrief.component').then(m => m.DebriefComponent),
        canActivate: [authGuard]
      },
      { path: '**', redirectTo: 'lobby' }
    ])
  ]
};
