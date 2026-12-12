import mongoose, { ClientSession } from "mongoose";
import { Booking } from "../models/Booking.js";
import { SlotLock } from "../models/SlotLock.js";

interface Slot {
   restaurant: string
   date: Date
   time: string
}

export const reserveSlot = async <T>(
   slot: Slot,
   guests: number,
   totalSeats: number,
   write: (session: ClientSession) => Promise<T>,
   existingBookingId?: string
): Promise<T> => {
   await SlotLock.updateOne(slot, {$setOnInsert: {version: 0}}, {upsert: true})

   const session = await mongoose.startSession()
   try{
      let result!: T
      await session.withTransaction(async () => {
         // Lock the slot so competing requests run one after another
         await SlotLock.updateOne(slot, {$inc: {version: 1}}, {session})

         // An already confirmed booking must not claim seats again
         const current = existingBookingId
            ? await Booking.findById(existingBookingId).session(session)
            : null

         if(current?.status !== "confirmed"){
            const bookings = await Booking.find({...slot, status: "confirmed"}).session(session)
            const availableSeats = totalSeats - bookings.reduce((sum, b)=> sum + b.guests, 0)
            if(guests > availableSeats){
               throw new Error(`Only ${Math.max(0, availableSeats)} seats are available for this time slot.`)
            }
         }
         result = await write(session)
      })
      return result
   }finally{
      await session.endSession()
   }
}