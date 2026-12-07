import { z } from "zod";

/** Accepts 0712345678, 712345678, +254712345678 or 254712345678 and returns +254712345678. */
export function toE164Kenya(input: string): string | null {
  const d = input.replace(/[\s()-]/g, "").replace(/^\+/, "");
  const m = d.match(/^(?:254|0)?([17]\d{8})$/);
  return m ? `+254${m[1]}` : null;
}

export const phoneSchema = z.string().transform((v, ctx) => {
  const p = toE164Kenya(v);
  if (!p) ctx.addIssue({ code: "custom", message: "Enter a Kenyan number like 0712 345 678" });
  return p ?? "";
});

export const emailSignInSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});
