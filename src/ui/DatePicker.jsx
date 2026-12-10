import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  HiChevronLeft,
  HiChevronRight,
  HiOutlineCalendarDays,
} from "react-icons/hi2";

const WEEK_START = 1;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const POPOVER_WIDTH = 300;
const POPOVER_HEIGHT = 320;

const Field = styled.div`
  position: relative;
`;

const FieldInput = styled.input`
  width: 100%;
  padding: 0.8rem 3.6rem 0.8rem 1.2rem;
  font-size: 1.4rem;
  color: var(--color-grey-800);
  background-color: var(--color-grey-0);
  border: 1px solid var(--color-grey-300);
  border-radius: var(--border-radius-sm);
  box-shadow: var(--shadow-sm);
  cursor: pointer;

  &::placeholder {
    color: var(--color-grey-400);
  }

  &:focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 1px;
  }
`;

const FieldIcon = styled.span`
  position: absolute;
  top: 50%;
  right: 1rem;
  display: flex;
  color: var(--color-grey-500);
  transform: translateY(-50%);
  pointer-events: none;

  & svg {
    width: 1.8rem;
    height: 1.8rem;
  }
`;

const Popover = styled.div`
  position: fixed;
  z-index: 1100;
  width: ${POPOVER_WIDTH / 10}rem;
  padding: 1.2rem;
  background-color: var(--color-grey-0);
  border: 1px solid var(--color-grey-100);
  border-radius: var(--border-radius-md);
  box-shadow: var(--shadow-lg);
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.8rem;
`;

const MonthLabel = styled.span`
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--color-grey-700);
`;

const NavButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.8rem;
  height: 2.8rem;
  color: var(--color-grey-600);
  background: none;
  border: none;
  border-radius: var(--border-radius-sm);
  cursor: pointer;

  &:hover {
    background-color: var(--color-grey-100);
  }

  &:focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: -2px;
  }

  & svg {
    width: 1.6rem;
    height: 1.6rem;
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.2rem;
`;

const Row = styled.div`
  display: contents;
`;

const Weekday = styled.div`
  padding: 0.4rem 0;
  font-size: 1.1rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-align: center;
  text-transform: uppercase;
  color: var(--color-grey-500);
`;

const Day = styled.button`
  height: 3.2rem;
  font-size: 1.3rem;
  color: var(--color-grey-700);
  background: none;
  border: none;
  border-radius: var(--border-radius-sm);
  cursor: pointer;

  &:hover {
    background-color: var(--color-grey-100);
  }

  &:focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: -2px;
  }

  ${(props) => props.$muted && "color: var(--color-grey-400);"}
  ${(props) => props.$today && "box-shadow: inset 0 0 0 1px var(--color-brand-600);"}
  ${(props) =>
    props.$selected &&
    `
      color: #fff;
      font-weight: 600;
      background-color: var(--color-brand-600);

      &:hover {
        background-color: var(--color-brand-600);
      }
    `}
  ${(props) =>
    props.$disabled &&
    `
      color: var(--color-grey-300);
      cursor: not-allowed;

      &:hover {
        background: none;
      }
    `}
