import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login.component';
import { RegisterComponent } from './pages/register.component';
import { DashboardComponent } from './pages/dashboard.component';
import { EventsComponent } from './pages/events.component';
import { BookingsComponent } from './pages/bookings.component';
import { ReportsComponent } from './pages/reports.component';
import { UsersComponent } from './pages/users.component';
import { LandingComponent } from './pages/landing.component';
import { ProfileComponent } from './pages/profile.component';
import { EventEditorComponent } from './pages/event-editor.component';
import { authGuard, roleGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'events', component: EventsComponent },
  { path: 'events/create', component: EventEditorComponent, canActivate: [authGuard, roleGuard], data: { roles: ['SuperAdmin', 'EventOrganiser'] } },
  { path: 'events/:id/edit', component: EventEditorComponent, canActivate: [authGuard, roleGuard], data: { roles: ['SuperAdmin', 'EventOrganiser'] } },
  { path: 'bookings', component: BookingsComponent, canActivate: [authGuard, roleGuard], data: { roles: ['Participant'] } },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'reports', component: ReportsComponent, canActivate: [authGuard, roleGuard], data: { roles: ['SuperAdmin', 'EventOrganiser'] } },
  { path: 'users', component: UsersComponent, canActivate: [authGuard, roleGuard], data: { roles: ['SuperAdmin'] } },
  { path: '**', redirectTo: '' }
];
