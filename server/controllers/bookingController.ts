

import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.js";
import { Restaurant } from "../models/Restaurant.js";
import { Booking } from "../models/Booking.js";
import { parseBookingDate } from "../utils/parseBookingDate.js";
import { reserveSlot } from "../utils/reserveSlot.js";

// Create a new booking
//POST /api/bookings
//@access Private
export const createBooking = async (req: AuthRequest, res: Response): Promise<void> => {
   try{
       const {restaurantId, date, time, guests, occasion, specialRequests} = req.body
       if(!restaurantId || !date || !time || !guests){
        res.status(400).json({message: "Please provide all required reservation details"})
        return
       }
    //Check if restaurant exists
    const restaurant = await Restaurant.findById(restaurantId)
    if(!restaurant){
        res.status(404).json({message: "Restaurant not found"})
        return
    }
    //Verfiy restaurant is approved
    if(restaurant.status !== "approved"){
        res.status(400).json({message: "Reservations are not open for this restaurant yet"})
        return
    }
     if(!restaurant.availableSlots.includes(time)){
        res.status(400).json({message: "Selected time slot is not offered by this restaurant"})
        return
    }
    const bookingDate = parseBookingDate(date)
    if(!bookingDate){
        res.status(400).json({message: "Date must be a valid date in YYYY-MM-DD format"})
        return
    }
    const today = new Date()
    today.setUTCHours(0, 0, 0, 0)
    if(bookingDate < today){
        res.status(400).json({message: "You cannot book a date in the past"})
        return
    }
    //Verfiy seat availability
    const requestedGuests = Number(guests)
        if(!Number.isInteger(requestedGuests) || requestedGuests < 1){
        res.status(400).json({message: "Guests must be a positive whole number"})
        return
    }
    const booking = await reserveSlot(
        {restaurant: restaurant.id, date: bookingDate, time},
        requestedGuests,
        restaurant.totalSeats || 20,
        (session) => new Booking({
            user: req.user?._id,
            restaurant: restaurant.id,
            date: bookingDate,
            time,
            guests: requestedGuests,
            occasion,
            specialRequests,
            status: "confirmed"
        }).save({session})
    )
  

    //Populate restaurant info before returning
    const populatedBooking = await booking.populate("restaurant", "name location image address")
    res.status(201).json(populatedBooking)

   }catch(error: any){
      console.error(error)
      res.status(400).json({message: error.message})
   }
}


//Get logged in user bookings
//GET /api/bookings/my
//@access Private
export const getMyBookings = async (req: AuthRequest, res: Response): Promise<void> => {
   try{
     const bookings = await Booking.find({user: req.user?._id}).populate("restaurant", "name location image address slug").sort({date: -1, time: -1})
     res.json(bookings)
   }catch(error: any){
      console.error(error)
      res.status(400).json({message: error.message})
   }
}


//Cancel a booking
//PUT /api/bookings/:id/cancel
//@access Private
export const cancelBooking = async (req: AuthRequest, res: Response): Promise<void> => {
   try{
     const booking = await Booking.findById(req.params.id)
     if(!booking){
        res.status(404).json({message: "Booking not found"})
        return
     }
     //Verify user owns the booking
     if(booking.user.toString() !== req.user?._id.toString()){
         res.status(401).json({message: "Not authorized to cancel this booking"})
         return
     }
    if(booking.status !== "confirmed"){
         res.status(400).json({message: "Only confirmed bookings can be cancelled"})
         return
     }
     booking.status = "cancelled"
     await booking.save()
     const populatedBooking = await booking.populate("restaurant", "name location image address")
     res.json(populatedBooking)
   }catch(error: any){
      console.error(error)
      res.status(400).json({message: error.message})
   }
}

