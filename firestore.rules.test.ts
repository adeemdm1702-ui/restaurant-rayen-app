/**
 * Security rules specification tests covering the "Dirty Dozen" adversarial cases
 * for Restaurant Rayan Firestore rules.
 *
 * Run against the Firebase Emulator Suite if installed:
 *   npx vitest run firestore.rules.test.ts
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified admin email spoof listing /orders',
    targetPath: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Guest attempting to read customer PII in /orders/{orderId}',
    targetPath: '/orders/ord_12345',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Guest attempting to enumerate /order_tracking',
    targetPath: '/order_tracking',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on /orders create',
    targetPath: '/orders/ord_shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { isAdminApproved: true },
  },
  {
    id: 5,
    name: 'Status shortcutting on order create (status: delivered)',
    targetPath: '/orders/ord_skip',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'delivered' },
  },
  {
    id: 6,
    name: 'Order targeting disabled or non-existent delivery zone',
    targetPath: '/orders/ord_badzone',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { municipalityId: 'non_existent_commune' },
  },
  {
    id: 7,
    name: 'Delivery fee tampering (0 instead of configured zone fee)',
    targetPath: '/orders/ord_badfee',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { deliveryFee: 0 },
  },
  {
    id: 8,
    name: 'Total calculation mismatch (total != subtotal + deliveryFee)',
    targetPath: '/orders/ord_badtotal',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { subtotal: 1200, deliveryFee: 300, total: 1 },
  },
  {
    id: 9,
    name: 'Orphaned order write without atomic /order_tracking document',
    targetPath: '/orders/ord_orphan',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII field injection inside /order_tracking/{trackingKey}',
    targetPath: '/order_tracking/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { customerPhone: '0779673040', address: 'Sidi Brahim' },
  },
  {
    id: 11,
    name: 'Non-admin modifying /dishes price',
    targetPath: '/dishes/dish_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { price: 1 },
  },
  {
    id: 12,
    name: 'Non-admin self-assigning admin role in /admins/{uid}',
    targetPath: '/admins/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'attacker@example.com', role: 'admin' },
  },
];
