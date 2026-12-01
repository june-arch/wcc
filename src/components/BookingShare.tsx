"use client";

import { useId, useRef } from "react";
import { ChevronDown, Copy, Share2 } from "lucide-react";
import toast from "react-hot-toast";
import { formatBookingDates, formatDateList } from "@/lib/utils";
import type { BookingWithRelations } from "@/types";

type EventDetails = Pick<
  BookingWithRelations,
  "clientName" | "location" | "bookingEventTypes" | "bookingDates" | "startDate" | "endDate"
>;

export function formatBookingShare(booking: EventDetails, dates?: string[]) {
  const eventTypes = booking.bookingEventTypes?.map(({ eventType }) => eventType.label).join(", ");

  return [
    `Tanggal: ${dates ? formatDateList(dates) : formatBookingDates(booking)}`,
    `Klien: ${booking.clientName}`,
    `Acara: ${eventTypes || "Belum diisi"}`,
    `Lokasi: ${booking.location?.trim() || "Belum diisi"}`,
  ].join("\n");
}

export default function BookingShare({ label, text }: { label: string; text: string }) {
  const messageId = useId();
  const preview = useRef<HTMLTextAreaElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Rekap disalin");
    } catch {
      preview.current?.focus();
      preview.current?.select();
      toast.error("Salin teks yang dipilih secara manual");
    }
  }

  return (
    <details className="group border-t border-stone-100 px-3 sm:px-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-orange-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600 [&::-webkit-details-marker]:hidden">
        <Share2 size={16} aria-hidden="true" />
        {label}
        <ChevronDown size={16} className="ml-auto group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-2 pb-3">
        <label htmlFor={messageId} className="sr-only">Pratinjau rekap acara</label>
        <textarea
          id={messageId}
          ref={preview}
          value={text}
          readOnly
          rows={6}
          className="input-base w-full resize-y whitespace-pre-wrap"
        />
        <button type="button" onClick={copy} className="btn btn-secondary min-h-11 gap-2">
          <Copy size={15} aria-hidden="true" />
          Salin rekap
        </button>
      </div>
    </details>
  );
}
