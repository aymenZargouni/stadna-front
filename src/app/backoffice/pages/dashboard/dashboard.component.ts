import { Component, inject } from '@angular/core';
import { AdminInventoryAlertsService } from '../../services/admin-inventory-alerts.service';
import type { InventoryAlertsPayload } from '../../services/admin-inventory-alerts.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  readonly inventoryAlerts = inject(AdminInventoryAlertsService);

  inventoryTotal(inv: InventoryAlertsPayload | null): number {
    if (!inv) return 0;
    return inv.lowStockCount + inv.outOfStockCount;
  }
}
