import { useEffect, useState } from "react";
import { db } from "@/integrations/supabase/db";
import { wholesalePolicy, type WholesalePolicy } from "@/config/wholesale";

/**
 * Effective wholesale policy resolution.
 *
 * The database (`public.wholesale_policy`, see PROPOSED_rpc_wholesale_policy_v2.sql)
 * is the authoritative enforcement source; this module lets the frontend read
 * the effective values so display and client-side validation always match what
 * the RPC will enforce.
 *
 * Failure semantics (safe by design):
 * - Table missing / row missing / fetch error (policy NOT YET applied, network
 *   down, RLS change): fall back to `wholesalePolicy` from src/config/wholesale.ts,
 *   which mirrors the seed. The RPC either enforces the same values (patch
 *   applied) or wholesale submission is unavailable anyway — no buyer is told
 *   their request is eligible when the server would reject it for minimums.
 * - Outdated local config (workshop changed the DB row): the fetched database
 *   values WIN for both display and validation, so a stale frontend config can
 *   never loosen the rules the server enforces.
 * - Malformed row (non-positive or non-integer values): ignored, same fallback.
 *
 * The fetch is module-cached: one request per page load, shared by every
 * consumer (catalog cards, product page, request cart).
 */

export type WholesalePolicySource = "database" | "default";

export interface EffectiveWholesalePolicy {
  policy: WholesalePolicy;
  source: WholesalePolicySource;
}

interface PolicyRow {
  min_quantity_per_model: unknown;
  min_total_quantity: unknown;
}

/** Pure coercion of a wholesale_policy row; null when the row is unusable. */
export function coerceWholesalePolicy(row: unknown): WholesalePolicy | null {
  if (typeof row !== "object" || row === null) return null;
  const candidate = row as PolicyRow;
  const perModel = candidate.min_quantity_per_model;
  const total = candidate.min_total_quantity;
  if (
    typeof perModel === "number" && Number.isInteger(perModel) && perModel > 0 &&
    typeof total === "number" && Number.isInteger(total) && total > 0
  ) {
    return { minQuantityPerModel: perModel, minTotalQuantity: total };
  }
  return null;
}

let cached: EffectiveWholesalePolicy | null = null;
let inflight: Promise<EffectiveWholesalePolicy> | null = null;

export function loadWholesalePolicy(): Promise<EffectiveWholesalePolicy> {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = (async (): Promise<EffectiveWholesalePolicy> => {
      try {
        const { data, error } = await db
          .from("wholesale_policy")
          .select("min_quantity_per_model, min_total_quantity")
          .eq("id", 1)
          .maybeSingle();
        if (!error) {
          const policy = coerceWholesalePolicy(data);
          if (policy) return { policy, source: "database" };
        }
      } catch {
        // Unavailable configuration: fall through to the mirrored defaults.
      }
      return { policy: wholesalePolicy, source: "default" };
    })().then((result) => {
      cached = result;
      return result;
    }).finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

/** Test-only: reset the module cache and in-flight fetch. */
export function resetWholesalePolicyCache(): void {
  cached = null;
  inflight = null;
}

export function useWholesalePolicy(): EffectiveWholesalePolicy {
  const [effective, setEffective] = useState<EffectiveWholesalePolicy>(
    cached ?? { policy: wholesalePolicy, source: "default" },
  );
  useEffect(() => {
    let alive = true;
    void loadWholesalePolicy().then((result) => {
      if (alive) setEffective(result);
    });
    return () => {
      alive = false;
    };
  }, []);
  return effective;
}
