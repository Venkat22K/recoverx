import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "@/lib/firebase";
import type { Report } from "@/context/ReportsContext";

export type ClaimStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DECLINED"
  | "COMPLETED";

export type Claim = {
  id: string;
  reportId: string;
  reportOwnerId: string;
  claimantId: string;
  claimantName: string;
  message: string;
  contact: string;
  status: ClaimStatus;
  response?: string;
  verifyCode?: string;
  createdAt: number;
  respondedAt?: number;
  completedAt?: number;
};

// One claim per person per report: the document id is built from both.
export function claimDocId(reportId: string, claimantId: string) {
  return `${reportId}_${claimantId}`;
}

function generateCode() {
  let code = "";

  for (let i = 0; i < 6; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }

  return code;
}

// Creates the claim and its secret handover code together.
export async function submitClaim({
  report,
  user,
  message,
  contact,
}: {
  report: Report;
  user: User;
  message: string;
  contact: string;
}) {
  const id = claimDocId(report.id, user.uid);
  const batch = writeBatch(db);

  batch.set(doc(db, "claims", id), {
    reportId: report.id,
    reportOwnerId: report.userId,
    claimantId: user.uid,
    claimantName: user.displayName || "RecoverX user",
    message,
    contact,
    status: "PENDING",
    createdAt: Date.now(),
  });

  batch.set(doc(db, "claims", id, "secret", "otp"), {
    code: generateCode(),
  });

  await batch.commit();
}

export async function respondToClaim(
  claim: Claim,
  status: "ACCEPTED" | "DECLINED",
  response: string
) {
  await updateDoc(doc(db, "claims", claim.id), {
    status,
    response,
    respondedAt: Date.now(),
  });
}

// The report's creator types the code the claimant shows them.
// The Firestore rules compare it with the secret code; a wrong code is
// rejected with "permission-denied".
export async function completeHandover(claim: Claim, code: string) {
  await updateDoc(doc(db, "claims", claim.id), {
    status: "COMPLETED",
    verifyCode: code,
    completedAt: Date.now(),
  });
}

export async function withdrawClaim(claim: Claim) {
  const batch = writeBatch(db);

  batch.delete(doc(db, "claims", claim.id, "secret", "otp"));
  batch.delete(doc(db, "claims", claim.id));

  await batch.commit();
}

// The claimant's secret handover code. Only the claimant can read it.
export function useClaimCode(claimId?: string) {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    if (!claimId) {
      setCode(null);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, "claims", claimId, "secret", "otp"),
      (snapshot) => {
        setCode(snapshot.exists() ? String(snapshot.data().code) : null);
      },
      (error) => {
        console.error("Claim code error:", error);
        setCode(null);
      }
    );

    return unsubscribe;
  }, [claimId]);

  return code;
}

// The signed-in user's own claim on one report (or null).
export function useMyClaim(reportId?: string, userId?: string) {
  const [claim, setClaim] = useState<Claim | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!reportId || !userId) {
      setClaim(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = onSnapshot(
      doc(db, "claims", claimDocId(reportId, userId)),
      (snapshot) => {
        setClaim(
          snapshot.exists()
            ? {
                ...(snapshot.data() as Omit<Claim, "id">),
                id: snapshot.id,
              }
            : null
        );
        setLoading(false);
      },
      (error) => {
        console.error("Claim error:", error);
        setClaim(null);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [reportId, userId]);

  return { claim, loading };
}

// Every claim on a report, for the person who created that report.
export function useReportClaims(reportId?: string, ownerId?: string) {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!reportId || !ownerId) {
      setClaims([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const claimsQuery = query(
      collection(db, "claims"),
      where("reportId", "==", reportId),
      where("reportOwnerId", "==", ownerId)
    );

    const unsubscribe = onSnapshot(
      claimsQuery,
      (snapshot) => {
        const list: Claim[] = snapshot.docs.map((item) => ({
          ...(item.data() as Omit<Claim, "id">),
          id: item.id,
        }));

        list.sort((a, b) => b.createdAt - a.createdAt);
        setClaims(list);
        setLoading(false);
      },
      (error) => {
        console.error("Claims error:", error);
        setClaims([]);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [reportId, ownerId]);

  return { claims, loading };
}