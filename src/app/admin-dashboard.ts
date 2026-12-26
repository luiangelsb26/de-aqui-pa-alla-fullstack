import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

type OrderStatus = 'received' | 'quoted' | 'approved' | 'in_transit' | 'delivered' | 'cancelled';
interface OrderRecord {
  id: string;
  name: string;
  phone: string;
  service: string;
  pickup: string;
  destination: string;
  pickup_map: string;
  delivery_map: string;
  requested_when: string;
  size: string;
  weight: string;
  details: string;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {
  private readonly http = inject(HttpClient);
  readonly statuses: Array<{ value: OrderStatus | ''; label: string }> = [
    { value: '', label: 'Todos los pedidos' },
    { value: 'received', label: 'Recibido' },
    { value: 'quoted', label: 'Cotizado' },
    { value: 'approved', label: 'Aprobado' },
    { value: 'in_transit', label: 'En camino' },
    { value: 'delivered', label: 'Entregado' },
    { value: 'cancelled', label: 'Cancelado' },
  ];
  page: 'checking' | 'login' | 'loading' | 'ready' = 'checking';
  password = '';
  error = '';
  orders: OrderRecord[] = [];
  filter: OrderStatus | '' = '';
  savingId = '';

  constructor() {
    this.loadOrders();
  }

  login(): void {
    this.error = '';
    this.http.post('/api/admin/login', { password: this.password }, { withCredentials: true }).subscribe({
      next: () => { this.password = ''; this.loadOrders(); },
      error: (error: HttpErrorResponse) => {
        this.page = error.status === 503 ? 'login' : 'login';
        this.error = error.error?.error ?? 'No se pudo iniciar sesión. Inténtalo de nuevo.';
      },
    });
  }

  loadOrders(): void {
    this.page = 'loading';
    this.error = '';
    const suffix = this.filter ? `?status=${encodeURIComponent(this.filter)}` : '';
    this.http.get<{ orders: OrderRecord[] }>(`/api/admin/orders${suffix}`, { withCredentials: true }).subscribe({
      next: (result) => { this.orders = result.orders; this.page = 'ready'; },
      error: (error: HttpErrorResponse) => {
        this.orders = [];
        this.page = error.status === 401 ? 'login' : 'login';
        if (error.status !== 401) this.error = error.error?.error ?? 'No se pudo conectar con el panel.';
      },
    });
  }

  updateStatus(order: OrderRecord, status: OrderStatus): void {
    const previous = order.status;
    order.status = status;
    this.savingId = order.id;
    this.http.patch(`/api/admin/orders/${encodeURIComponent(order.id)}`, { status }, { withCredentials: true }).subscribe({
      next: () => { this.savingId = ''; },
      error: (error: HttpErrorResponse) => {
        order.status = previous;
        this.savingId = '';
        this.error = error.error?.error ?? 'No se pudo guardar el estado.';
      },
    });
  }

  logout(): void {
    this.http.post('/api/admin/logout', {}, { withCredentials: true }).subscribe({
      next: () => { this.page = 'login'; this.orders = []; },
      error: () => { this.page = 'login'; this.orders = []; },
    });
  }

  statusLabel(status: OrderStatus): string {
    return this.statuses.find((item) => item.value === status)?.label ?? status;
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(`${value.replace(' ', 'T')}Z`));
  }

  mapsUrl(value: string): string {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '#';
    } catch {
      return '#';
    }
  }
}