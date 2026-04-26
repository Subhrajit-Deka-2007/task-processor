const mongoose = require("mongoose");

const deadLetterSchema = new mongoose.Schema(
  {
    stage: { type: String, required: true }, // 'db-create' or 'queue-add'
    data: { type: Object, required: true }, // original registration data
    taskIds: { type: Object, default: null }, // if db succeeded but queue failed
    error: { type: String, required: true }, // error message
    retried: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("DeadLetter", deadLetterSchema);
