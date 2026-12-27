"use client";

import * as React from "react";
import {
  REHANI_SELECT_BOOKING_EVENT,
  type RehaniSelectBookingDetail,
} from "@/features/booking/components/BoutiqueBookingExperience";
import { cn } from "@/lib/utils/cn";

interface BookingTriggerButtonProps extends RehaniSelectBookingDetail {
  children: React.ReactNode;
  className?: string;
}

export function BookingTriggerButton({
  serviceId,
  doctorId,
  date,
  children,
  className,
}: BookingTriggerButtonProps) {
  function handleClick() {
    window.dispatchEvent(
      new CustomEvent<RehaniSelectBookingDetail>(REHANI_SELECT_BOOKING_EVENT, {
        detail: { serviceId, doctorId, date },
      })
    );
    const target = document.getElementById("booking");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2",
        className
      )}
    >
      {children}
    </button>
  );
}
