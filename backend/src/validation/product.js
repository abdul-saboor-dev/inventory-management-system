import { z } from "zod";

// Shape accepted from clients when creating or replacing a product. Text is
// trimmed and the SKU is uppercased here so the database only ever stores
// one canonical form, matching what the frontend form already produces.
const productFields = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/, "Use letters, numbers, and hyphens only, like KB-01."),
  name: z.string().trim().min(1, "Give the product a name."),
  category: z.string().trim().min(1, "Give the product a category."),
  price: z.number().finite().min(0, "Enter a price of 0 or more."),
  quantity: z.number().int("Enter a whole number of 0 or more.").min(0, "Enter a whole number of 0 or more."),
  reorderLevel: z
    .number()
    .int("Enter a whole number of 0 or more.")
    .min(0, "Enter a whole number of 0 or more."),
});

export const productInputSchema = productFields.extend({
  reorderLevel: productFields.shape.reorderLevel.default(0),
});

// Partial updates may send any subset, but never an empty body. No defaults
// here, or an update would silently reset fields it never mentioned.
export const productUpdateSchema = productFields
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Send at least one field to update.",
  });

// Returns { data } on success or { errors } keyed by field, so route
// handlers can reply with one clear message per field.
export function parseProductInput(input, { partial = false } = {}) {
  const schema = partial ? productUpdateSchema : productInputSchema;
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data, errors: null };

  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] ?? "body";
    if (!errors[field]) errors[field] = issue.message;
  }
  return { data: null, errors };
}
