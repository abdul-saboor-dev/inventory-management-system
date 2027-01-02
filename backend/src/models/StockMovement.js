import mongoose from "mongoose";

// One stock in or stock out entry. The product keeps the current count, and
// each movement records how it got there, including the balance afterwards
// so history stays readable even after later movements.
const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Choose a product."],
      index: true,
    },
    type: {
      type: String,
      required: [true, "Choose stock in or stock out."],
      enum: {
        values: ["in", "out"],
        message: "Choose stock in or stock out.",
      },
    },
    quantity: {
      type: Number,
      required: [true, "Enter a whole number of 1 or more."],
      min: [1, "Enter a whole number of 1 or more."],
      validate: {
        validator: Number.isInteger,
        message: "Enter a whole number of 1 or more.",
      },
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: [0, "Stock cannot go below zero."],
      validate: {
        validator: Number.isInteger,
        message: "Stock cannot go below zero.",
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, "Keep the note to 200 characters or fewer."],
      default: "",
    },
  },
  { timestamps: true },
);

stockMovementSchema.set("toJSON", {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    ret.product = ret.product.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const StockMovement =
  mongoose.models.StockMovement ??
  mongoose.model("StockMovement", stockMovementSchema);
