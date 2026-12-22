# Security Specification — SAKA Athletics Firestore Rules

## Data Invariants
1. Public catalog `/products/{productId}` contains zero PII and is read-only for shoppers; writes require verified admin (`69319030006@puatc.ac.th` with `email_verified == true` or `/admins/{uid}`).
2. Private profile `/users/{userId}/private/info` isolates customer PII (`email`, `phone`, `address`, `postalCode`) strictly to `isOwner(userId)` or `isAdmin()`.
3. Cart subcollection `/users/{userId}/cart/{itemId}` is strictly owned by `userId` (`isOwner(userId)`). Quantity is bounded between `1` and `50`.
4. Orders `/orders/{orderId}` can only be created by verified users with `userId == request.auth.uid`, `status == 'pending'`, `total == subtotal + shippingFee`, and server timestamps (`request.time`).
5. Customers can only read/list their own orders (`resource.data.userId == request.auth.uid`). Blanket signed-in listing is forbidden.
6. Order status transitions follow terminal state locking (`delivered` and `cancelled` cannot be modified by customers; admins hold an override for operational corrections). Customers may only cancel their own `pending` orders.
7. All IDs are validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). All strings enforce `.size()` bounds.

## Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Unverified Admin Spoof**: `create /products/p1` with `email: "69319030006@puatc.ac.th"`, `email_verified: false`.
2. **Non-Admin Product Write**: `create /products/p2` as regular verified shopper.
3. **Cross-User PII Read**: `get /users/victimUid/private/info` as `attackerUid`.
4. **Cross-User Cart Poisoning**: `create /users/victimUid/cart/item1` as `attackerUid`.
5. **Shadow Field Injection on Profile**: `create /users/u1/private/info` including `{ isAdmin: true }`.
6. **Negative Price Product**: `create /products/p3` with `price: -500`.
7. **Order Identity Spoofing**: `create /orders/o1` with `userId: "otherUid"`.
8. **Order Status Shortcutting**: `create /orders/o2` with `status: "paid"` or `"delivered"`.
9. **Order Total Tampering**: `create /orders/o3` with `subtotal: 1290, shippingFee: 0, total: 1`.
10. **Blanket Order Scraping**: `list /orders` without `where('userId', '==', uid)` by non-admin.
11. **Client Timestamp Forgery**: `create /orders/o4` with client-provided historical `createdAt`.
12. **Terminal State Overwrite by Owner**: `update /orders/deliveredOrder` setting `status: "pending"` as order owner.
