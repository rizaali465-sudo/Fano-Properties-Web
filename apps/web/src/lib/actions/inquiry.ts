"use server";

import { prisma } from "@fano/db";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { headers } from "next/headers";
import { sendLeadToFanoApp } from "@/lib/fano-app";
import { sendLeadEmail } from "@/lib/email";
import { checkPhone, visitorCountry, PHONE_ERROR } from "@/lib/phone";
import { visitorDevice } from "@/lib/visitor";

const inquirySchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters").max(2000),
  propertyId: z.string().optional(),
  agentId: z.string().optional(),
  type: z.enum(["property", "agent", "general", "callback"]).default("general"),
  /** Page the form was sent from, and the ad or link that brought the visitor */
  page: z.string().max(300).optional(),
  attribution: z.record(z.string().max(300)).optional(),
  /** Spam guards: a field people never see, and how long the form was open (ms) */
  website: z.string().max(200).optional(),
  startedAt: z.number().optional(),
});

// A form sent this soon after it opened was not typed by a person
const MIN_FILL_MS = 2500;

export type InquiryFormData = z.infer<typeof inquirySchema>;

export async function submitInquiry(data: InquiryFormData) {
  const parsed = inquirySchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.errors[0]?.message ?? "Invalid form data",
    };
  }

  const { page, attribution, website, startedAt, ...inquiry } = parsed.data;

  // startedAt is how long the form was open (ms). Comparing the visitor's clock with the server's
  // dropped real enquiries whenever the visitor's clock ran ahead, so a page still open from before
  // this change, which sends a clock time instead, is let through.
  const sentAClockTime = startedAt !== undefined && startedAt > 1e11;
  const tooFast = startedAt !== undefined && !sentAClockTime && startedAt < MIN_FILL_MS;

  // Bots get the same answer as people, and nothing is saved
  if (website || tooFast) {
    return { success: true, message: "Your inquiry has been submitted successfully." };
  }
  // Only a real mobile number for its country is saved, as +<country code><number> (lib/phone.ts)
  if (inquiry.phone) {
    const checked = checkPhone(inquiry.phone, visitorCountry({ headers: await headers() }));
    if (!checked.ok) return { success: false, error: PHONE_ERROR.en };
    inquiry.phone = checked.e164;
  }
  try {
    const savedInquiry = await prisma.inquiry.create({
      data: {
        ...inquiry,
        type: inquiry.type ?? "general",
      },
    });

    revalidatePath("/admin/inquiries");

    // Once the visitor has their answer, email it to the team and copy it to the team app's Lead inbox.
    // The app sees the website server's location, so pass the visitor's country from Cloudflare.
    const country = (await headers()).get("cf-ipcountry")?.toUpperCase();
    const device = visitorDevice(await headers());
    after(async () => {
      const property = inquiry.propertyId
        ? await prisma.property.findUnique({ where: { id: inquiry.propertyId }, select: { title: true } }).catch(() => null)
        : null;
      const name = `${inquiry.firstName} ${inquiry.lastName}`.trim();
      // Every enquiry is emailed to the team, phone or not (lib/email.ts)
      const emailed = sendLeadEmail({
        inquiryId: savedInquiry.id,
        name,
        email: inquiry.email,
        phone: inquiry.phone,
        message: inquiry.message,
        type: inquiry.type,
        property: property?.title,
        page,
        country,
        device: device ?? undefined,
        attribution,
      });
      // The team app's Lead inbox only takes leads with a phone number
      if (inquiry.phone) {
        await sendLeadToFanoApp({
          inquiryId: savedInquiry.id,
          name,
          phone: inquiry.phone!,
          email: inquiry.email,
          message: [inquiry.message, country && country !== "XX" && `Visitor country: ${country}`, device && `Device: ${device}`]
            .filter(Boolean).join("\n"),
          project: property?.title ?? "fanoproperties.com",
          purpose: inquiry.type === "property" ? "Property enquiry" : "General enquiry",
          page,
          attribution,
        });
      }
      await emailed;
    });

    return { success: true, message: "Your inquiry has been submitted successfully." };
  } catch {
    return {
      success: false,
      error: "Failed to submit inquiry. Please try again.",
    };
  }
}
