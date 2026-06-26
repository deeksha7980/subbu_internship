"use strict";

const WORK_START_HOUR = 10;
const WORK_END_HOUR = 18;
const WORK_END_MINUTE = 30;
const WORKDAY_SECONDS = 8.5 * 60 * 60;

const INTERNSHIP_START = new Date(2026, 5, 26, 10, 0, 0);
const INTERNSHIP_END = new Date(2026, 6, 10, 18, 30, 0);
const SPECIAL_WORKING_DAYS = new Set(["2026-07-04"]);

const SELECTORS = {
  welcome: document.getElementById("welcomeScreen"),
  app: document.getElementById("appShell"),
  internship: document.getElementById("internshipRemaining"),
  today: document.getElementById("todayRemaining"),
  todayStatus: document.getElementById("todayStatus"),
  normal: document.getElementById("normalCountdown"),
};

function pad(value) {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function officeStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), WORK_START_HOUR, 0, 0);
}

function officeEnd(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), WORK_END_HOUR, WORK_END_MINUTE, 0);
}

function isWeekday(date) {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function isWorkingDay(date) {
  return isWeekday(date) || SPECIAL_WORKING_DAYS.has(dateKey(date));
}

function secondsBetween(start, end) {
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
}

function overlapSeconds(startA, endA, startB, endB) {
  const start = Math.max(startA.getTime(), startB.getTime());
  const end = Math.min(endA.getTime(), endB.getTime());
  return Math.max(0, Math.floor((end - start) / 1000));
}

function countWeekdaysInclusive(startDate, endDate) {
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);

  if (start > end) {
    return 0;
  }

  const totalDays = Math.floor((end - start) / 86400000) + 1;
  const fullWeeks = Math.floor(totalDays / 7);
  const remainderDays = totalDays % 7;
  let weekdays = fullWeeks * 5;

  // Only the remainder of a week is inspected, keeping the count constant-time.
  for (let index = 0; index < remainderDays; index += 1) {
    if (isWeekday(addDays(start, index))) {
      weekdays += 1;
    }
  }

  for (const specialDay of SPECIAL_WORKING_DAYS) {
    const [year, month, day] = specialDay.split("-").map(Number);
    const specialDate = new Date(year, month - 1, day);

    if (specialDate >= start && specialDate <= end && !isWeekday(specialDate)) {
      weekdays += 1;
    }
  }

  return weekdays;
}

function completeWorkingDaysBetween(startDate, endDate) {
  return countWeekdaysInclusive(startDate, endDate);
}

function officeSecondsBetween(fromDate, toDate) {
  const from = new Date(Math.max(fromDate.getTime(), INTERNSHIP_START.getTime()));
  const to = new Date(Math.min(toDate.getTime(), INTERNSHIP_END.getTime()));

  if (from >= to) {
    return 0;
  }

  const fromDay = startOfDay(from);
  const toDay = startOfDay(to);

  if (fromDay.getTime() === toDay.getTime()) {
    return isWorkingDay(from)
      ? overlapSeconds(from, to, officeStart(from), officeEnd(from))
      : 0;
  }

  let totalSeconds = 0;

  if (isWorkingDay(from)) {
    totalSeconds += overlapSeconds(from, officeEnd(from), officeStart(from), officeEnd(from));
  }

  if (isWorkingDay(to)) {
    totalSeconds += overlapSeconds(officeStart(to), to, officeStart(to), officeEnd(to));
  }

  const middleStart = addDays(fromDay, 1);
  const middleEnd = addDays(toDay, -1);
  totalSeconds += completeWorkingDaysBetween(middleStart, middleEnd) * WORKDAY_SECONDS;

  return Math.max(0, Math.floor(totalSeconds));
}

function splitWorkingDuration(totalSeconds) {
  const workingDays = Math.floor(totalSeconds / WORKDAY_SECONDS);
  let remainder = totalSeconds % WORKDAY_SECONDS;
  const hours = Math.floor(remainder / 3600);
  remainder %= 3600;
  const minutes = Math.floor(remainder / 60);
  const seconds = remainder % 60;

  return { days: workingDays, hours, minutes, seconds };
}

function splitNormalDuration(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  let remainder = totalSeconds % 86400;
  const hours = Math.floor(remainder / 3600);
  remainder %= 3600;
  const minutes = Math.floor(remainder / 60);
  const seconds = remainder % 60;

  return { days, hours, minutes, seconds };
}

function todayOfficeRemaining(now) {
  if (!isWorkingDay(now)) {
    return { closed: true, seconds: 0 };
  }

  const start = officeStart(now);
  const end = officeEnd(now);

  if (now >= end) {
    return { closed: true, seconds: 0 };
  }

  if (now < start) {
    return { closed: false, seconds: WORKDAY_SECONDS };
  }

  return { closed: false, seconds: secondsBetween(now, end) };
}

function setValue(container, unit, nextValue) {
  const element = container.querySelector(`[data-unit="${unit}"]`);

  if (!element) {
    return;
  }

  const formattedValue = pad(nextValue);

  if (element.textContent !== formattedValue) {
    element.textContent = formattedValue;
    element.classList.remove("is-changing");
    window.requestAnimationFrame(() => {
      element.classList.add("is-changing");
      window.setTimeout(() => element.classList.remove("is-changing"), 190);
    });
  }
}

function renderDuration(container, duration) {
  Object.entries(duration).forEach(([unit, value]) => setValue(container, unit, value));
}

function renderToday(now) {
  const today = todayOfficeRemaining(now);
  SELECTORS.todayStatus.hidden = !today.closed;
  SELECTORS.today.hidden = today.closed;

  if (!today.closed) {
    const duration = splitNormalDuration(today.seconds);
    renderDuration(SELECTORS.today, {
      hours: duration.hours,
      minutes: duration.minutes,
      seconds: duration.seconds,
    });
  }
}

function updateTimers() {
  const now = new Date();
  const internshipSeconds = officeSecondsBetween(now, INTERNSHIP_END);
  const normalSeconds = secondsBetween(now, INTERNSHIP_END);

  renderDuration(SELECTORS.internship, splitWorkingDuration(internshipSeconds));
  renderToday(now);
  renderDuration(SELECTORS.normal, splitNormalDuration(normalSeconds));
}

function revealApp() {
  SELECTORS.welcome.classList.add("is-hidden");
  SELECTORS.app.classList.add("is-visible");
}

function init() {
  updateTimers();
  window.setInterval(updateTimers, 1000);

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(revealApp, prefersReducedMotion ? 100 : 3300);
}

document.addEventListener("DOMContentLoaded", init);
