import mongoose from "mongoose";

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Group name is required"],
      trim: true,
      maxlength: [40, "Group name must be 40 characters or fewer"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // The people in the group are just names (2 to 6 of them).
    members: {
      type: [String],
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Group", groupSchema);
