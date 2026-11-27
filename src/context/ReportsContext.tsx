
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export type ReportStatus = "LOST" | "FOUND" | "RECOVERED";

export type Report = {
  id: string;
  userId: string;
  name: string;
  category: string;
  location: string;
  description: string;
  status: ReportStatus;
  date: string;
  photo?: string | null;
  latitude?: number;
  longitude?: number;
  createdAt?: number;
};

export type NewReport = Omit<Report, "id">;

type ReportsContextType = {
  reports: Report[];
  loading: boolean;
  addReport: (report: NewReport) => Promise<void>;
  updateReportStatus: (
    id: string,
    status: ReportStatus
  ) => Promise<void>;
};

const ReportsContext = createContext<
  ReportsContextType | undefined
>(undefined);

export function ReportsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const reportsQuery = query(
      collection(db, "reports"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      reportsQuery,
      (snapshot) => {
        const cloudReports: Report[] = snapshot.docs.map(
          (item) => ({
            ...(item.data() as Omit<Report, "id">),
            id: item.id,
          })
        );

        setReports(cloudReports);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore reports error:", error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const addReport = async (report: NewReport) => {
    await addDoc(collection(db, "reports"), {
      ...report,
      createdAt: Date.now(),
    });
  };

  const updateReportStatus = async (
    id: string,
    status: ReportStatus
  ) => {
    await updateDoc(doc(db, "reports", id), {
      status,
    });
  };

  return (
    <ReportsContext.Provider
      value={{
        reports,
        loading,
        addReport,
        updateReportStatus,
      }}
    >
      {children}
    </ReportsContext.Provider>
  );
}

export function useReports() {
  const context = useContext(ReportsContext);

  if (!context) {
    throw new Error(
      "useReports must be used inside ReportsProvider"
    );
  }

  return context;
}
