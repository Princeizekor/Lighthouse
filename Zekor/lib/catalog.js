export const KIND_LABELS = {
  service: "Services",
  job: "Jobs",
  product: "Products",
  business: "Business",
  investment: "Investment",
};

export const ROLE_LABELS = {
  customer: "Customer",
  provider: "Service provider",
  job_seeker: "Job seeker",
  employer: "Employer",
  seller: "Seller",
  investor: "Investor",
  business: "Business owner",
};

export const ID_TYPE_LABELS = {
  national_id: "National ID",
  passport: "Passport",
  drivers_license: "Driver's licence",
  voters_card: "Voter's card",
};

export const CATEGORIES = [
  { kind: "service", label: "Local services", description: "Hire screened professionals near you" },
  { kind: "job", label: "Jobs", description: "Find practical roles from real employers" },
  { kind: "product", label: "Made and sold", description: "Shop directly from trusted sellers" },
  { kind: "business", label: "Business", description: "Meet partners and discover opportunities" },
  { kind: "investment", label: "Investment", description: "Start qualified, due-diligence-led conversations" },
];

export function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function initials(name = "Zekor member") {
  return (name.trim() || "Zekor member")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
