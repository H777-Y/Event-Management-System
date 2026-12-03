import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EventService } from '../core/event.service';
import { UserSummary } from '../core/models';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true, imports: [FormsModule],
  template: `
    <p class="eyebrow">SYSTEM ADMINISTRATION</p><h1>User management</h1>
    <p class="muted">Assign a role to each account. New accounts start as participants.</p>
    @if (notice) { <p class="success">{{ notice }}</p> } @if (error) { <p class="error">{{ error }}</p> }
    <section class="panel"><div class="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Current role</th><th>Change role</th><th>Account</th></tr></thead>
      <tbody>@for (user of users; track user.id) { <tr>
        <td>{{ user.fullName }}</td><td>{{ user.email }}</td><td>{{ user.roles.join(', ') }}</td>
        <td>@if (user.id === currentUserId()) { <span class="muted">{{ selectedRole(user) }} (you)</span> } @else {
          <select [ngModel]="selectedRole(user)" (ngModelChange)="changeRole(user, $event)">
            @for (role of availableRoles; track role) { <option [value]="role">{{ role }}</option> }
          </select>
        }</td>
        <td>@if (user.id !== currentUserId()) { <button class="btn btn-outline btn-small" (click)="deleteUser(user)">Delete</button> }</td>
      </tr> } @empty { <tr><td colspan="5">No user accounts found.</td></tr> }</tbody>
    </table></div></section>
  `
})
export class UsersComponent implements OnInit {
  private api = inject(EventService);
  private auth = inject(AuthService);
  users: UserSummary[] = []; availableRoles: string[] = [];
  error = ''; notice = '';
  ngOnInit() {
    this.api.roles().subscribe({ next: roles => this.availableRoles = roles, error: () => this.error = 'Could not load roles.' });
    this.load();
  }
  selectedRole(user: UserSummary) { return this.availableRoles.find(role => user.roles.includes(role)) ?? ''; }
  currentUserId() { return this.auth.currentUser()?.userId; }
  load() { this.api.users().subscribe({ next: rows => this.users = rows, error: () => this.error = 'Could not load users.' }); }
  changeRole(user: UserSummary, role: string) {
    if (!role || user.roles.includes(role)) return;
    this.error = ''; this.notice = '';
    this.api.setUserRole(user.id, role).subscribe({
      next: () => { this.notice = `Updated ${user.fullName}'s role to ${role}.`; this.load(); },
      error: () => { this.error = 'Role update failed.'; this.load(); }
    });
  }
  deleteUser(user: UserSummary) {
    if (!window.confirm(`Delete ${user.fullName}? Accounts with events or booking history cannot be deleted.`)) return;
    this.error = ''; this.notice = '';
    this.api.deleteUser(user.id).subscribe({
      next: () => { this.notice = `Deleted ${user.fullName}.`; this.load(); },
      error: e => {
        this.error = typeof e.error === 'string' ? e.error : e.error?.title ?? 'User could not be deleted.';
        this.load();
      }
    });
  }
}
