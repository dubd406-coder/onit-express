"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LegStatus } from "@/lib/types";

/**
 * Courier leg actions: claim an available leg, mark picked up,
 * mark delivered. Claiming POSTs to /api/legs/[id]/claim;
 * status changes POST to /api/legs/[id]/status.
 */
export default function CourierLegActions({
  legId,
  status,
}: {
  legId: string;
  status: LegStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(url: string, body: unknown, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't update the delivery.");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't update the delivery. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="row-actions">
        {status === "pending" && (
          <button
            className="btn small"
            type="button"
            disabled={busy !== null}
            onClick={() => call(`/api/legs/${legId}/claim`, {}, "claim")}
          >
            {busy === "claim" ? "…" : "Claim this delivery"}
          </button>
        )}
        {status === "assigned" && (
          <button
            className="btn small"
            type="button"
            disabled={busy !== null}
            onClick={() =>
              call(`/api/legs/${legId}/status`, { status: "picked_up" }, "picked_up")
            }
          >
            {busy === "picked_up" ? "…" : "Mark picked up"}
          </button>
        )}
        {status === "picked_up" && (
          <button
            className="btn small"
            type="button"
            disabled={busy !== null}
            onClick={() =>
              call(`/api/legs/${legId}/status`, { status: "delivered" }, "delivered")
            }
          >
            {busy === "delivered" ? "…" : "Mark delivered"}
          </button>
        )}
      </div>
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
