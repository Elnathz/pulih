import { UnavailableState } from "@/components/shared/unavailable-state";

interface ModuleShellPageProps {
  title: string;
  description: string;
  wbsRef: string;
  frRef: string;
  notes?: string;
}

/**
 * Clean, honest placeholder for routes scaffolded in WBS 1.6 whose feature
 * logic belongs to subsequent WBS items.
 */
export function ModuleShellPage({
  title,
  description,
  wbsRef,
  frRef,
  notes,
}: ModuleShellPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <UnavailableState
        title={`Kerangka modul ${title} siap`}
        description={
          notes ??
          `Route dan tata letak sudah disiapkan di WBS 1.6. Implementasi fitur dan integrasi API dikerjakan pada ${wbsRef} (${frRef}).`
        }
        badgeLabel="Kerangka WBS 1.6"
        wbsRef={`${wbsRef} · ${frRef}`}
      />
    </div>
  );
}
