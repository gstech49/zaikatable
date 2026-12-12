// Accepts only "YYYY-MM-DD" and returns midnight UTC
export const parseBookingDate = (value: unknown): Date | null => {
   if(typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
   const date = new Date(`${value}T00:00:00.000Z`)
   // Rejects impossible dates such as 2027-02-30
   if(Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null
   return date
}