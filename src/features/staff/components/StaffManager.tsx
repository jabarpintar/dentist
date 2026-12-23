"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateStaffMemberAction } from "@/features/staff/actions/staff-actions";
import type { StaffMemberItem } from "@/features/staff/queries/staff-queries";
import { CLINIC_ROLES, CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";
import type { ClinicRole } from "@/types/database.types";

interface StaffManagerProps {
  staff: StaffMemberItem[];
  currentUserId: string;
  canManage: boolean;
}

export function StaffManager({ staff, currentUserId, canManage }: StaffManagerProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleUpdate(member: StaffMemberItem, role: ClinicRole, isActive: boolean) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await updateStaffMemberAction({
        id: member.id,
        role,
        is_active: isActive,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage(`Updated ${member.full_name}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {statusMessage ? (
        <Alert>
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Clinic Staff ({staff.length})</CardTitle>
          <CardDescription>
            Roles control access across clinic settings, doctors, schedules, and appointments. At
            least one active Clinic Admin is always required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {staff.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff members found.</p>
          ) : (
            <div className="divide-y divide-border">
              {staff.map((member) => {
                const isSelf = member.user_id === currentUserId;
                return (
                  <div
                    key={member.id}
                    className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{member.full_name}</span>
                        {isSelf ? (
                          <Badge variant="outline" className="text-xs">
                            You
                          </Badge>
                        ) : null}
                        <Badge variant={member.is_active ? "default" : "secondary"}>
                          {member.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Role: {CLINIC_ROLE_LABELS[member.role]}
                      </p>
                    </div>

                    {canManage ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Role for ${member.full_name}`}
                          className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                          value={member.role}
                          disabled={isPending}
                          onChange={(event) =>
                            handleUpdate(
                              member,
                              event.target.value as ClinicRole,
                              member.is_active
                            )
                          }
                        >
                          {CLINIC_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {CLINIC_ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleUpdate(member, member.role, !member.is_active)}
                        >
                          {member.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
