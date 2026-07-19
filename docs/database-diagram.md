# GymERP Pro — Database Diagram

## Schema Overview

38 tables organized into 9 logical domains.

### Legend
- `PK` — Primary Key (UUID / cuid)
- `FK` — Foreign Key
- `UQ` — Unique Constraint
- `IX` — Index
- `⚭` — 1:1 relation
- `⚮` — 1:N relation
- `⚯` — M:N relation (junction)

---

## 1. Auth & Access Control

```
┌─────────────┐       ┌──────────────┐       ┌──────────────────┐
│    User     │⚮──    │    Role      │⚮──    │   Permission     │
├─────────────┤       ├──────────────┤       ├──────────────────┤
│ PK id       │       │ PK id        │       │ PK id            │
│ UQ email    │       │ UQ name      │       │ FK roleId        │
│ password    │       │ description  │       │ resource         │
│ firstName   │       │ isSystem     │       │ action           │
│ lastName    │       │ deletedAt    │       │ UQ(roleId,res,action)
│ phone       │       └──────────────┘       └──────────────────┘
│ avatar      │
│ FK roleId   │
│ role        │
│ isActive    │
│ refreshToken│
│ lastLogin   │
│ FK branchId │
│ FK employeeId (UQ)
│ deletedAt   │
└──────┬──────┘
       │
       │ 1:1 via employeeId
       ▼
┌──────────────┐
│   Employee   │
├──────────────┤
│ PK id        │
│ UQ employeeCode│
│ FK userId(UQ)│
│ FK branchId  │
│ firstName    │
│ lastName     │
│ email        │
│ phone        │
│ position     │
│ department   │
│ salary       │
│ hireDate     │
│ status       │
│ deletedAt    │
└──────────────┘
```

## 2. Branches & Locations

```
┌──────────────┐
│    Branch    │
├──────────────┤
│ PK id        │
│ UQ code      │
│ name         │
│ address      │
│ city/state   │
│ phone/email  │
│ isActive     │
│ deletedAt    │
└──────┬───────┘
       │
       ├──⚮── User[]
       ├──⚮── Employee[]
       ├──⚮── Inventory[]
       ├──⚮── Transfer(fromBranch)
       └──⚮── Transfer(toBranch)
```

## 3. Members & Memberships

```
┌──────────────┐       ┌───────────────────┐       ┌──────────────────┐
│    Member    │⚮──    │   Membership      │⚮──    │ MembershipPlan   │
├──────────────┤       ├───────────────────┤       ├──────────────────┤
│ PK id        │       │ PK id             │       │ PK id            │
│ UQ memberId  │       │ FK memberId       │       │ name             │
│ firstName    │       │ FK planId         │       │ description      │
│ lastName     │       │ startDate         │       │ durationDays     │
│ email        │       │ endDate           │       │ price            │
│ phone        │       │ status            │       │ discountPrice    │
│ dateOfBirth  │       │ paymentStatus     │       │ maxMembers       │
│ gender       │       │ amountPaid        │       │ features         │
│ address      │       │ discount          │       │ isActive         │
│ status       │       │ tax               │       │ deletedAt        │
│ joinDate     │       │ totalAmount       │       └──────────────────┘
│ totalVisits  │       │ notes             │
│ deletedAt    │       │ deletedAt         │
└──────┬───────┘       └────────┬──────────┘
       │                        │
       │   ┌────────────────────┘
       │   ▼
       │  ┌──────────────────────┐
       │  │ MembershipPayment    │
       │  ├──────────────────────┤
       │  │ PK id                │
       │  │ FK membershipId      │
       │  │ FK memberId          │
       │  │ amount               │
       │  │ method               │
       │  │ status               │
       │  │ paidAt               │
       │  │ deletedAt            │
       │  └──────────────────────┘
       │
       ├──⚮── Attendance
       ├──⚮── TrainerSession
       ├──⚮── RewardPoint
       ├──⚮── DietPlan
       └──⚮── WorkoutPlan
```

## 4. Attendance

```
┌──────────────┐       ┌──────────────┐
│   Member     │⚮──    │  Attendance  │
└──────────────┘       ├──────────────┤
                       │ PK id        │
                       │ FK memberId  │
                       │ checkIn      │
                       │ checkOut     │
                       │ type         │
                       │ verifiedBy   │
                       │ deletedAt    │
                       └──────────────┘
```

## 5. Training & Workouts

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│   Trainer    │⚮──    │ TrainerSession   │⚮──    │    Member    │
├──────────────┤       ├──────────────────┤       └──────────────┘
│ PK id        │       │ PK id            │
│ FK userId(UQ)│       │ FK trainerId     │
│ firstName    │       │ FK memberId      │
│ lastName     │       │ scheduledAt      │
│ specialty    │       │ duration         │
│ hourlyRate   │       │ status           │
│ rating       │       │ type             │
│ deletedAt    │       │ rating/feedback  │
└──────────────┘       │ price            │
                       │ deletedAt        │
                       └──────────────────┘

┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│ WorkoutPlan  │⚮──    │ WorkoutExercise  │⚮──    │   Exercise   │
├──────────────┤       ├──────────────────┤       ├──────────────┤
│ PK id        │       │ PK id            │       │ PK id        │
│ FK memberId? │       │ FK planId        │       │ name         │
│ name         │       │ FK exerciseId    │       │ category     │
│ description  │       │ sets             │       │ muscleGroup  │
│ difficulty   │       │ reps             │       │ equipment    │
│ duration     │       │ weight           │       │ difficulty   │
│ isTemplate   │       │ restTime         │       │ deletedAt    │
│ deletedAt    │       │ order            │       └──────────────┘
└──────────────┘       └──────────────────┘
```

## 6. Diet & Nutrition

```
┌──────────────┐       ┌──────────────┐
│    Member    │⚮──    │   DietPlan   │
└──────────────┘       ├──────────────┤
                       │ PK id        │
                       │ FK memberId  │
                       │ name         │
                       │ goal         │
                       │ calories     │
                       │ protein      │
                       │ carbs        │
                       │ fat          │
                       │ deletedAt    │
                       └──────────────┘

┌──────────────┐
│     Food     │
├──────────────┤
│ PK id        │
│ name         │
│ category     │
│ servingSize  │
│ calories     │
│ protein      │
│ carbs        │
│ fat          │
│ deletedAt    │
└──────────────┘
```

## 7. Store — Products & Inventory

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│  ProductCat  │⚮──    │     Product      │⚮──    │      Brand       │
├──────────────┤       ├──────────────────┤       ├──────────────────┤
│ PK id        │       │ PK id            │       │ PK id            │
│ UQ name      │       │ UQ sku           │       │ UQ name          │
│ description  │       │ barcode          │       │ logo             │
│ FK parentId  │       │ name             │       │ website          │
│ sortOrder    │       │ description      │       │ deletedAt        │
│ deletedAt    │       │ FK categoryId    │       └──────────────────┘
└──────────────┘       │ FK brandId       │       ┌──────────────────┐
                       │ FK supplierId    │       │    Supplier      │
                       │ price            │       ├──────────────────┤
                       │ costPrice        │       │ PK id            │
                       │ stock            │       │ UQ code          │
                       │ minStock         │       │ name             │
                       │ isActive         │       │ contactName      │
                       │ deletedAt        │       │ email/phone      │
                       └────────┬─────────┘       │ deletedAt        │
                                │                 └──────────────────┘
               ┌────────────────┼────────────────┐
               ▼                ▼                ▼
       ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
       │  Inventory   │ │ InventoryLog │ │   Transfer   │
       ├──────────────┤ ├──────────────┤ ├──────────────┤
       │ PK id        │ │ PK id        │ │ PK id        │
       │ FK productId │ │ FK productId │ │ UQ transferNo│
       │ FK branchId  │ │ branchId     │ │ FK fromBranch│
       │ UQ(prod,br)  │ │ type         │ │ FK toBranch  │
       │ quantity     │ │ quantity     │ │ FK productId │
       │ reservedQty  │ │ beforeQty    │ │ quantity     │
       │ location     │ │ afterQty     │ │ status       │
       │ deletedAt    │ │ reference    │ │ deletedAt    │
       └──────────────┘ └──────────────┘ └──────────────┘
```

## 8. Sales, Orders & Customers

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│   Customer   │⚮──    │      Sale        │⚮──    │    SaleItem      │
├──────────────┤       ├──────────────────┤       ├──────────────────┤
│ PK id        │       │ PK id            │       │ PK id            │
│ UQ code      │       │ UQ invoiceNo     │       │ FK saleId        │
│ firstName    │       │ FK customerId    │       │ FK productId     │
│ lastName     │       │ subtotal         │       │ quantity         │
│ email        │       │ tax              │       │ price            │
│ phone        │       │ discount         │       │ total            │
│ totalSpent   │       │ grandTotal       │       └──────────────────┘
│ deletedAt    │       │ paymentMethod    │
└──────┬───────┘       │ status           │
       │               │ deletedAt        │
       │               └──────────────────┘
       │
       └──⚮── Order
```

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│   Customer   │⚮──    │      Order       │⚮──    │    OrderItem     │
├──────────────┤       ├──────────────────┤       ├──────────────────┤
│              │       │ PK id            │       │ PK id            │
│              │       │ UQ orderNo       │       │ FK orderId       │
│              │       │ FK customerId    │       │ FK productId     │
│              │       │ status           │       │ quantity         │
│              │       │ subtotal         │       │ price            │
│              │       │ grandTotal       │       │ total            │
│              │       │ FK couponId      │       └──────────────────┘
│              │       │ shippingAddress  │
│              │       │ deletedAt        │
│              │       └────────┬─────────┘
│                             │
│                      ┌──────▼──────┐
│                      │   Coupon    │
│                      ├─────────────┤
│                      │ PK id       │
│                      │ UQ code     │
│                      │ value       │
│                      │ usageLimit  │
│                      │ expiresAt   │
│                      │ deletedAt   │
│                      └─────────────┘
```

