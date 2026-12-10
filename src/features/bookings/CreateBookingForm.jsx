import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import styled from "styled-components";
import { addDays, differenceInDays, format, parseISO } from "date-fns";

import Form from "../../ui/Form";
import FormRow from "../../ui/FormRow";
import Input from "../../ui/Input";
import Select from "../../ui/Select";
import Textarea from "../../ui/Textarea";
import DatePicker from "../../ui/DatePicker";
import Checkbox from "../../ui/Checkbox";
import Button from "../../ui/Button";

import { useCabins } from "../cabins/useCabins";
import { useGuests } from "../guests/useGuests";
import { useSettings } from "../settings/useSettings";
import { useCreateBooking } from "./useCreateBooking";
import { createGuest } from "../../services/apiGuests";
import { getCabinBookings } from "../../services/apiBookings";
import { countries, countryLabel, flagUrl } from "../../data/countries";
import { formatCurrency } from "../../utils/helpers";

const StyledForm = styled(Form)`
  max-height: calc(100vh - 16rem);
  overflow-y: auto;
`;

const Summary = styled.div`
  display: grid;
  gap: 0.6rem;
  margin: 2.4rem 0;
  padding: 1.6rem 2.4rem;
  font-size: 1.4rem;
  background-color: var(--color-grey-50);
  border: 1px solid var(--color-grey-100);
  border-radius: var(--border-radius-md);
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  color: var(--color-grey-600);

  &:last-child {
    margin-top: 0.6rem;
    padding-top: 0.8rem;
    border-top: 1px solid var(--color-grey-200);
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--color-grey-800);
  }
`;

const ErrorBox = styled.div`
  margin: 0.4rem 2.4rem 2.4rem 0;
  padding: 1.2rem 1.6rem;
  font-size: 1.4rem;
  color: var(--color-red-700);
  background-color: var(--color-red-100);
  border-radius: var(--border-radius-sm);
`;

