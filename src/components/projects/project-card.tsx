import Link from "next/link";
import { Banknote, CalendarClock, Clock, MapPin, UsersRound } from "lucide-react";
import { formatDate, formatVnd } from "@/lib/format";
import { WORK_FORMAT_LABELS } from "@/lib/constants";
import { Avatar } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ProjectWithBusiness } from "@/types/domain";

/** Marketplace card for a micro-internship project. */
export function ProjectCard({
  project,
  matched = [],
  className,
}: {
  project: ProjectWithBusiness;
  /** Required skills the viewer's profile covers (rule-based match). */
  matched?: string[];
  className?: string;
}) {
  const company = project.business?.company_name ?? "Doanh nghiệp";
  return (
    <Link
      href={`/internships/${project.id}`}
      className={cn("brutal brutal-press flex h-full flex-col overflow-hidden bg-surface", className)}
    >
      <div className="flex items-center justify-between gap-2 border-b-2 border-border bg-blue-soft px-4 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-black tabular-nums">
          <Banknote className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{formatVnd(project.compensation_vnd)}</span>
        </span>
        <Badge>
          <Clock aria-hidden="true" />
          {project.duration_days} ngày
        </Badge>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 text-lg leading-snug">{project.title}</h3>
        <p className="line-clamp-2 text-sm text-balance text-muted-foreground">{project.description}</p>

        <div className="flex flex-wrap gap-1.5">
          {project.required_skills.slice(0, 5).map((skill) => (
            <Badge key={skill} tone={matched.includes(skill) ? "mint" : "neutral"}>
              {skill}
            </Badge>
          ))}
        </div>

        <div className="mt-auto space-y-2 border-t-2 border-dashed border-border/30 pt-3 text-sm">
          <div className="flex items-center gap-2">
            <Avatar name={company} size="sm" />
            <div className="min-w-0">
              <p className="truncate font-bold">{company}</p>
              {project.business?.industry ? (
                <p className="truncate text-xs text-muted-foreground">{project.business.industry}</p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-4" aria-hidden="true" />
              {WORK_FORMAT_LABELS[project.work_format]}
            </span>
            <span className="inline-flex items-center gap-1">
              <UsersRound className="size-4" aria-hidden="true" />
              {project.positions} vị trí
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-4" aria-hidden="true" />
              Hạn {formatDate(project.application_deadline)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
