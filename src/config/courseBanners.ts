export const VTC_ENTRANCE_IMAGE = "/assets/aistudio/vtc_entrance_c870d4ae.jpg";
export const VTC_LOGO_IMAGE = "/assets/aistudio/vtc_logo_24421208.png";

export interface CourseBannerConfig {
  id: string;
  badge: string;
  department: string;
  image: string;
  alt: string;
  workshopLab: string;
  attachmentTrack: string;
}

/**
 * Easy-to-swap mapping of department/course workshop images used across
 * the Student Dashboard Hero Welcome Banner and "My Program & Practical Training" card.
 */
export const courseBannerMap: Record<string, CourseBannerConfig> = {
  ict: {
    id: "ict",
    badge: "ICT",
    department: "Department of ICT & Computer Studies",
    image: "/assets/aistudio/carousel-1_bcbb9733.jpg",
    alt: "Students practicing in the Kangaru VTC ICT computer laboratory",
    workshopLab: "ICT & Computer Applications Lab",
    attachmentTrack: "IT Support & Digital Services",
  },
  cosmetology: {
    id: "cosmetology",
    badge: "Cosmetology",
    department: "Department of Cosmetology",
    image: "/assets/aistudio/cosmetology_be3ba303.jpg",
    alt: "Cosmetology trainees practicing hairdressing and beauty therapy",
    workshopLab: "Hair Dressing & Beauty Therapy Salon",
    attachmentTrack: "Beauty Salons & Wellness Studios",
  },
  electrical: {
    id: "electrical",
    badge: "Electrical",
    department: "Department of Electrical Engineering",
    image: "/assets/aistudio/electrical_2b55f24d.jpg",
    alt: "Electrical installation trainees wiring a training board",
    workshopLab: "Electrical Wiring & Solar PV Workshop",
    attachmentTrack: "Power & Electrical Contracting",
  },
  motor_vehicle: {
    id: "motor_vehicle",
    badge: "Motor Vehicle",
    department: "Department of Motor Vehicle Technology",
    image: "/assets/aistudio/motor_vehicle_adaefa10.jpg",
    alt: "Automotive trainees inspecting a vehicle engine in the workshop",
    workshopLab: "Automotive & Engine Diagnostics Bay",
    attachmentTrack: "Garages & Fleet Service Centres",
  },
  plumbing: {
    id: "plumbing",
    badge: "Plumbing/PPF",
    department: "Department of Building & Civil Engineering",
    image: "/assets/aistudio/plumbing_e16153ec.jpg",
    alt: "Plumbing and pipe fitting trainees working on water pump piping",
    workshopLab: "Plumbing & Pipe Fitting (PPF) Yard",
    attachmentTrack: "Water & Building Services Firms",
  },
  masonry: {
    id: "masonry",
    badge: "Masonry",
    department: "Department of Building & Civil Engineering",
    image: "/assets/aistudio/masonry_f782978f.jpg",
    alt: "Masonry trainee practicing bricklaying in the construction workshop",
    workshopLab: "Masonry & Concrete Practice Yard",
    attachmentTrack: "Civil & Construction Contractors",
  },
  fashion: {
    id: "fashion",
    badge: "Fashion Design",
    department: "Department of Fashion Design",
    image: "/assets/aistudio/garmet_making_8676b430.jpg",
    alt: "Fashion design trainee sewing garments on a machine",
    workshopLab: "Garment Making & Tailoring Studio",
    attachmentTrack: "Apparel & Tailoring Workshops",
  },
  default: {
    id: "default",
    badge: "TVET",
    department: "Kangaru Vocational Training Centre",
    image: VTC_ENTRANCE_IMAGE,
    alt: "Kangaru Vocational Training Centre campus entrance",
    workshopLab: "Main Technical Training Workshops",
    attachmentTrack: "Guaranteed Industry Placement",
  },
};

export function resolveCourseBanner(programme?: string): CourseBannerConfig {
  const name = (programme || "").toLowerCase();
  if (!name || name === "pending") return courseBannerMap.default;

  if (name.includes("ict") || name.includes("computer") || name.includes("information")) {
    return courseBannerMap.ict;
  }
  if (
    name.includes("cosmetology") ||
    name.includes("hair") ||
    name.includes("beauty") ||
    name.includes("salon")
  ) {
    return courseBannerMap.cosmetology;
  }
  if (name.includes("electrical") || name.includes("wireman") || name.includes("solar")) {
    return courseBannerMap.electrical;
  }
  if (
    name.includes("motor") ||
    name.includes("vehicle") ||
    name.includes("automotive") ||
    name.includes("mechanic")
  ) {
    return courseBannerMap.motor_vehicle;
  }
  if (name.includes("plumbing") || name.includes("ppf") || name.includes("pipe")) {
    return courseBannerMap.plumbing;
  }
  if (name.includes("masonry") || name.includes("building") || name.includes("concrete")) {
    return courseBannerMap.masonry;
  }
  if (
    name.includes("fashion") ||
    name.includes("garment") ||
    name.includes("tailor") ||
    name.includes("dressmaking")
  ) {
    return courseBannerMap.fashion;
  }
  return courseBannerMap.default;
}
