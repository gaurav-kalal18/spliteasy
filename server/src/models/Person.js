import mongoose from "mongoose";

const personSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [20, "Name must be 20 characters or fewer"],
    },
  },
  { timestamps: true }
);

// Names are unique ignoring upper/lower case: "aman" and "Aman" are the same person.
personSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

export default mongoose.model("Person", personSchema);
