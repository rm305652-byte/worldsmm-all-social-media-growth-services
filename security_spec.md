# GrowthHub Firestore Security Specification

## 1. Data Invariants
- Every document in `users`, `socialAccounts`, `smmOrders`, `contentItems`, `viralHooks`, and `walletTransactions` belongs strictly to a single verified workspace owner (`ownerId == request.auth.uid` and `request.auth.token.email_verified == true`).
- `users/{userId}` holds PII (`email`) and must satisfy `userId == request.auth.uid` for both read and write; no cross-user reads or lists are permitted.
- All list queries must enforce `resource.data.ownerId == request.auth.uid`.
- Every `create` and `update` must validate document IDs via `isValidId()`, enforce exact key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), enforce string `.size()` limits, enforce server `request.time` timestamps, and keep `ownerId` and `createdAt` immutable.
- `smmOrders` lock terminal states: once `status` is `'completed'` or `'cancelled'`, no further updates are permitted.
- `walletTransactions` is strictly append-only (`update` and `delete` always denied).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Profile Read**: User B executes `get /users/{userA}` → denied by `userId == request.auth.uid`.
2. **Unverified Email Write**: User with `email_verified: false` attempts `create /socialAccounts/acc1` → denied by `isVerifiedUser()`.
3. **Spoofed Owner ID on Create**: User A creates `/smmOrders/ord1` with `ownerId: "userB"` → denied by `data.ownerId == request.auth.uid`.
4. **Shadow Field Injection**: User A creates `/socialAccounts/acc2` with extra field `isAdmin: true` → denied by `data.keys().hasOnly(...)`.
5. **Poisoned Document ID**: User A creates `/contentItems/${"a".repeat(200)}` → denied by `isValidId(itemId)`.
6. **Client-Forged Timestamp**: User A creates `/viralHooks/hk1` with `createdAt: Timestamp(2020-01-01)` → denied by `incoming().createdAt == request.time`.
7. **Owner Reassignment Update**: User A updates `/socialAccounts/acc1` changing `ownerId` to `"userB"` → denied by `affectedKeys().hasOnly(...)` and `incoming().ownerId == existing().ownerId`.
8. **Terminal Order Mutation**: User A updates `/smmOrders/ordCompleted` where `existing().status == 'completed'` → denied by terminal lock gate.
9. **Negative Wallet Balance**: User A updates `/users/userA` setting `walletBalanceCents: -500` → denied by `data.walletBalanceCents >= 0`.
10. **Ledger Tampering**: User A updates or deletes `/walletTransactions/tx1` → denied (`allow update, delete: if false`).
11. **Oversized String Exhaustion**: User A creates `/viralHooks/hk2` with `hookText` length 5000 → denied by `data.hookText.size() <= 320`.
12. **Unscoped List Query**: User A runs `list /smmOrders` without `where('ownerId', '==', uid)` → denied by `resource.data.ownerId == request.auth.uid`.
