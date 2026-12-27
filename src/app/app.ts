import { Component, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { AdminDashboard } from './admin-dashboard';

type OrderDetails = {
  name: string;
  phone: string;
  service: string;
  pickup: string;
  destination: string;
  pickupMap: string;
  deliveryMap: string;
  when: string;
  requestedDate: string;
  size: string;
  weight: string;
  details: string;
  consent: boolean;
};

@Component({
  selector: 'app-root',
  imports: [FormsModule, AdminDashboard],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly http = inject(HttpClient);
  readonly isAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  readonly whatsappNumber = '51906217754';
  readonly stepNames = ['Tus datos', 'Ruta', 'Pedido'];
  readonly year = new Date().getFullYear();
  readonly minDate = this.todayLocal();
  currentStep = 0;
  status = '';
  statusHref = '';
  saving = false;
  showBackToTop = false;
  order: OrderDetails = this.emptyOrder();

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.showBackToTop = !this.isAdmin && window.scrollY > 520;
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private emptyOrder(): OrderDetails {
    return {
      name: '', phone: '', service: '', pickup: '', destination: '', pickupMap: '', deliveryMap: '',
      when: 'Lo antes posible', requestedDate: '', size: '', weight: 'No estoy seguro', details: '', consent: false,
    };
  }

  private todayLocal(): string {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().slice(0, 10);
  }

  onPhoneInput(value: string): void {
    this.order.phone = value.replace(/\D/g, '').slice(0, 9);
  }

  validMap(value: string): string {
    try {
      const url = new URL(value.trim());
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch {
      return '';
    }
  }

  private validCurrentStep(form: HTMLFormElement): boolean {
    const section = form.querySelector<HTMLElement>(`[data-step="${this.currentStep}"]`);
    if (!section) return false;
    const controls = section.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea');
    for (const control of Array.from(controls)) {
      if (!control.checkValidity()) {
        control.reportValidity();
        return false;
      }
    }
    return true;
  }

  next(form: HTMLFormElement): void {
    this.status = '';
    if (this.validCurrentStep(form)) this.currentStep = Math.min(2, this.currentStep + 1);
  }

  previous(): void {
    this.status = '';
    this.currentStep = Math.max(0, this.currentStep - 1);
  }

  submit(form: HTMLFormElement, event: Event): void {
    event.preventDefault();
    this.status = '';
    this.statusHref = '';
    if (!this.validCurrentStep(form) || !form.reportValidity()) return;
    this.saving = true;
    this.status = 'Guardando tu solicitud…';
    const popup = window.open('about:blank', '_blank');
    if (popup) popup.opener = null;
    const payload = { ...this.order, when: this.order.when === 'Otra fecha' ? this.order.requestedDate : this.order.when };
    this.http.post<{ id: string }>('/api/orders', payload).subscribe({
      next: ({ id }) => {
        const requestedWhen = this.order.when === 'Otra fecha' ? this.order.requestedDate : this.order.when;
        const lines = [
          'Hola, quiero cotizar un reparto en bicicleta.', '',
          `Código del pedido: ${id}`, `Nombre: ${this.order.name}`, `Celular: ${this.order.phone}`,
          `Tipo de encargo: ${this.order.service}`, `Recojo: ${this.order.pickup}`, `Mapa de recojo: ${this.order.pickupMap}`,
          `Entrega: ${this.order.destination}`, `Mapa de entrega: ${this.order.deliveryMap}`,
          `Para cuándo: ${requestedWhen}`, `Tamaño: ${this.order.size}`, `Peso aproximado: ${this.order.weight}`,
          `Pedido e instrucciones: ${this.order.details}`, 'Por favor, confírmame la tarifa disponible.',
        ];
        this.statusHref = `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
        this.status = 'Pedido guardado. Revisa la solicitud en WhatsApp y pulsa “Enviar” para confirmar la cotización.';
        if (popup) popup.location.href = this.statusHref;
        this.saving = false;
      },
      error: (error) => {
        popup?.close();
        this.status = error.error?.error ?? 'No se pudo guardar el pedido. Inténtalo nuevamente.';
        this.saving = false;
      },
    });
  }
}

