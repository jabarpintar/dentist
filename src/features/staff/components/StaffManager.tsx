"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  createStaffInvitationAction,
  revokeStaffInvitationAction,
  updateStaffMemberAction,
} from "@/features/staff/actions/staff-actions";
import type {
  PendingStaffInvitation,
  StaffMemberItem,
} from "@/features/staff/queries/staff-queries";
import {
  createStaffInvitationSchema,
  type CreateStaffInvitationInput,
} from "@/features/staff/schemas/staff-schemas";
import { CLINIC_ROLES, CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";
import type { ClinicRole } from "@/types/database.types";

interface StaffManagerProps {
  staff: StaffMemberItem[];
  invitations: PendingStaffInvitation[];
  currentUserId: string;
  canManage: boolean;
}

export function StaffManager({
  staff,
  invitations,
  currentUserId,
  canManage,
}: StaffManagerProps) {
  const router = useRouter();
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const inviteForm = useForm<CreateStaffInvitationInput>({
    resolver: zodResolver(createStaffInvitationSchema),
    defaultValues: {
      email: "",
      role: "receptionist",
    },
  });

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

  function handleCreateInvite(values: CreateStaffInvitationInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await createStaffInvitationAction(values);
      if (!result.ok) {
        if (result.fieldErrors?.email?.[0]) {
          inviteForm.setError("email", { message: result.fieldErrors.email[0] });
        }
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Invitation link created. Copy and share it with your team member.");
      inviteForm.reset({ email: "", role: "receptionist" });
      router.refresh();
    });
  }

  function handleRevokeInvite(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await revokeStaffInvitationAction({ id });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Invitation revoked.");
      router.refresh();
    });
  }

  function handleCopyLink(invite: PendingStaffInvitation) {
    const inviteUrl = `${window.location.origin}/invite/${invite.invite_token}`;
    void navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopiedId(invite.id);
      setTimeout(() => setCopiedId((prev) => (prev === invite.id ? null : prev)), 2000);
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

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>Invite Team Member</CardTitle>
            <CardDescription>
              Generate a 7-day invite link for a new doctor, receptionist, or clinic admin.
            </CardDescription>
          </CardHeader>
          <Form {...inviteForm}>
            <form onSubmit={inviteForm.handleSubmit(handleCreateInvite)} noValidate>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <FormField
                  control={inviteForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Staff email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="staff@clinic.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={inviteForm.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <FormControl>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          {...field}
                        >
                          {CLINIC_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {CLINIC_ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="justify-end">
                <Button type="submit" size="sm" disabled={isPending}>
                  {isPending ? "Creating..." : "Create invite link"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      ) : null}

      {canManage && invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations ({invitations.length})</CardTitle>
            <CardDescription>
              Share the invite link with your staff member so they can join this clinic workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {invitations.map((invite) => (
              <div
                key={invite.id}
                className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{invite.email}</span>
                    <Badge variant="outline">{CLINIC_ROLE_LABELS[invite.role]}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Expires {new Date(invite.expires_at).toLocaleDateString("en-GB")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(invite)}
                  >
                    {copiedId === invite.id ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy link</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRevokeInvite(invite.id)}
                    disabled={isPending}
                    aria-label={`Revoke invitation for ${invite.email}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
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