`;

function toDate(value) {
  if (!value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

function DatePicker({
  id,
  value,
  onChange,
  onBlur,
  placeholder = "Pick a date",
  minDate,
}) {
  const selected = toDate(value);
  const min = minDate ? startOfDay(minDate) : null;

  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() =>
    startOfMonth(selected ?? new Date())
  );
  const [focusedDay, setFocusedDay] = useState(() =>
    selected ? startOfDay(selected) : startOfDay(new Date())
  );
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const inputRef = useRef(null);
  const popoverRef = useRef(null);

  function openPicker() {
    const rect = inputRef.current?.getBoundingClientRect();
    const anchor = selected ?? startOfDay(new Date());

    setViewMonth(startOfMonth(anchor));
    setFocusedDay(anchor);

    if (rect) {
      const left = Math.min(
        Math.max(8, rect.left),
        window.innerWidth - POPOVER_WIDTH - 8
      );
      const top =
        window.innerHeight - rect.bottom < POPOVER_HEIGHT
          ? Math.max(8, rect.top - POPOVER_HEIGHT - 6)
          : rect.bottom + 6;
      setPosition({ top, left });
    }

    setOpen(true);
  }

  function closePicker() {
    setOpen(false);
    inputRef.current?.focus();
  }

  function pick(day) {
    if (min && day < min) return;
    onChange?.(format(day, "yyyy-MM-dd"));
    onBlur?.();
    setOpen(false);
    inputRef.current?.focus();
  }

  // A click anywhere else, or any scroll, puts the calendar away.
  useEffect(
    function () {
      if (!open) return;

      function handlePointerDown(event) {
        if (popoverRef.current?.contains(event.target)) return;
        if (inputRef.current === event.target) return;
        setOpen(false);
      }
      function handleScroll() {
        setOpen(false);
      }

      document.addEventListener("mousedown", handlePointerDown);
      window.addEventListener("scroll", handleScroll, true);
      window.addEventListener("resize", handleScroll);

      return function () {
        document.removeEventListener("mousedown", handlePointerDown);
        window.removeEventListener("scroll", handleScroll, true);
        window.removeEventListener("resize", handleScroll);
      };
    },
    [open]
  );

  // Keep the keyboard cursor on the day it points at.
  useEffect(
    function () {
      if (!open) return;
      popoverRef.current
        ?.querySelector(`[data-day="${format(focusedDay, "yyyy-MM-dd")}"]`)
        ?.focus();
    },
    [open, focusedDay, viewMonth]
  );

  const days = useMemo(
    function () {
      const start = startOfWeek(startOfMonth(viewMonth), {
        weekStartsOn: WEEK_START,
      });
      const end = endOfWeek(endOfMonth(viewMonth), {
        weekStartsOn: WEEK_START,
      });
      const list = [];
      let day = start;
      while (day <= end) {
        list.push(day);
        day = addDays(day, 1);
      }
      return list;
    },
    [viewMonth]
  );

  const weeks = useMemo(function () {
    const rows = [];
    for (let i = 0; i < days.length; i += 7) rows.push(days.slice(i, i + 7));
    return rows;
  }, [days]);

  function handleGridKeyDown(event) {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next = null;

    if (steps[event.key] !== undefined) next = addDays(focusedDay, steps[event.key]);
    else if (event.key === "PageUp") next = subMonths(focusedDay, 1);
    else if (event.key === "PageDown") next = addMonths(focusedDay, 1);
    else if (event.key === "Home")
      next = startOfWeek(focusedDay, { weekStartsOn: WEEK_START });
    else if (event.key === "End")
      next = endOfWeek(focusedDay, { weekStartsOn: WEEK_START });
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(focusedDay);
      return;
    } else if (event.key === "Escape") {
      event.preventDefault();
      closePicker();
      return;
    } else if (event.key === "Tab") {
      setOpen(false);
      return;
    } else {
      return;
    }

    event.preventDefault();
    setFocusedDay(next);
    if (!isSameMonth(next, viewMonth)) setViewMonth(startOfMonth(next));
  }

  return (
    <Field>
      <FieldInput
        id={id}
        ref={inputRef}
        type="text"
        readOnly
        value={selected ? format(selected, "dd MMM yyyy") : ""}
        placeholder={placeholder}
        onClick={openPicker}
        onKeyDown={function (event) {
          if (
            event.key === "Enter" ||
            event.key === " " ||
            event.key === "ArrowDown"
          ) {
            event.preventDefault();
            openPicker();
          }
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
      />
      <FieldIcon aria-hidden="true">
        <HiOutlineCalendarDays />
      </FieldIcon>

      {open &&
        createPortal(
          <Popover
            ref={popoverRef}
            role="dialog"
            aria-label="Choose a date"
            style={{ top: `${position.top}px`, left: `${position.left}px` }}
            onMouseDown={function (event) {
              event.stopPropagation();
            }}
            onClick={function (event) {
              event.stopPropagation();
            }}
            onKeyDown={handleGridKeyDown}
          >
            <Head>
              <NavButton
                type="button"
                aria-label="Previous month"
                onClick={() => setViewMonth((month) => subMonths(month, 1))}
              >
                <HiChevronLeft />
              </NavButton>
              <MonthLabel>{format(viewMonth, "MMMM yyyy")}</MonthLabel>
              <NavButton
                type="button"
                aria-label="Next month"
                onClick={() => setViewMonth((month) => addMonths(month, 1))}
              >
                <HiChevronRight />
              </NavButton>
            </Head>

            <Grid role="grid" aria-label={format(viewMonth, "MMMM yyyy")}>
              <Row role="row">
                {WEEKDAYS.map((label) => (
                  <Weekday role="columnheader" key={label}>
                    {label}
                  </Weekday>
                ))}
              </Row>

              {weeks.map((week) => (
                <Row role="row" key={format(week[0], "yyyy-MM-dd")}>
                  {week.map((day) => {
                    const disabled = Boolean(min && day < min);
                    const isSelected = Boolean(selected && isSameDay(day, selected));

                    return (
                      <Day
                        key={format(day, "yyyy-MM-dd")}
                        type="button"
                        role="gridcell"
                        data-day={format(day, "yyyy-MM-dd")}
                        aria-label={format(day, "d MMMM yyyy")}
                        aria-selected={isSelected}
                        aria-disabled={disabled || undefined}
                        tabIndex={isSameDay(day, focusedDay) ? 0 : -1}
                        $muted={!isSameMonth(day, viewMonth)}
                        $today={isToday(day)}
                        $selected={isSelected}
                        $disabled={disabled}
                        onClick={() => pick(day)}
                      >
                        {format(day, "d")}
                      </Day>
                    );
                  })}
                </Row>
              ))}
            </Grid>
          </Popover>,
          document.body
        )}
    </Field>
  );
}

export default DatePicker;
