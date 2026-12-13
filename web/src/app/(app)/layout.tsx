import { Suspense } from "react";
import KerangkaAplikasi from "@/components/KerangkaAplikasi";
import { Memuat } from "@/components/ui";

export default function TataLetakAplikasi({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Memuat />}>
      <KerangkaAplikasi>{children}</KerangkaAplikasi>
    </Suspense>
  );
}
