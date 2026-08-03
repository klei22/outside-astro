"use client";

import {
  KeyboardEvent,
  ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  MONTH_LABELS,
  datePickerPartsFromValue,
  daysInMonth,
  formatDatePickerValue,
  formatTimePickerValue,
  isFutureBirthDate,
  timePickerPartsFromValue,
  type TimePeriod,
} from "@/lib/pickers";

const ROW_HEIGHT = 58;

type WheelOption = {
  value: string;
  label: string;
};

type WheelColumnProps = {
  label: string;
  options: readonly WheelOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

function WheelColumn({
  label,
  options,
  value,
  onChange,
  className = "",
}: WheelColumnProps) {
  const listId = useId().replaceAll(":", "");
  const scroller = useRef<HTMLDivElement>(null);
  const animationFrame = useRef<number | null>(null);
  const changedByScroll = useRef(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  useEffect(() => {
    if (changedByScroll.current) {
      changedByScroll.current = false;
      return;
    }
    scroller.current?.scrollTo({
      top: selectedIndex * ROW_HEIGHT,
      behavior: "auto",
    });
  }, [options.length, selectedIndex]);

  useEffect(
    () => () => {
      if (animationFrame.current !== null) {
        window.cancelAnimationFrame(animationFrame.current);
      }
    },
    [],
  );

  function selectIndex(index: number, behavior: ScrollBehavior = "smooth") {
    const nextIndex = Math.max(0, Math.min(options.length - 1, index));
    const option = options[nextIndex];
    if (!option) return;
    changedByScroll.current = false;
    onChange(option.value);
    scroller.current?.scrollTo({
      top: nextIndex * ROW_HEIGHT,
      behavior,
    });
  }

  function handleScroll() {
    if (animationFrame.current !== null) {
      window.cancelAnimationFrame(animationFrame.current);
    }
    animationFrame.current = window.requestAnimationFrame(() => {
      const element = scroller.current;
      if (!element) return;
      const index = Math.max(
        0,
        Math.min(options.length - 1, Math.round(element.scrollTop / ROW_HEIGHT)),
      );
      const option = options[index];
      if (option && option.value !== value) {
        changedByScroll.current = true;
        onChange(option.value);
      }
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      selectIndex(selectedIndex + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      selectIndex(selectedIndex - 1);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      selectIndex(selectedIndex + 5);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      selectIndex(selectedIndex - 5);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectIndex(options.length - 1);
    }
  }

  return (
    <div
      ref={scroller}
      className={`picker-wheel-column ${className}`.trim()}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${listId}-${value}`}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
    >
      {options.map((option, index) => (
        <div
          id={`${listId}-${option.value}`}
          key={option.value}
          className="picker-wheel-option"
          role="option"
          aria-selected={option.value === value}
          onClick={() => selectIndex(index)}
        >
          {option.label}
        </div>
      ))}
    </div>
  );
}

type PickerFrameProps = {
  title: string;
  cancelLabel: string;
  onCancel: () => void;
  onContinue: () => void;
  continueDisabled?: boolean;
  statusMessage?: string;
  unknownAction?: () => void;
  children: ReactNode;
};

function PickerFrame({
  title,
  cancelLabel,
  onCancel,
  onContinue,
  continueDisabled = false,
  statusMessage,
  unknownAction,
  children,
}: PickerFrameProps) {
  const titleId = useId();
  const dialog = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.key !== "Tab" || !dialog.current) return;

    const focusable = Array.from(
      dialog.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [tabindex="0"]',
      ),
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="picker-overlay">
      <section
        ref={dialog}
        className="picker-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <header className="picker-dialog-header">
          <button type="button" className="picker-cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
        </header>
        <h2 id={titleId}>{title}</h2>
        <div className="picker-wheel-stage">
          <div className="picker-selection-band" aria-hidden="true" />
          <div className="picker-wheel-columns">{children}</div>
        </div>
        <footer className="picker-dialog-footer">
          <p>
            We use this to calculate your astrological birth chart.
            <br />
            Your details stay in this browser session.
          </p>
          {statusMessage ? <p className="picker-status" role="alert">{statusMessage}</p> : null}
          <button
            type="button"
            className="picker-continue"
            onClick={onContinue}
            disabled={continueDisabled}
          >
            Continue
          </button>
          {unknownAction ? (
            <button type="button" className="picker-unknown" onClick={unknownAction}>
              I don&rsquo;t know
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  );
}

export function BirthDateWheelDialog({
  value,
  onCancel,
  onConfirm,
}: {
  value: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}) {
  const initial = useMemo(() => datePickerPartsFromValue(value), [value]);
  const [month, setMonth] = useState(initial.month);
  const [day, setDay] = useState(initial.day);
  const [year, setYear] = useState(initial.year);
  const currentYear = new Date().getFullYear();
  const monthOptions = MONTH_LABELS.map((label, index) => ({
    value: String(index + 1),
    label,
  }));
  const dayOptions = Array.from({ length: daysInMonth(year, month) }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));
  const yearOptions = Array.from({ length: currentYear - 1799 }, (_, index) => ({
    value: String(1800 + index),
    label: String(1800 + index),
  }));

  const nextValue = formatDatePickerValue({ year, month, day });
  const futureDate = isFutureBirthDate(nextValue);

  return (
    <PickerFrame
      title="WHAT’S YOUR BIRTH DATE?"
      cancelLabel="Cancel"
      onCancel={onCancel}
      onContinue={() => onConfirm(nextValue)}
      continueDisabled={futureDate}
      statusMessage={futureDate ? "Choose a date that is not in the future." : undefined}
    >
      <WheelColumn
        label="Birth month"
        options={monthOptions}
        value={String(month)}
        onChange={(next) => {
          const nextMonth = Number(next);
          setMonth(nextMonth);
          setDay((current) => Math.min(current, daysInMonth(year, nextMonth)));
        }}
        className="picker-month-column"
      />
      <WheelColumn
        label="Birth day"
        options={dayOptions}
        value={String(day)}
        onChange={(next) => setDay(Number(next))}
      />
      <WheelColumn
        label="Birth year"
        options={yearOptions}
        value={String(year)}
        onChange={(next) => {
          const nextYear = Number(next);
          setYear(nextYear);
          setDay((current) => Math.min(current, daysInMonth(nextYear, month)));
        }}
      />
    </PickerFrame>
  );
}

export function BirthTimeWheelDialog({
  value,
  onCancel,
  onConfirm,
  onUnknown,
}: {
  value: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
  onUnknown: () => void;
}) {
  const initial = useMemo(() => timePickerPartsFromValue(value), [value]);
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);
  const [period, setPeriod] = useState<TimePeriod>(initial.period);
  const hourOptions = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));
  const minuteOptions = Array.from({ length: 60 }, (_, index) => ({
    value: String(index),
    label: String(index).padStart(2, "0"),
  }));
  const periodOptions: WheelOption[] = [
    { value: "AM", label: "AM" },
    { value: "PM", label: "PM" },
  ];

  return (
    <PickerFrame
      title="WHAT TIME WERE YOU BORN?"
      cancelLabel="‹"
      onCancel={onCancel}
      onContinue={() => onConfirm(formatTimePickerValue({ hour, minute, period }))}
      unknownAction={onUnknown}
    >
      <WheelColumn
        label="Birth hour"
        options={hourOptions}
        value={String(hour)}
        onChange={(next) => setHour(Number(next))}
      />
      <WheelColumn
        label="Birth minute"
        options={minuteOptions}
        value={String(minute)}
        onChange={(next) => setMinute(Number(next))}
      />
      <WheelColumn
        label="AM or PM"
        options={periodOptions}
        value={period}
        onChange={(next) => setPeriod(next as TimePeriod)}
      />
    </PickerFrame>
  );
}
