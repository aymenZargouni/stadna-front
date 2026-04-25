import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface CartAddFeedbackPayload {
  productName: string;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartAddFeedbackService {
  private readonly openSubject = new Subject<CartAddFeedbackPayload>();

  /** Emits when the user should see the “added to cart” popup */
  readonly open$ = this.openSubject.asObservable();

  show(payload: CartAddFeedbackPayload): void {
    this.openSubject.next(payload);
  }
}
