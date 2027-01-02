import { z } from "zod";

// Shape accepted when recording a movement. Quantity is always positive;
// the type decides whether stock goes up or down, so clients never send a
// signed number that could be read two ways.
const stockMovementSchema = z.object({
  productId: z.string().trim().min(1, "Choose a product."),
  type: z.enum(["in", "out"], { message: "Choose stock in or stock out." }),
  quantity: z
    .number()
    .int("Enter a whole number of 1 or more.")
    .min(1, "Enter a whole number of 1 or more."),
  note: z
    .string()
    .trim()
    .max(200, "Keep the note to 200 characters or fewer.")
    .default(""),
});

// Returns { data } on success or { errors } keyed by field, matching the
// product validation helper so the frontend handles both the same way.
export function parseStockMovementInput(input) {
  const result = stockMovementSchema.safeParse(input);
  if (result.success) return { data: result.data, errors: null };

  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] ?? "body";
    if (!errors[field]) errors[field] = issue.message;
  }
  return { data: null, errors };
}