## 9. Purchasing & Supplies

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│   Supplier   │⚮──    │  PurchaseOrder   │⚮──    │   PurchaseItem   │
├──────────────┤       ├──────────────────┤       ├──────────────────┤
│ PK id        │       │ PK id            │       │ PK id            │
│ UQ code      │       │ UQ orderNo       │       │ FK orderId       │
│ name         │       │ FK supplierId    │       │ FK productId     │
│ contactName  │       │ status           │       │ quantity         │
│ email/phone  │       │ subtotal         │       │ receivedQty      │
│ paymentTerms │       │ total            │       │ unitCost         │
│ deletedAt    │       │ orderedAt        │       │ total            │
└──────────────┘       │ receivedAt       │       └──────────────────┘
                       │ deletedAt        │
                       └──────────────────┘
```

## 10. Financials

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│   Expense    │       │    Income    │       │   Payroll    │
├──────────────┤       ├──────────────┤       ├──────────────┤
│ PK id        │       │ PK id        │       │ PK id        │
│ category     │       │ category     │       │ FK employeeId│
│ amount       │       │ amount       │       │ periodStart  │
│ description  │       │ description  │       │ periodEnd    │
│ paidTo       │       │ receivedFrom │       │ baseSalary   │
│ method       │       │ method       │       │ overtime     │
│ expenseDate  │       │ incomeDate   │       │ netSalary    │
│ deletedAt    │       │ deletedAt    │       │ status       │
└──────────────┘       └──────────────┘       │ paidAt       │
                                              │ deletedAt    │
                                              └──────────────┘
```

## 11. Loyalty & Promotions

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│    Member    │⚮──    │ RewardPoint  │       │   Coupon     │
└──────────────┘       ├──────────────┤       ├──────────────┤
                       │ PK id        │       │ PK id        │
                       │ FK memberId  │       │ UQ code      │
                       │ points       │       │ type         │
                       │ reason       │       │ value        │
                       │ expiredAt    │       │ minPurchase  │
                       │ usedAt       │       │ usageLimit   │
                       └──────────────┘       │ expiresAt    │
                                              │ deletedAt    │
                                              └──────────────┘
```

## 12. System & Logs

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│     User     │⚮──    │ Notification │       │   Setting    │
├──────────────┤       ├──────────────┤       ├──────────────┤
│              │       │ PK id        │       │ PK id        │
│              │       │ FK userId    │       │ UQ key       │
│              │       │ title        │       │ value        │
│              │       │ message      │       │ group        │
│              │       │ type         │       │ type         │
│              │       │ isRead       │       │ isSystem     │
│              │       │ createdAt    │       └──────────────┘
│              │       └──────────────┘
│              │
│              ├──⚮── AuditLog
│              └──⚮── ActivityLog
│
┌──────────────┐       ┌──────────────┐
│   AuditLog   │       │ ActivityLog  │
├──────────────┤       ├──────────────┤
│ PK id        │       │ PK id        │
│ FK userId?   │       │ FK userId?   │
│ action       │       │ action       │
│ entity       │       │ description  │
│ entityId     │       │ entity       │
│ oldValue     │       │ metadata     │
│ newValue     │       │ createdAt    │
│ createdAt    │       └──────────────┘
└──────────────┘
```

---

## Entity Counts (Seeded)

| Table | Records |
|-------|--------|
| Setting | 20 |
| Role | 7 |
| Permission | 63 |
| Branch | 3 |
| User | 10 |
| Employee | 8 |
| Trainer | 3 |
| Member | 12 |
| MembershipPlan | 8 |
| Membership | 12 |
| MembershipPayment | 5 |
| Attendance | 60 |
| TrainerSession | 20 |
| Exercise | 25 |
| WorkoutPlan | 5 |
| WorkoutExercise | 25 |
| DietPlan | 2 |
| Food | 15 |
| ProductCategory | 8 |
| Brand | 6 |
| Supplier | 3 |
| Product | 26 |
| Inventory | 78 (3 branches × 26 products) |
| InventoryLog | 10 |
| Customer | 5 |
| Sale | 15 |
| PurchaseOrder | 8 |
| Order | 10 |
| Coupon | 5 |
| RewardPoint | 12 |
| Transfer | 3 |
| Expense | 10 |
| Income | 8 |
| Payroll | 8 |
| Notification | 7 |
| AuditLog | 3 |
| ActivityLog | 4 |
