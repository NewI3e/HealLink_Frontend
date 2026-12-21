/**
 * Frontend demo data for the HealLink role-based dashboards.
 *
 * The backend currently exposes users, auth, uploads, doctors (in-memory),
 * departments and payments. Appointments, schedules, patient queues,
 * verification cases and analytics are not modelled on the server yet, so
 * these datasets power the dashboard UI until those APIs exist.
 *
 * Profile settings and Admin → Users talk to the real backend.
 */

/* -------------------------------------------------------------------------- */
/*  Shared formatting helpers                                                 */
/* -------------------------------------------------------------------------- */

export function formatDate(
  iso: string,
  options: { weekday?: boolean; year?: boolean } = {}
): string {
  const [year, month, day] = iso.split("-").map(Number)

  if (!year || !month || !day) return iso

  const date = new Date(Date.UTC(year, month - 1, day))
  const weekday = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date)
  const monthName = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(date)

  const datePart = `${day} ${monthName}`
  const withWeekday = options.weekday ? `${weekday}, ${datePart}` : datePart

  return options.year === false ? withWeekday : `${withWeekday} ${year}`
}

export function formatWeekdayLong(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number)

  if (!year || !month || !day) return iso

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

/** Converts a 24-hour "HH:mm" string into a friendly "h:mm AM/PM" label. */
export function formatTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value

  const suffix = hours >= 12 ? "PM" : "AM"
  const hour12 = hours % 12 === 0 ? 12 : hours % 12

  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} – ${formatTime(end)}`
}

export function formatMoney(amount: number): string {
  const fractionDigits = Number.isInteger(amount) ? 0 : 2

  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  })}`
}

/** Always two decimals — used in the updated Figma tables and receipts. */
export function formatMoneyExact(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/** "Dec 16, 2026" style date used by the updated Figma tables. */
export function formatLongDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number)

  if (!year || !month || !day) return iso

  const date = new Date(Date.UTC(year, month - 1, day))
  const monthName = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(date)

  return `${monthName} ${day}, ${year}`
}

