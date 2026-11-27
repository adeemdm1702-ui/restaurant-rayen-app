# Security Specification — Restaurant Rayan Firestore Rules

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any collection not explicitly matched is denied for all reads and writes.
2. **PII Isolation (`orders`)**: Customer names, phone numbers, and street addresses live strictly in `/orders/{orderId}`. Guests can only `create` an order (never `get`, `list`, `update`, or `delete`). Only verified Admins can read, list, update, or delete `/orders/{orderId}`.
3. **Anti-Guessing Order Tracking (`order_tracking`)**: Tracking documents are keyed by `SHA-256(orderNumber + "::" + normalizedPhone)` (64-char hex `trackingKey`), contain ZERO PII (no name, phone, or street address), forbid `list` queries by non-admins, and permit single-document `get` only with a valid `trackingKey`.
4. **Delivery Zone Consistency**: An order cannot be created unless `/delivery_zones/{municipalityId}` exists, is active (`isActive == true`), and its `deliveryFee` matches `incoming().deliveryFee` and `incoming().total == incoming().subtotal + incoming().deliveryFee`.
5. **Atomic Order + Tracking Write**: Creating `/orders/{orderId}` requires `existsAfter(/databases/$(database)/documents/order_tracking/$(incoming().trackingKey))` and vice versa so orders and tracking records are always created atomically in a single Firestore batch.
6. **Strict Status Initialization & Temporal Integrity**: Every newly created order and tracking document MUST have `status == 'received'`, `createdAt == request.time`, and `updatedAt == request.time`. `createdAt`, `orderNumber`, and `trackingKey` are immutable on update.
7. **Admin Verification**: Admin access strictly requires `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped verified owner email or an existing document in `/admins/$(request.auth.uid)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: Request with admin email but `email_verified: false` attempting to list `/orders`. -> `PERMISSION_DENIED`.
2. **Guest PII Read**: Unauthenticated user attempting `get` or `list` on `/orders/{orderId}`. -> `PERMISSION_DENIED`.
3. **Tracking List Enumeration**: Guest attempting `list` on `/order_tracking` to scrape order numbers. -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Order**: Guest creating `/orders/{id}` with extra ghost field `isAdminApproved: true`. -> `PERMISSION_DENIED`.
5. **Status Skipping on Create**: Guest creating `/orders/{id}` with `status: "delivered"` instead of `"received"`. -> `PERMISSION_DENIED`.
6. **Inactive Municipality Bypass**: Guest creating an order referencing a disabled or non-existent `municipalityId`. -> `PERMISSION_DENIED`.
7. **Delivery Fee Tampering**: Guest setting `deliveryFee: 0` when the active zone fee is `300`. -> `PERMISSION_DENIED`.
8. **Total Calculation Tampering**: Guest setting `total: 1` when `subtotal + deliveryFee = 1500`. -> `PERMISSION_DENIED`.
9. **Orphaned Order Without Tracking Doc**: Guest creating `/orders/{id}` without atomically creating `/order_tracking/{trackingKey}`. -> `PERMISSION_DENIED`.
10. **PII Injection into Tracking Doc**: Guest adding `customerPhone` or `address` field into `/order_tracking/{trackingKey}`. -> `PERMISSION_DENIED`.
11. **Guest Menu Mutation**: Non-admin attempting to create, update, or delete `/dishes/{dishId}` or `/delivery_zones/{zoneId}`. -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Authenticated non-admin attempting to write `/admins/{ownUid}` with `role: "admin"`. -> `PERMISSION_DENIED`.
