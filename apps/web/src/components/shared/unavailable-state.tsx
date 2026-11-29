import * as React from "react";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface UnavailableStateProps {
  title: string;
  description: string;
  badgeLabel?: string;
  wbsRef?: string;
  children?: React.ReactNode;
}

/**
 * Explicit placeholder for gated or unimplemented modules so unavailable
 * capabilities never appear functional (AGENTS 8.2 and 9).
 */
export function UnavailableState({
  title,
  description,
  badgeLabel = "Belum tersedia",
  wbsRef,
  children,
}: UnavailableStateProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {badgeLabel}
          </Badge>
          {wbsRef ? <Badge variant="secondary">{wbsRef}</Badge> : null}
        </div>
        <CardTitle className="pt-1">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
    </Card>
  );
}
