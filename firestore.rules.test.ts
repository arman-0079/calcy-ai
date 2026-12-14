import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * Static and structural verification of Firestore rules against the Phase 0
 * Dirty Dozen security invariants defined in security_spec.md.
 */
describe('Firestore Security Rules Invariants', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
  const content = fs.existsSync(rulesPath)
    ? fs.readFileSync(rulesPath, 'utf8')
    : fs.readFileSync(draftPath, 'utf8');

  it('uses rules_version 2 and starts with global default-deny', () => {
    expect(content).toContain("rules_version = '2';");
    expect(content).toContain('match /{document=**}');
    expect(content).toContain('allow read, write: if false;');
  });

  it('enforces PII isolation and forbids listing /users', () => {
    expect(content).toMatch(/match \/users\/\{userId\}[\s\S]*?allow list:\s*if false;/);
    expect(content).toMatch(/allow get:\s*if isOwner\(userId\)/);
  });

  it('forbids scraping /sharedSolutions via list queries', () => {
    expect(content).toMatch(/match \/sharedSolutions\/\{shareId\}[\s\S]*?allow list:\s*if false;/);
  });

  it('enforces email verification, path ID validation, and server timestamp integrity', () => {
    expect(content).toContain('request.auth.token.email_verified == true');
    expect(content).toContain("id.matches('^[a-zA-Z0-9_\\\\-]+$')");
    expect(content).toContain('incoming().createdAt == request.time');
    expect(content).toContain('incoming().updatedAt == request.time');
  });

  it('blocks shadow fields, self-plan upgrades, and unbounded arrays', () => {
    expect(content).toContain("incoming().plan == 'free'");
    expect(content).toContain('incoming().plan == existing().plan');
    expect(content).toContain('affectedKeys().hasOnly(');
    expect(content).toContain('data.weakAreas.size() <= 20');
  });
});
