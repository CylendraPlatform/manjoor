import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (path) => readFileSync(join(root, path), 'utf8');

// A local, gitignored `.env` is harmless developer config and must NOT fail the
// suite. What matters for security is that no environment file is COMMITTED and
// that the example template leaks no real credentials. These checks are
// deterministic and independent of local developer configuration.
test('no environment file is tracked by git', () => {
  let tracked = '';
  try {
    tracked = execSync('git ls-files .env .env.local .env.*.local .env.production', {
      cwd: root,
      encoding: 'utf8',
    });
  } catch {
    // Not a git repo (or git unavailable): fall back to the .gitignore assertion
    // below, which still guarantees these files cannot be committed.
    tracked = '';
  }
  assert.equal(tracked.trim(), '', 'An environment file is committed to git — remove it from version control');
});

test('environment files are gitignored and the example holds no real secrets', () => {
  const gitignore = src('.gitignore');
  assert.match(gitignore, /^\.env$/m, '.env must be gitignored');
  assert.match(gitignore, /^\.env\.\*\.local$/m, '.env.*.local must be gitignored');

  // The committed template must contain placeholders only — no real Supabase
  // project URL, publishable/secret key, or JWT.
  const example = src('.env.example');
  assert.doesNotMatch(example, /[a-z0-9]{20}\.supabase\.co/, 'real Supabase URL in .env.example');
  assert.doesNotMatch(example, /sb_(secret|publishable)_[A-Za-z0-9]{10,}/, 'real Supabase key in .env.example');
  assert.doesNotMatch(example, /eyJ[A-Za-z0-9_-]{20,}/, 'JWT in .env.example');
});
test('public commerce disabled by default', () => {
  assert.match(src('src/config/bounty.ts'), /VITE_ENABLE_PUBLIC_SALES === "true"/);
  // Feature gates are opt-in: every flag resolves true only when the env var is
  // exactly "true", so an unset variable keeps commerce off.
  assert.match(src('src/config/features.ts'), /const flag = \(value: string \| undefined\) => value === "true"/);
  // Route-level gating: checkout routes behind the directCheckout gate and the
  // marketing site behind the publicSite gate (App.tsx wrappers, both render
  // InternalOnly when their flag is off).
  const app = src('src/App.tsx');
  assert.match(app, /checkout\(<Checkout \/>\)/);
  assert.match(app, /checkout\(<AgentOrders \/>\)/);
  assert.match(app, /marketing\(<HomePage \/>\)/);
});
test('inventory uses atomic RPC rather than split update and movement insert', () => {
  const inventory = src('src/pages/admin/Inventory.tsx');
  assert.match(inventory, /rpc\("bounty_adjust_stock"/);
  assert.doesNotMatch(inventory, /from\("stock_movements"\)\.insert/);
});
test('backend migration locks down leads and exposes only the quote RPC', () => {
  // MANJOOR's live project (ovkhxhuucxisevuvmuoz) carries exactly one applied
  // migration; the historical Bounty stock/lockdown migration lives in
  // supabase/migration-history/ and was never applied here, so the lockdown
  // guarantees are asserted against the file that actually runs.
  const migration = src('supabase/migrations/20261119200000_manjoor_public_leads.sql');
  assert.match(migration, /ALTER TABLE public\.leads ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /ALTER TABLE public\.lead_items ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /REVOKE ALL ON TABLE public\.leads FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /REVOKE ALL ON TABLE public\.lead_items FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /CREATE POLICY "admin read leads" ON public\.leads/);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.submit_quote_request\(TEXT, JSONB, JSONB\) FROM PUBLIC/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.submit_quote_request\(TEXT, JSONB, JSONB\) TO anon, authenticated/);
});
test('wholesale policy matches between frontend config and latest DB migration', () => {
  // public.wholesale_policy is set by the latest policy migration; the frontend
  // fallback (src/config/wholesale.ts) must mirror it so display and validation
  // match what submit_quote_request enforces.
  const config = src('src/config/wholesale.ts');
  const perModel = config.match(/minQuantityPerModel:\s*(\d+)/)[1];
  const total = config.match(/minTotalQuantity:\s*(\d+)/)[1];
  const migration = src('supabase/migrations/20261222204420_manjoor_remove_order_minimums.sql');
  assert.match(migration, new RegExp(`min_quantity_per_model = ${perModel},`));
  assert.match(migration, new RegExp(`min_total_quantity = ${total},`));
});

test('wholesale item cap matches between frontend config and RPC proposal', () => {
  // The v2 RPC proposal raises the per-request item cap to
  // wholesaleLimits.maxItemsPerRequest so a quotation can hold every catalog
  // model. Fail if the frontend config and the proposal drift apart.
  const config = src('src/config/wholesale.ts');
  const maxItems = config.match(/maxItemsPerRequest:\s*(\d+)/)[1];
  const proposal = src('docs/phase-04/PROPOSED_rpc_wholesale_policy_v2.sql');
  assert.match(proposal, new RegExp(`jsonb_array_length\\(p_payload->'items'\\) > ${maxItems}`));
  // …and the cap must cover the full 41-model catalog with headroom.
  assert.ok(Number(maxItems) >= 41, `maxItemsPerRequest ${maxItems} cannot cover the 41-model catalog`);
});
