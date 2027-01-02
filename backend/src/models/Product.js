import mongoose from "mongoose";

// One stocked item. The SKU is the business identifier people type and
// scan, so it is unique and stored uppercase. Quantity changes will go
// through stock movements later, but the current count lives here so the
// dashboard can read it without replaying history.
const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, "Give the product a SKU."],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/, "Use letters, numbers, and hyphens only, like KB-01."],
    },
    name: {
      type: String,
      required: [true, "Give the product a name."],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Give the product a category."],
      trim: true,
      index: true,
    },
    price: {
      type: Number,
      required: [true, "Enter a price of 0 or more."],
      min: [0, "Enter a price of 0 or more."],
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Enter a whole number of 0 or more."],
      validate: {
        validator: Number.isInteger,
        message: "Enter a whole number of 0 or more.",
      },
    },
    reorderLevel: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Enter a whole number of 0 or more."],
      validate: {
        validator: Number.isInteger,
        message: "Enter a whole number of 0 or more.",
      },
    },
  },
  { timestamps: true },
);

// Keep API responses free of Mongoose internals.
productSchema.set("toJSON", {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Product =
  mongoose.models.Product ?? mongoose.model("Product", productSchema);
