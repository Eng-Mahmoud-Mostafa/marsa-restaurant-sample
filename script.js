// Opening hours by weekday. 0 = Sunday, 1 = Monday ... 6 = Saturday.
// "last" is the final booking time, one hour before closing. null = closed.
const HOURS = {
  0: { open: "17:00", last: "21:00" },
  1: null,
  2: { open: "17:00", last: "21:00" },
  3: { open: "17:00", last: "21:00" },
  4: { open: "17:00", last: "21:00" },
  5: { open: "17:00", last: "22:30" },
  6: { open: "17:00", last: "22:30" },
};

const form = document.querySelector("#booking-form");
const done = document.querySelector("#done");
const { date, time, guests, name: nameField } = form.elements;

// "18:30" -> 1110 minutes, and back again. Minutes are easier to compare.
const toMinutes = (text) => {
  const [hours, minutes] = text.split(":").map(Number);
  return hours * 60 + minutes;
};
const toText = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

// A date as YYYY-MM-DD in the visitor's own time zone.
const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Every half hour we can still take a booking on the chosen day.
function timesFor(dateText, now = new Date()) {
  const hours = HOURS[new Date(`${dateText}T12:00`).getDay()];
  if (!hours || dateText < isoDate(now)) return [];
  const isToday = dateText === isoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const times = [];
  for (let t = toMinutes(hours.open); t <= toMinutes(hours.last); t += 30) {
    if (!isToday || t > nowMinutes) times.push(toText(t));
  }
  return times;
}

function showError(field, message) {
  document.querySelector(`#${field.id}-error`).textContent = message;
  field.setAttribute("aria-invalid", message ? "true" : "false");
}

// Returns a message if the date can't be booked, or "" if it's fine.
function dateProblem() {
  if (!date.value) return "Choose a date.";
  if (date.value < isoDate(new Date())) return "Choose today or a later date.";
  if (!HOURS[new Date(`${date.value}T12:00`).getDay()]) return "We're closed on Mondays. Choose another day.";
  if (!timesFor(date.value).length) return "No times left today. Choose another day.";
  return "";
}

function updateTimes() {
  const problem = dateProblem();
  const times = problem ? [] : timesFor(date.value);
  time.replaceChildren(new Option(times.length ? "Choose a time" : "Choose a date first", ""));
  times.forEach((t) => time.add(new Option(t, t)));
  time.disabled = !times.length;
  showError(date, date.value ? problem : "");
  showError(time, "");
}

date.min = isoDate(new Date());
date.addEventListener("change", updateTimes);
time.addEventListener("change", () => showError(time, ""));
nameField.addEventListener("input", () => showError(nameField, ""));

form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const problem = dateProblem();
  showError(date, problem);
  showError(time, !problem && !time.value ? "Choose a time." : "");
  showError(nameField, nameField.value.trim() ? "" : "Enter your name.");

  const firstError = form.querySelector('[aria-invalid="true"]');
  if (firstError) return firstError.focus();

  // For a real client, send the booking to their system here.
  const day = new Date(`${date.value}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const people = guests.value === "1" ? "1 guest" : `${guests.value} guests`;
  // textContent (not innerHTML) keeps typed text from running as code.
  document.querySelector("#done-title").textContent = `See you soon, ${nameField.value.trim()}`;
  document.querySelector("#done-text").textContent = `${day} at ${time.value}, table for ${people}.`;
  form.hidden = true;
  done.hidden = false;
  done.focus();
});

document.querySelector("#again").addEventListener("click", () => {
  form.reset();
  updateTimes();
  done.hidden = true;
  form.hidden = false;
  date.focus();
});