function CreateBookingForm({ onCloseModal }) {
  const { cabins } = useCabins();
  const { guests } = useGuests();
  const { settings } = useSettings();
  const { isCreating, create } = useCreateBooking();
  const [isChecking, setIsChecking] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    watch,
    setError,
    control,
    formState,
  } = useForm({
    defaultValues: {
      cabinId: "",
      guestId: "",
      startDate: "",
      endDate: "",
      numGuests: 1,
      hasBreakfast: false,
      observations: "",
      isNewGuest: false,
      fullName: "",
      email: "",
      nationalID: "",
      nationality: "PT",
    },
  });
  const { errors } = formState;

  const cabinId = watch("cabinId");
  const startDate = watch("startDate");
  const endDate = watch("endDate");
  const numGuests = Number(watch("numGuests")) || 0;
  const hasBreakfast = watch("hasBreakfast");
  const isNewGuest = watch("isNewGuest");

  const cabin = cabins?.find((item) => String(item.id) === String(cabinId));

  const nights =
    startDate && endDate
      ? differenceInDays(parseISO(endDate), parseISO(startDate))
      : 0;
  const validNights = nights > 0 ? nights : 0;
  const pricePerNight = cabin ? cabin.regularPrice - cabin.discount : 0;
  const cabinPrice = pricePerNight * validNights;
  const breakfastPrice = settings?.breakfastPrice ?? 0;
  const extrasPrice = hasBreakfast
    ? breakfastPrice * numGuests * validNights
    : 0;
  const totalPrice = cabinPrice + extrasPrice;

  const cabinOptions = [
    { value: "", label: "Select a cabin" },
    ...(cabins ?? []).map((item) => ({
      value: String(item.id),
      label: `Cabin ${item.name} · fits ${item.maxCapacity} · ${formatCurrency(
        item.regularPrice - item.discount
      )}/night`,
    })),
  ];

  const guestOptions = [
    { value: "", label: "Select a guest" },
    ...(guests ?? []).map((guest) => ({
      value: String(guest.id),
      label: `${guest.fullName} · ${guest.email}`,
    })),
  ];

  const countryOptions = [
    { value: "", label: "Select a country" },
    ...countries,
  ];

  async function onSubmit(data) {
    const selectedCabin = cabins?.find(
      (item) => String(item.id) === String(data.cabinId)
    );
    if (!selectedCabin) return;

    const numNights = differenceInDays(
      parseISO(data.endDate),
      parseISO(data.startDate)
    );

    if (numNights < 1) {
      setError("endDate", {
        type: "manual",
        message: "Departure has to be at least one night after arrival",
      });
      return;
    }

    if (Number(data.numGuests) > selectedCabin.maxCapacity) {
      setError("numGuests", {
        type: "manual",
        message: `Cabin ${selectedCabin.name} sleeps ${selectedCabin.maxCapacity} guests, so ${data.numGuests} is too many. Pick a bigger cabin or fewer guests.`,
      });
      return;
    }

    setIsChecking(true);
    let cabinBookings;
    try {
      cabinBookings = await getCabinBookings(selectedCabin.id);
    } catch (err) {
      setError("root", { message: err.message });
      return;
    } finally {
      setIsChecking(false);
    }

    const arrival = parseISO(data.startDate);
    const departure = parseISO(data.endDate);
    const clash = cabinBookings.find(
      (booking) =>
        parseISO(booking.startDate) < departure &&
        parseISO(booking.endDate) > arrival
    );

    if (clash) {
      setError("root", {
        message: `Cabin ${selectedCabin.name} is already booked from ${format(
          parseISO(clash.startDate),
          "dd MMM yyyy"
        )} to ${format(
          parseISO(clash.endDate),
          "dd MMM yyyy"
        )}. Choose another cabin, or other dates.`,
      });
      return;
    }

    let guestId = data.guestId;

    if (data.isNewGuest) {
      const email = data.email.trim().toLowerCase();
      const existingGuest = guests?.find(
        (guest) => guest.email?.toLowerCase() === email
      );
      if (existingGuest) {
        setError("email", {
          type: "manual",
          message: `${existingGuest.fullName} already uses this email. Pick them from the guest list instead.`,
        });
        return;
      }

      try {
        const guest = await createGuest({
          fullName: data.fullName,
          email: data.email,
          nationalID: data.nationalID,
          nationality: countryLabel(data.nationality),
          countryFlag: flagUrl(data.nationality),
        });
        guestId = guest.id;
      } catch (err) {
        setError("root", { message: err.message });
        return;
      }
    }

    if (!guestId) {
      setError("guestId", {
        type: "manual",
        message: "Choose a guest, or add a new one",
      });
      return;
    }

    const booking = {
      startDate: data.startDate,
      endDate: data.endDate,
      numNights,
      numGuests: Number(data.numGuests),
      cabinPrice: (selectedCabin.regularPrice - selectedCabin.discount) * numNights,
      extrasPrice: data.hasBreakfast
        ? breakfastPrice * Number(data.numGuests) * numNights
        : 0,
      totalPrice:
        (selectedCabin.regularPrice - selectedCabin.discount) * numNights +
        (data.hasBreakfast
          ? breakfastPrice * Number(data.numGuests) * numNights
          : 0),
      status: "unconfirmed",
      hasBreakfast: Boolean(data.hasBreakfast),
      isPaid: false,
      observations: data.observations,
      cabinId: selectedCabin.id,
      guestId: Number(guestId),
    };

    try {
      await create(booking);
      reset();
      onCloseModal?.();
    } catch (err) {
      setError("root", { message: err.message });
    }
  }

  const isWorking = isCreating || isChecking;

  return (
    <StyledForm
      onSubmit={handleSubmit(onSubmit)}
      type={onCloseModal ? "modal" : "regular"}
    >
      {errors?.root?.message && <ErrorBox>{errors.root.message}</ErrorBox>}

      <FormRow label="Cabin" error={errors?.cabinId?.message}>
        <Controller
          id="cabinId"
          name="cabinId"
          control={control}
          rules={{ required: "Choose a cabin" }}
          render={({ field: { ref, ...field } }) => (
            <Select id="cabinId" options={cabinOptions} {...field} />
          )}
        />
      </FormRow>

      <FormRow label="Guest" error={errors?.guestId?.message}>
        <Controller
          id="guestId"
          name="guestId"
          control={control}
          rules={{
            validate: (value) => (isNewGuest || value ? true : "Choose a guest"),
          }}
          render={({ field: { ref, ...field } }) => (
            <Select
              id="guestId"
              options={guestOptions}
              disabled={isNewGuest}
              {...field}
            />
          )}
        />
      </FormRow>

      <FormRow label="New guest">
        <Controller
          id="isNewGuest"
          name="isNewGuest"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="isNewGuest"
              checked={field.value}
              onChange={(event) => {
                field.onChange(event.target.checked);
                if (event.target.checked) setValue("guestId", "");
              }}
            >
              Not in the list, add a new guest
            </Checkbox>
          )}
        />
      </FormRow>

      {isNewGuest && (
        <>
          <FormRow label="Full name" error={errors?.fullName?.message}>
            <Input
              id="fullName"
              type="text"
              disabled={isWorking}
              {...register("fullName", {
                required: isNewGuest ? "Enter the guest's full name" : false,
              })}
            />
          </FormRow>

          <FormRow label="Email" error={errors?.email?.message}>
            <Input
              id="email"
              type="email"
              disabled={isWorking}
              {...register("email", {
                required: isNewGuest ? "Enter the guest's email" : false,
                pattern: {
                  value: /\S+@\S+\.\S+/,
                  message: "Enter a valid email address",
                },
              })}
            />
          </FormRow>

          <FormRow label="National ID" error={errors?.nationalID?.message}>
            <Input
              id="nationalID"
              type="text"
              disabled={isWorking}
              {...register("nationalID", {
                required: isNewGuest ? "Enter the guest's national ID" : false,
              })}
            />
          </FormRow>

          <FormRow label="Nationality" error={errors?.nationality?.message}>
            <Controller
              id="nationality"
              name="nationality"
              control={control}
              rules={{
                required: isNewGuest ? "Choose the guest's nationality" : false,
              }}
              render={({ field: { ref, ...field } }) => (
                <Select id="nationality" options={countryOptions} {...field} />
              )}
            />
          </FormRow>
        </>
      )}

      <FormRow label="Arrival" error={errors?.startDate?.message}>
        <Controller
          id="startDate"
          name="startDate"
          control={control}
          rules={{ required: "Choose an arrival date" }}
          render={({ field: { ref, ...field } }) => (
            <DatePicker id="startDate" placeholder="Pick arrival" {...field} />
          )}
        />
      </FormRow>

      <FormRow label="Departure" error={errors?.endDate?.message}>
        <Controller
          id="endDate"
          name="endDate"
          control={control}
          rules={{
            required: "Choose a departure date",
            validate: (value) => {
              if (!value) return "Choose a departure date";
              const from = getValues("startDate");
              if (!from) return true;
              return (
                differenceInDays(parseISO(value), parseISO(from)) >= 1 ||
                "Departure has to be at least one night after arrival"
              );
            },
          }}
          render={({ field: { ref, ...field } }) => (
            <DatePicker
              id="endDate"
              placeholder="Pick departure"
              minDate={
                startDate ? addDays(parseISO(startDate), 1) : undefined
              }
              {...field}
            />
          )}
        />
      </FormRow>

      <FormRow label="Number of guests" error={errors?.numGuests?.message}>
        <Input
          id="numGuests"
          type="number"
          min="1"
          disabled={isWorking}
          {...register("numGuests", {
            required: "Enter how many guests are coming",
            min: { value: 1, message: "At least one guest" },
            valueAsNumber: true,
          })}
        />
      </FormRow>

      <FormRow label="Breakfast">
        <Controller
          id="hasBreakfast"
          name="hasBreakfast"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="hasBreakfast"
              checked={field.value}
              onChange={(event) => field.onChange(event.target.checked)}
            >
              Add breakfast
            </Checkbox>
          )}
        />
      </FormRow>

      <FormRow label="Observations" error={errors?.observations?.message}>
        <Textarea
          id="observations"
          disabled={isWorking}
          {...register("observations")}
        />
      </FormRow>

      {cabin && validNights > 0 && (
        <Summary>
          <SummaryRow>
            <span>
              {validNights} {validNights === 1 ? "night" : "nights"} ×{" "}
              {formatCurrency(pricePerNight)}
            </span>
            <span>{formatCurrency(cabinPrice)}</span>
          </SummaryRow>
          <SummaryRow>
            <span>
              Breakfast
              {hasBreakfast && breakfastPrice
                ? ` (${formatCurrency(breakfastPrice)} per guest per night)`
                : ""}
            </span>
            <span>{formatCurrency(extrasPrice)}</span>
          </SummaryRow>
          <SummaryRow>
            <span>Total</span>
            <span>{formatCurrency(totalPrice)}</span>
          </SummaryRow>
        </Summary>
      )}

      <FormRow>
        <Button
          $variation="secondary"
          type="reset"
          disabled={isWorking}
          onClick={() => onCloseModal?.()}
        >
          Cancel
        </Button>
        <Button disabled={isWorking}>
          {isChecking
            ? "Checking dates…"
            : isCreating
            ? "Creating booking…"
            : "Create booking"}
        </Button>
      </FormRow>
    </StyledForm>
  );
}

export default CreateBookingForm;
