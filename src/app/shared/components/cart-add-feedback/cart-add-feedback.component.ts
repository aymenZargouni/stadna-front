import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CartAddFeedbackService } from '../../services/cart-add-feedback.service';

@Component({
  selector: 'app-cart-add-feedback',
  templateUrl: './cart-add-feedback.component.html',
  styleUrl: './cart-add-feedback.component.css'
})
export class CartAddFeedbackComponent implements OnInit, OnDestroy {
  private readonly feedback = inject(CartAddFeedbackService);
  private readonly router = inject(Router);
  private sub?: Subscription;

  visible = false;
  productName = '';
  quantity = 1;

  ngOnInit(): void {
    this.sub = this.feedback.open$.subscribe((p) => {
      this.productName = p.productName;
      this.quantity = p.quantity;
      this.visible = true;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  close(): void {
    this.visible = false;
  }

  goToCart(): void {
    this.visible = false;
    void this.router.navigate(['/store/cart']);
  }
}
