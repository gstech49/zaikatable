import { model, Schema } from "mongoose";

const SlotLockSchema = new Schema({
   restaurant: {type: Schema.Types.ObjectId, ref: "Restaurant", required: true},
   date: {type: Date, required: true},
   time: {type: String, required: true},
   version: {type: Number, default: 0}
})

SlotLockSchema.index({restaurant: 1, date: 1, time: 1}, {unique: true})

export const SlotLock = model("SlotLock", SlotLockSchema)