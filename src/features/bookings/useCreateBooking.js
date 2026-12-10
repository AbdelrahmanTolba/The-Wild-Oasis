import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBooking } from "../../services/apiBookings";
import toast from "react-hot-toast";

export function useCreateBooking() {
  const queryClient = useQueryClient();
  const { mutateAsync: create, isLoading: isCreating } = useMutation({
    mutationFn: createBooking,
    onSuccess: (data) => {
      toast.success(`Booking #${data.id} created`);
      // The new booking shows up in the table, on the dashboard stats and
      // charts, and in today's check-in list, so all of those go stale.
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["stays"] });
      queryClient.invalidateQueries({ queryKey: ["today-activity"] });
      queryClient.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });
  return { isCreating, create };
}
