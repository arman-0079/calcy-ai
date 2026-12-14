# CALCIFY AI Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII Isolation**: `/users/{userId}` contains email and profile data; only the authenticated owner (`request.auth.uid == userId`) can read, create, update, or delete their document. Blanket list queries on `/users` are forbidden.
2. **Subcollection Master Gate**: Every user subcollection (`calculations`, `solutions`, `folders`, `bookmarks`, `progress`, `quizAttempts`) requires `request.auth.uid == userId`, verified email for writes, and parent `/users/{userId}` existence on writes.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never change after creation, and `createdAt` / `updatedAt` must strictly equal `request.time`.
4. **No Shadow Fields**: Every `create` verifies `hasAll` and `hasOnly` matching `firebase-blueprint.json`, and every `update` uses action-based `affectedKeys().hasOnly(...)` preceded by `isValid[Entity](incoming())`.
5. **Shareable Link Scoping**: `/sharedSolutions/{shareId}` allows `get` only if `resource.data.isPublic == true` or `resource.data.ownerId == request.auth.uid`. `allow list` is strictly `false` so unauthenticated or other users cannot scrape shared solutions.
6. **Path ID & Size Bounds**: Every single-document operation validates `isValidId(...)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and all strings and arrays enforce explicit `.size()` limits.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of `/users/alice`** -> Denied (no auth).
2. **Cross-user PII read (`/users/alice` as `bob`)** -> Denied (PII isolation).
3. **Blanket list query on `/users`** -> Denied (no list rule).
4. **Identity spoofing (`create` in `/users/alice/solutions/s1` with `ownerId: "bob"`)** -> Denied (`ownerId == request.auth.uid`).
5. **Shadow field injection (`create` `/users/alice` with extra `isAdmin: true`)** -> Denied (`keys().hasOnly`).
6. **Self-upgrading subscription plan (`update` `/users/alice` changing `plan: "premium"`)** -> Denied (plan is not in user-editable update action allowlist).
7. **Timestamp forgery (`create` `/users/alice/calculations/c1` with client timestamp != `request.time`)** -> Denied (`createdAt == request.time`).
8. **Immutable field tampering (`update` `/users/alice/solutions/s1` modifying `createdAt` or `ownerId`)** -> Denied (`affectedKeys().hasOnly` + immutability check).
9. **Path ID poisoning (`create` `/users/alice/folders/../../evil` or 200-char ID)** -> Denied (`isValidId`).
10. **Denial-of-wallet string bomb (`create` `/users/alice/calculations/c1` with 50KB `expression`)** -> Denied (`expression.size() <= 1000`).
11. **Array overflow (`create` `/users/alice/progress/p1` with >20 `weakAreas` or non-string element)** -> Denied (array size + element type guard).
12. **Scraping `/sharedSolutions` via `list` query** -> Denied (`allow list: if false`).
