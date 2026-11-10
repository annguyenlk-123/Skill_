"use client";

import { Save } from "lucide-react";
import { updateProfileAction } from "@/lib/actions/profile";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { ProfileFields } from "@/components/forms/profile-fields";
import { FormMessage } from "@/components/ui/feedback";
import type { Profile, University } from "@/types/domain";

export function ProfileForm({ profile, universities }: { profile: Profile; universities: University[] }) {
  const { state, pending, formProps } = useActionForm(updateProfileAction);
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <ProfileFields universities={universities} errors={state.fieldErrors ?? {}} profile={profile} withBio />
      <FormMessage state={state} />
      <PendingButton pending={pending} className="self-start" pendingLabel="Đang lưu…">
        <Save aria-hidden="true" />
        Lưu hồ sơ
      </PendingButton>
    </form>
  );
}