/** "Today" / "Tomorrow" / "Thu, 24 Dec" relative-ish label for hints. */
export function getDayHint(iso: string, todayIso: string): string {
  if (iso === todayIso) return "Today"

  const [y, m, d] = iso.split("-").map(Number)
  const [ty, tm, td] = todayIso.split("-").map(Number)
  if (!y || !m || !d) return iso

  const diff = Math.round(
    (Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86_400_000
  )

  if (diff === 1) return "Tomorrow"

  return formatDate(iso, { weekday: true, year: false })
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

/* -------------------------------------------------------------------------- */
/*  Doctors & departments                                                     */
/* -------------------------------------------------------------------------- */

export type Doctor = {
  slug: string
  name: string
  specialty: string
  department: string
  city: string
  hospital: string
  fee: number
  rating: number
  reviews: number
  experienceYears: number
  image: string
  nextAvailable: string
}

export const DOCTORS: Doctor[] = [
  {
    slug: "dr-nadia-rahman",
    name: "Dr. Nadia Rahman",
    specialty: "Interventional Cardiologist",
    department: "Cardiology",
    city: "Dhaka",
    hospital: "Evercare Hospital",
    fee: 65,
    rating: 4.96,
    reviews: 212,
    experienceYears: 12,
    image: "/images/dr-nadia-rahman.jpg",
    nextAvailable: "Thu, 24 Dec · 10:30 AM",
  },
  {
    slug: "dr-marcus-chen",
    name: "Dr. Marcus Chen",
    specialty: "Consultant Neurologist",
    department: "Neurology",
    city: "Dhaka",
    hospital: "Square Hospital",
    fee: 80,
    rating: 4.92,
    reviews: 168,
    experienceYears: 14,
    image: "/images/dr-marcus-chen.jpg",
    nextAvailable: "Sat, 2 Jan · 11:00 AM",
  },
  {
    slug: "dr-elena-rostova",
    name: "Dr. Elena Rostova",
    specialty: "Dermatologist & Aesthetic Physician",
    department: "Dermatology",
    city: "Chattogram",
    hospital: "Parkview Hospital",
    fee: 55,
    rating: 4.89,
    reviews: 134,
    experienceYears: 9,
    image: "/images/dr-elena-rostova.jpg",
    nextAvailable: "Mon, 28 Dec · 04:00 PM",
  },
  {
    slug: "dr-tariq-mahmud",
    name: "Dr. Tariq Mahmud",
    specialty: "Consultant Paediatrician",
    department: "Paediatrics",
    city: "Dhaka",
    hospital: "Dhaka Shishu Hospital",
    fee: 50,
    rating: 4.95,
    reviews: 187,
    experienceYears: 11,
    image: "/images/dr-tariq-mahmud.jpg",
    nextAvailable: "Tue, 29 Dec · 04:15 PM",
  },
]

export const DOCTOR_BY_SLUG: Record<string, Doctor> = Object.fromEntries(
  DOCTORS.map((doctor) => [doctor.slug, doctor])
)

export function getDoctor(slug: string): Doctor {
  return DOCTOR_BY_SLUG[slug] ?? DOCTORS[0]
}

/* -------------------------------------------------------------------------- */
/*  Patient: appointments, payments, saved specialists                        */
/* -------------------------------------------------------------------------- */

export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Completed"
  | "Cancelled"

export type ConsultationMode = "In-Person" | "Online"

export type PatientAppointment = {
  id: string
  doctorSlug: string
  /** ISO calendar date, e.g. "2026-12-24". */
  date: string
  time: string
  mode: ConsultationMode
  location: string
  status: AppointmentStatus
  fee: number
  reason: string
  notes?: string
}

export const INITIAL_APPOINTMENTS: PatientAppointment[] = [
  {
    id: "APT-2841",
    doctorSlug: "dr-nadia-rahman",
    date: "2026-12-24",
    time: "10:30 AM",
    mode: "In-Person",
    location: "Evercare Hospital, Bashundhara, Dhaka",
    status: "Confirmed",
    fee: 65,
    reason: "Hypertension follow-up & medication review",
    notes:
      "Bring your latest blood pressure log and fasting lipid profile. Arrive 15 minutes early for a blood pressure check.",
  },
  {
    id: "APT-2853",
    doctorSlug: "dr-tariq-mahmud",
    date: "2026-12-29",
    time: "04:15 PM",
    mode: "Online",
    location: "HealLink secure video consultation",
    status: "Pending",
    fee: 50,
    reason: "Recurring night cough for my child (age 6)",
    notes:
      "Your slot is held for 24 hours. Complete the payment to confirm this video consultation.",
  },
  {
    id: "APT-2779",
    doctorSlug: "dr-elena-rostova",
    date: "2026-12-08",
    time: "11:00 AM",
    mode: "In-Person",
    location: "Parkview Hospital, Chattogram",
    status: "Completed",
    fee: 55,
    reason: "Persistent eczema flare on both hands",
    notes:
      "Diagnosis: hand eczema. Prescribed topical hydrocortisone 1% for 14 days and a fragrance-free moisturiser.",
  },
  {
    id: "APT-2702",
    doctorSlug: "dr-marcus-chen",
    date: "2026-11-19",
    time: "01:30 PM",
    mode: "Online",
    location: "HealLink secure video consultation",
    status: "Completed",
    fee: 80,
    reason: "Frequent tension headaches & dizziness",
    notes:
      "Diagnosis: tension-type headache. Hydration, sleep hygiene and a magnesium supplement advised.",
  },
  {
    id: "APT-2810",
    doctorSlug: "dr-marcus-chen",
    date: "2026-12-02",
    time: "03:00 PM",
    mode: "Online",
    location: "HealLink secure video consultation",
    status: "Cancelled",
    fee: 80,
    reason: "Migraine review (rescheduled by patient)",
    notes: "Cancelled by you on 1 Dec. Full refund issued to your bKash wallet.",
  },
]

export type PaymentStatus = "Paid" | "Unpaid" | "Refunded" | "Failed"
export type PaymentMethod = "bKash" | "Card" | "Nagad"
export type PaymentGateway = "SSLCommerz" | "Stripe"

export type PatientPayment = {
  id: string
  txId: string
  invoiceNo: string
  appointmentId: string
  doctorSlug: string
  doctorName?: string
  doctorSpecialty?: string
  date: string
  amount: number
  method: PaymentMethod
  gateway: PaymentGateway
  status: PaymentStatus
}

export const INITIAL_PATIENT_PAYMENTS: PatientPayment[] = [
  {
    id: "PAY-90114",
    txId: "HL-8F3K21D9",
    invoiceNo: "INV-2026-2841",
    appointmentId: "APT-2841",
    doctorSlug: "dr-nadia-rahman",
    date: "2026-12-18",
    amount: 65,
    method: "bKash",
    gateway: "SSLCommerz",
    status: "Paid",
  },
  {
    id: "PAY-90120",
    txId: "HL-7Q2M55X1",
    invoiceNo: "INV-2026-2853",
    appointmentId: "APT-2853",
    doctorSlug: "dr-tariq-mahmud",
    date: "2026-12-19",
    amount: 50,
    method: "Card",
    gateway: "Stripe",
    status: "Unpaid",
  },
  {
    id: "PAY-90061",
    txId: "HL-5T9R08B2",
    invoiceNo: "INV-2026-2779",
    appointmentId: "APT-2779",
    doctorSlug: "dr-elena-rostova",
    date: "2026-12-05",
    amount: 55,
    method: "Nagad",
    gateway: "SSLCommerz",
    status: "Paid",
  },
  {
    id: "PAY-89893",
    txId: "HL-2V6N41C7",
    invoiceNo: "INV-2026-2702",
    appointmentId: "APT-2702",
    doctorSlug: "dr-marcus-chen",
    date: "2026-11-17",
    amount: 80,
    method: "bKash",
    gateway: "SSLCommerz",
    status: "Paid",
  },
  {
    id: "PAY-89931",
    txId: "HL-9W1P73E4",
    invoiceNo: "INV-2026-2810",
    appointmentId: "APT-2810",
    doctorSlug: "dr-marcus-chen",
    date: "2026-12-01",
    amount: 80,
    method: "bKash",
    gateway: "SSLCommerz",
    status: "Refunded",
  },
  {
    id: "PAY-90060",
    txId: "HL-4H8S22J6",
    invoiceNo: "INV-2026-2779A",
    appointmentId: "APT-2779",
    doctorSlug: "dr-elena-rostova",
    date: "2026-12-05",
    amount: 55,
    method: "Card",
    gateway: "Stripe",
    status: "Failed",
  },
]

export const INITIAL_SAVED_SLUGS: string[] = [
  "dr-marcus-chen",
  "dr-elena-rostova",
  "dr-tariq-mahmud",
]

/* -------------------------------------------------------------------------- */
/*  Operator (doctor): schedule, queue, earnings                              */
/* -------------------------------------------------------------------------- */

export const OPERATOR_PRACTICE = {
  /** Injected from the active session once the backend exposes doctor profiles. */
  clinic: "Evercare Hospital, Dhaka",
  department: "Cardiology",
  baseFee: 65,
  nextPayoutDate: "2026-12-22",
  weeklyGoal: 3000,
}

export type ScheduleSlot = {
  id: string
  date: string
  /** 24-hour "HH:mm" values so slots can be compared lexicographically. */
  start: string
  end: string
  mode: ConsultationMode
  fee: number
  status: "Open" | "Full"
}

export type SlotInput = Pick<
  ScheduleSlot,
  "date" | "start" | "end" | "mode" | "fee"
>

export const INITIAL_SLOTS: ScheduleSlot[] = [
  {
    id: "SLOT-101",
    date: "2026-12-21",
    start: "09:00",
    end: "11:00",
    mode: "In-Person",
    fee: 65,
    status: "Open",
  },
  {
    id: "SLOT-102",
    date: "2026-12-21",
    start: "17:00",
    end: "19:00",
    mode: "Online",
    fee: 50,
    status: "Open",
  },
  {
    id: "SLOT-103",
    date: "2026-12-22",
    start: "10:00",
    end: "13:00",
    mode: "In-Person",
    fee: 65,
    status: "Full",
  },
  {
    id: "SLOT-104",
    date: "2026-12-23",
    start: "16:00",
    end: "18:00",
    mode: "Online",
    fee: 50,
    status: "Open",
  },
  {
    id: "SLOT-105",
    date: "2026-12-24",
    start: "09:30",
    end: "12:00",
    mode: "In-Person",
    fee: 65,
    status: "Open",
  },
  {
    id: "SLOT-106",
    date: "2026-12-26",
    start: "11:00",
    end: "14:00",
    mode: "In-Person",
    fee: 65,
    status: "Open",
  },
]

/**
 * Returns a human-readable error when a slot would be invalid or collide
 * with another consultation window the specialist already has on that day.
 */
export function getSlotValidationError(
  slots: ScheduleSlot[],
  input: SlotInput,
  ignoreId?: string
): string | null {
  if (!input.date) return "Choose a date for this consultation window."
  if (!input.start || !input.end) return "Enter both a start and an end time."
  if (input.start >= input.end) {
    return "The end time must be later than the start time."
  }
  if (!Number.isFinite(input.fee) || input.fee <= 0) {
    return "Enter a consultation fee greater than $0."
  }
  if (input.fee > 2000) {
    return "Consultation fee cannot exceed $2,000."
  }

  const conflict = slots.find(
    (slot) =>
      slot.id !== ignoreId &&
      slot.date === input.date &&
      input.start < slot.end &&
      input.end > slot.start
  )

  if (conflict) {
    return `That window overlaps your ${formatTimeRange(
      conflict.start,
      conflict.end
    )} slot on ${formatDate(conflict.date, {
      weekday: true,
      year: false,
    })}. Pick a different date or time.`
  }

  return null
}

export type QueueStatus = "Pending" | "In-Progress" | "Completed"

export type Prescription = {
  diagnosis: string
  medicines: Array<{ name: string; dose: string; duration: string }>
  advice: string
  followUp: string
}

export type QueuePatient = {
  id: string
  name: string
  age: number
  gender: "Female" | "Male"
  avatar?: string
  appointmentId: string
  date: string
  time: string
  mode: ConsultationMode
  status: QueueStatus
  phone: string
  reason: string
  symptoms: string
  history: string[]
  notes?: string
  prescription?: Prescription
}

export const INITIAL_QUEUE: QueuePatient[] = [
  {
    id: "Q-01",
    name: "Ayesha Rahman",
    age: 32,
    gender: "Female",
    avatar: "/images/sarah-ali.jpg",
    appointmentId: "APT-2841",
    date: "2026-12-20",
    time: "10:30 AM",
    mode: "In-Person",
    status: "In-Progress",
    phone: "+880 1712-345678",
    reason: "Hypertension follow-up & medication review",
    symptoms:
      "Recurring palpitations for 3 weeks, noticeably worse after caffeine. Mild breathlessness when climbing stairs. Home BP readings average 138/88 mmHg over the last 10 days.",
    history: [
      "Hypertension — diagnosed March 2023",
      "No known drug allergies",
      "Mother has coronary artery disease",
    ],
  },
  {
    id: "Q-02",
    name: "Imran Hossain",
    age: 46,
    gender: "Male",
    appointmentId: "APT-2902",
    date: "2026-12-20",
    time: "11:15 AM",
    mode: "In-Person",
    status: "Pending",
    phone: "+880 1811-223344",
    reason: "Exertional chest tightness for 10 days",
    symptoms:
      "Central chest tightness on exertion for 10 days, settles within 5 minutes of rest. No radiation, no associated sweating or syncope. Former smoker — quit 2 years ago.",
    history: [
      "Type 2 diabetes — on metformin 500 mg BD",
      "LDL cholesterol 168 mg/dL (Nov 2026)",
      "Father had a myocardial infarction at age 58",
    ],
  },
  {
    id: "Q-03",
    name: "Farzana Akter",
    age: 29,
    gender: "Female",
    appointmentId: "APT-2908",
    date: "2026-12-20",
    time: "12:00 PM",
    mode: "Online",
    status: "Pending",
    phone: "+880 1913-556677",
    reason: "Episodic dizziness and a racing heartbeat",
    symptoms:
      "Episodic dizziness and racing heartbeat when standing up quickly. Two episodes of near-fainting last week, each lasting under a minute. No chest pain.",
    history: [
      "Iron-deficiency anaemia — diagnosed 2024, treated",
      "G1P1, no pregnancy complications",
      "No known drug allergies",
    ],
  },
  {
    id: "Q-04",
    name: "Tanvir Islam",
    age: 58,
    gender: "Male",
    appointmentId: "APT-2911",
    date: "2026-12-20",
    time: "05:30 PM",
    mode: "Online",
    status: "Pending",
    phone: "+880 1614-778899",
    reason: "Post-angioplasty review",
    symptoms:
      "Review after angioplasty with a drug-eluting stent to the LAD on 14 Oct 2026. Reports mild fatigue but no chest pain, breathlessness or palpitations. Walking 20 minutes daily without symptoms.",
    history: [
      "PCI with drug-eluting stent — 14 Oct 2026",
      "Medications: aspirin, clopidogrel, atorvastatin",
      "Ex-smoker — quit October 2026",
    ],
  },
  {
    id: "Q-05",
    name: "Nusrat Jahan",
    age: 41,
    gender: "Female",
    appointmentId: "APT-2887",
    date: "2026-12-21",
    time: "09:45 AM",
    mode: "In-Person",
    status: "Completed",
    phone: "+880 1521-908070",
    reason: "Follow-up after 2-week Holter monitor",
    symptoms:
      "Occasional palpitations over the last 2 months, now less frequent. Two-week Holter showed 42 premature atrial complexes in 24 hours. No syncope or chest pain.",
    history: [
      "Palpitations since 2025",
      "Holter: 42 premature atrial complexes per 24 hours",
      "Echocardiogram (Nov 2026): normal structure and function",
    ],
    notes:
      "Reassured — benign ectopy. Trigger review discussed; no restriction on activity. Recheck in 3 months or sooner if symptoms worsen.",
    prescription: {
      diagnosis: "Benign premature atrial complexes",
      medicines: [
        {
          name: "Propranolol 10 mg",
          dose: "1 tablet when palpitations are bothersome",
          duration: "Up to 7 days",
        },
      ],
      advice:
        "Limit caffeine, energy drinks and late-night screens. Keep a two-week symptom diary noting triggers.",
      followUp: "Routine review in 3 months with a repeat Holter if symptoms persist.",
    },
  },
]

export const WEEKLY_EARNINGS = [
  { day: "Mon", amount: 240 },
  { day: "Tue", amount: 390 },
  { day: "Wed", amount: 180 },
  { day: "Thu", amount: 520 },
  { day: "Fri", amount: 260 },
  { day: "Sat", amount: 640 },
  { day: "Sun", amount: 420 },
]

export const OPERATOR_MONTHLY_STATS = {
  patientsThisMonth: 86,
  newPatients: 12,
  rating: 4.9,
  reviews: 212,
  monthlyEarnings: 8420,
  monthlyEarningsDelta: 12.4,
  completedThisMonth: 104,
  noShowRate: 2.1,
}

/* -------------------------------------------------------------------------- */
/*  Admin: metrics, verification, transactions, activity                      */
/* -------------------------------------------------------------------------- */

export const REVENUE_SERIES = [
  { month: "Jan", revenue: 25600, appointments: 412 },
  { month: "Feb", revenue: 27200, appointments: 448 },
  { month: "Mar", revenue: 28900, appointments: 476 },
  { month: "Apr", revenue: 30600, appointments: 520 },
  { month: "May", revenue: 32400, appointments: 541 },
  { month: "Jun", revenue: 34300, appointments: 588 },
  { month: "Jul", revenue: 36200, appointments: 602 },
  { month: "Aug", revenue: 38100, appointments: 634 },
  { month: "Sep", revenue: 39900, appointments: 661 },
  { month: "Oct", revenue: 41800, appointments: 704 },
  { month: "Nov", revenue: 44900, appointments: 742 },
  { month: "Dec", revenue: 48260, appointments: 768 },
]

export const DEPARTMENT_STATS = [
  { name: "Cardiology", appointments: 412, share: 28 },
  { name: "Neurology", appointments: 296, share: 20 },
  { name: "Orthopaedics", appointments: 248, share: 17 },
  { name: "Paediatrics", appointments: 221, share: 15 },
  { name: "Dermatology", appointments: 178, share: 12 },
  { name: "General Medicine", appointments: 118, share: 8 },
]

export const PLATFORM_METRICS = {
  totalUsers: 1284,
  newUsersThisMonth: 86,
  activeAppointments: 132,
  inProgressNow: 18,
  verifiedSpecialists: 47,
  activePatients: 1086,
  platformFeePercent: 10,
}

export type ActivityItem = {
  id: string
  tone: "brand" | "emerald" | "amber" | "terracotta"
  title: string
  detail: string
  time: string
}

export const ADMIN_ACTIVITY: ActivityItem[] = [
  {
    id: "ACT-1",
    tone: "amber",
    title: "New verification request",
    detail: "Dr. Samira Chowdhury submitted BMDC & FCPS credentials for review.",
    time: "12 min ago",
  },
  {
    id: "ACT-2",
    tone: "emerald",
    title: "Consultation payment captured",
    detail: "Ayesha Rahman paid $65.00 via SSLCommerz (bKash) for Cardiology.",
    time: "38 min ago",
  },
  {
    id: "ACT-3",
    tone: "brand",
    title: "Specialist verified",
    detail: "Dr. Kazi Nazrul Islam (Neurology) was approved and is now live.",
    time: "2 hr ago",
  },
  {
    id: "ACT-4",
    tone: "terracotta",
    title: "Refund issued",
    detail: "Transaction HL-9W1P73E4 refunded in full after a patient cancellation.",
    time: "4 hr ago",
  },
  {
    id: "ACT-5",
    tone: "emerald",
    title: "Payout batch scheduled",
    detail: "$9,240.00 in specialist payouts queued for 22 Dec.",
    time: "Yesterday",
  },
]

export type VerificationStatus = "Pending" | "Approved" | "Rejected" | "Suspended"

export type VerificationRequest = {
  id: string
  name: string
  specialty: string
  department: string
  email: string
  phone: string
  licenseNo: string
  experienceYears: number
  hospital: string
  city: string
  submittedOn: string
  status: VerificationStatus
  documents: Array<{ label: string; kind: string; size: string }>
  statement: string
  reviewNote?: string
  reviewedOn?: string
}

export const INITIAL_VERIFICATIONS: VerificationRequest[] = [
  {
    id: "VR-2041",
    name: "Dr. Samira Chowdhury",
    specialty: "Interventional Cardiologist",
    department: "Cardiology",
    email: "samira.chowdhury@heallink.health",
    phone: "+880 1711-204100",
    licenseNo: "BMDC-A-58214",
    experienceYears: 11,
    hospital: "Evercare Hospital",
    city: "Dhaka",
    submittedOn: "2026-12-19",
    status: "Pending",
    documents: [
      { label: "BMDC registration certificate", kind: "PDF", size: "1.8 MB" },
      { label: "FCPS (Cardiology) certificate", kind: "PDF", size: "2.4 MB" },
      { label: "National ID verification", kind: "JPG", size: "0.9 MB" },
    ],
    statement:
      "Consultant cardiologist with 11 years of experience in interventional cardiology at Evercare Hospital Dhaka. I run a weekly valve clinic and would like to offer online follow-ups for patients who cannot travel.",
  },
  {
    id: "VR-2040",
    name: "Dr. Arifur Rahman",
    specialty: "Orthopaedic Surgeon",
    department: "Orthopaedics",
    email: "arifur.rahman@heallink.health",
    phone: "+880 1811-204000",
    licenseNo: "BMDC-A-47903",
    experienceYears: 8,
    hospital: "Parkview Hospital",
    city: "Chattogram",
    submittedOn: "2026-12-18",
    status: "Pending",
    documents: [
      { label: "BMDC registration certificate", kind: "PDF", size: "1.6 MB" },
      { label: "MS (Orthopaedics) certificate", kind: "PDF", size: "2.1 MB" },
    ],
    statement:
      "Orthopaedic surgeon focusing on sports injuries and minimally invasive knee arthroscopy. I see patients at Parkview Hospital Chattogram and can support post-operative tele-reviews.",
  },
  {
    id: "VR-2038",
    name: "Dr. Mehjabin Noor",
    specialty: "Dermatologist",
    department: "Dermatology",
    email: "mehjabin.noor@heallink.health",
    phone: "+880 1911-203800",
    licenseNo: "BMDC-A-61327",
    experienceYears: 6,
    hospital: "Square Hospital",
    city: "Dhaka",
    submittedOn: "2026-12-16",
    status: "Pending",
    documents: [
      { label: "BMDC registration certificate", kind: "PDF", size: "1.4 MB" },
      { label: "DDV (Dermatology) diploma", kind: "PDF", size: "1.9 MB" },
      { label: "National ID verification", kind: "JPG", size: "0.8 MB" },
    ],
    statement:
      "Dermatologist with a special interest in chronic eczema, acne and hair disorders. I would like to run remote follow-up clinics for patients already under my care.",
  },
  {
    id: "VR-2033",
    name: "Dr. Kazi Nazrul Islam",
    specialty: "Consultant Neurologist",
    department: "Neurology",
    email: "kazi.islam@heallink.health",
    phone: "+880 1711-203300",
    licenseNo: "BMDC-A-39118",
    experienceYears: 15,
    hospital: "Dhaka Medical College Hospital",
    city: "Dhaka",
    submittedOn: "2026-12-08",
    status: "Approved",
    reviewedOn: "2026-12-13",
    documents: [
      { label: "BMDC registration certificate", kind: "PDF", size: "1.7 MB" },
      { label: "FCPS (Neurology) certificate", kind: "PDF", size: "2.2 MB" },
      { label: "Medical college degree", kind: "PDF", size: "1.5 MB" },
    ],
    statement:
      "Neurologist practising for 15 years with a focus on stroke rehabilitation, epilepsy and headache disorders. Approval was verified against the BMDC public register on 13 Dec 2026.",
    reviewNote:
      "Credentials matched the BMDC register. Approved for online and in-person consultations.",
  },
  {
    id: "VR-2029",
    name: "Dr. Sabbir Ahmed",
    specialty: "General Physician",
    department: "General Medicine",
    email: "sabbir.ahmed@heallink.health",
    phone: "+880 1811-202900",
    licenseNo: "BMDC-A-44102",
    experienceYears: 7,
    hospital: "Chattogram Medical College Hospital",
    city: "Chattogram",
    submittedOn: "2026-12-02",
    status: "Rejected",
    reviewedOn: "2026-12-11",
    documents: [
      { label: "BMDC registration certificate", kind: "JPG", size: "0.7 MB" },
      { label: "MBBS degree certificate", kind: "PDF", size: "1.3 MB" },
    ],
    statement:
      "General physician with 7 years of experience in internal medicine and diabetes care. Applying to offer evening online consultations for follow-up patients.",
    reviewNote:
      "BMDC registration certificate upload was blurred and expired on 30 Nov 2026. Re-apply with a valid, clear certificate.",
  },
  {
    id: "VR-2018",
    name: "Dr. Farhana Yasmin",
    specialty: "Consultant Paediatrician",
    department: "Paediatrics",
    email: "farhana.yasmin@heallink.health",
    phone: "+880 1911-201800",
    licenseNo: "BMDC-A-52360",
    experienceYears: 9,
    hospital: "Dhaka Shishu Hospital",
    city: "Dhaka",
    submittedOn: "2026-11-24",
    status: "Suspended",
    reviewedOn: "2026-12-09",
    documents: [
      { label: "BMDC registration certificate", kind: "PDF", size: "1.5 MB" },
      { label: "FCPS (Paediatrics) certificate", kind: "PDF", size: "2.0 MB" },
    ],
    statement:
      "Paediatrician with 9 years of experience in newborn care and childhood asthma, offering follow-up video consultations.",
    reviewNote:
      "Suspended after three unreported missed appointments in one week. Reactivate after a phone review with the specialist.",
  },
]

export type AdminTransactionStatus = "Paid" | "Unpaid" | "Refunded" | "Failed"

export type AdminTransaction = {
  id: string
  txId: string
  appointmentId: string
  patientName: string
  doctorSlug: string
  gateway: PaymentGateway
  method: PaymentMethod
  amount: number
  platformFee: number
  doctorPayout: number
  status: AdminTransactionStatus
  date: string
}

export const ADMIN_TRANSACTIONS: AdminTransaction[] = [
  {
    id: "TX-90114",
    txId: "HL-8F3K21D9",
    appointmentId: "APT-2841",
    patientName: "Ayesha Rahman",
    doctorSlug: "dr-nadia-rahman",
    gateway: "SSLCommerz",
    method: "bKash",
    amount: 65,
    platformFee: 6.5,
    doctorPayout: 58.5,
    status: "Paid",
    date: "2026-12-18",
  },
  {
    id: "TX-90131",
    txId: "HL-3D7L90F5",
    appointmentId: "APT-2888",
    patientName: "Shahriar Kabir",
    doctorSlug: "dr-nadia-rahman",
    gateway: "Stripe",
    method: "Card",
    amount: 65,
    platformFee: 6.5,
    doctorPayout: 58.5,
    status: "Paid",
    date: "2026-12-17",
  },
  {
    id: "TX-90127",
    txId: "HL-6N4C12G8",
    appointmentId: "APT-2862",
    patientName: "Tasnim Jahan",
    doctorSlug: "dr-tariq-mahmud",
    gateway: "SSLCommerz",
    method: "Nagad",
    amount: 50,
    platformFee: 5,
    doctorPayout: 45,
    status: "Paid",
    date: "2026-12-16",
  },
  {
    id: "TX-90122",
    txId: "HL-8B5Z34K2",
    appointmentId: "APT-2855",
    patientName: "Sadia Afrin",
    doctorSlug: "dr-marcus-chen",
    gateway: "SSLCommerz",
    method: "bKash",
    amount: 80,
    platformFee: 8,
    doctorPayout: 72,
    status: "Paid",
    date: "2026-12-14",
  },
  {
    id: "TX-90120",
    txId: "HL-7Q2M55X1",
    appointmentId: "APT-2853",
    patientName: "Ayesha Rahman",
    doctorSlug: "dr-tariq-mahmud",
    gateway: "Stripe",
    method: "Card",
    amount: 50,
    platformFee: 5,
    doctorPayout: 45,
    status: "Unpaid",
    date: "2026-12-19",
  },
  {
    id: "TX-90119",
    txId: "HL-1P0X66H3",
    appointmentId: "APT-2849",
    patientName: "Mahmudul Hasan",
    doctorSlug: "dr-elena-rostova",
    gateway: "Stripe",
    method: "Card",
    amount: 55,
    platformFee: 5.5,
    doctorPayout: 49.5,
    status: "Failed",
    date: "2026-12-15",
  },
  {
    id: "TX-90061",
    txId: "HL-5T9R08B2",
    appointmentId: "APT-2779",
    patientName: "Meherun Nesa",
    doctorSlug: "dr-elena-rostova",
    gateway: "SSLCommerz",
    method: "Nagad",
    amount: 55,
    platformFee: 5.5,
    doctorPayout: 49.5,
    status: "Paid",
    date: "2026-12-08",
  },
  {
    id: "TX-89931",
    txId: "HL-9W1P73E4",
    appointmentId: "APT-2810",
    patientName: "Ayesha Rahman",
    doctorSlug: "dr-marcus-chen",
    gateway: "SSLCommerz",
    method: "bKash",
    amount: 80,
    platformFee: 0,
    doctorPayout: 0,
    status: "Refunded",
    date: "2026-12-01",
  },
  {
    id: "TX-89893",
    txId: "HL-2V6N41C7",
    appointmentId: "APT-2702",
    patientName: "Ayesha Rahman",
    doctorSlug: "dr-marcus-chen",
    gateway: "SSLCommerz",
    method: "bKash",
    amount: 80,
    platformFee: 8,
    doctorPayout: 72,
    status: "Paid",
    date: "2026-11-19",
  },
]

/** Converts a 12-hour label such as "04:15 PM" into minutes since midnight. */
export function timeLabelToMinutes(label: string): number {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)

  if (!match) return 0

  let hours = Number(match[1]) % 12
  if (match[3].toUpperCase() === "PM") hours += 12

  return hours * 60 + Number(match[2])
}

export function sortScheduleSlots(
  slots: ScheduleSlot[],
  direction: "asc" | "desc" = "asc"
) {
  const sorted = [...slots].sort((a, b) => {
    const left = `${a.date} ${a.start}`
    const right = `${b.date} ${b.start}`
    return direction === "asc"
      ? left.localeCompare(right)
      : right.localeCompare(left)
  })

  return sorted
}

/* -------------------------------------------------------------------------- */
/*  Topbar notifications (per workspace)                                      */
/* -------------------------------------------------------------------------- */

export type DashboardNotification = {
  id: string
  tone: "brand" | "emerald" | "amber" | "terracotta"
  title: string
  detail: string
  time: string
}

export const NOTIFICATIONS: Record<"patient" | "operator" | "admin", DashboardNotification[]> = {
  patient: [
    {
      id: "N-P1",
      tone: "emerald",
      title: "Appointment confirmed",
      detail: "Dr. Nadia Rahman · Thu, 24 Dec at 10:30 AM",
      time: "2 hr ago",
    },
    {
      id: "N-P2",
      tone: "amber",
      title: "Payment pending",
      detail: "Complete $50 for your 29 Dec video visit with Dr. Tariq Mahmud.",
      time: "Yesterday",
    },
    {
      id: "N-P3",
      tone: "brand",
      title: "Consultation notes ready",
      detail: "Dr. Elena Rostova shared notes and a prescription from your 8 Dec visit.",
      time: "8 Dec",
    },
  ],
  operator: [
    {
      id: "N-O1",
      tone: "brand",
      title: "4 patients in today's queue",
      detail: "Ayesha Rahman is in progress. Three patients are waiting.",
      time: "Just now",
    },
    {
      id: "N-O2",
      tone: "emerald",
      title: "Payout scheduled",
      detail: "$1,840.00 will be sent to your bank on Tue, 22 Dec.",
      time: "1 hr ago",
    },
    {
      id: "N-O3",
      tone: "terracotta",
      title: "New 5-star review",
      detail: "“Listened carefully and explained my reports clearly.” — Nusrat Jahan",
      time: "Yesterday",
    },
  ],
  admin: [
    {
      id: "N-A1",
      tone: "amber",
      title: "3 doctor applications pending",
      detail: "Oldest waiting: Dr. Mehjabin Noor, submitted 16 Dec.",
      time: "10 min ago",
    },
    {
      id: "N-A2",
      tone: "emerald",
      title: "Payout batch ready",
      detail: "$9,240.00 across 12 specialists for 22 Dec.",
      time: "1 hr ago",
    },
    {
      id: "N-A3",
      tone: "terracotta",
      title: "Refund recorded",
      detail: "Transaction HL-9W1P73E4 refunded in full ($80.00).",
      time: "4 hr ago",
    },
  ],
}
