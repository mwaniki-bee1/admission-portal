// fee-catalog.js
export const STATUTORY_FEES = [
    { name: "Registration & Student ID", amount: 1500 },
    { name: "Caution Money (Refundable)", amount: 1000 },
    { name: "Activity & Student Council", amount: 1000 },
    { name: "Medical & Insurance Levy", amount: 1000 },
    { name: "KNEC / NITA Exam Registration", amount: 2500 }
];

// Course-specific Tuition & Workshop/Materials Fees per Term (in KES)
export const COURSE_FEES = {
    // Artisan Courses (KNEC)
    "Artisan in Building Technology (KNEC)": { tuition: 16500, workshop: 3500 },
    "Artisan in Fashion Design and Garment Making (KNEC)": { tuition: 15500, workshop: 3000 },
    "Artisan in Electrical Installation (KNEC)": { tuition: 17500, workshop: 4000 },
    "Artisan in Appropriate Carpentry and Joinery (KNEC)": { tuition: 16000, workshop: 3500 },

    // Trade Test Courses (NITA)
    "Trade Test in Electrical Wireman (NITA)": { tuition: 14500, workshop: 3500 },
    "Trade Test in Motor Vehicle Mechanics (NITA)": { tuition: 16000, workshop: 4500 },
    "Trade Test in Carpentry and Joinery (NITA)": { tuition: 14000, workshop: 3000 },
    "Trade Test in Beauty Therapy (NITA)": { tuition: 14500, workshop: 4000 },
    "Trade Test in Hairdressing (NITA)": { tuition: 14000, workshop: 3500 },
    "Trade Test in Electrical Installation (NITA)": { tuition: 15000, workshop: 3500 }
};

export const EXTRA_CHARGES = {
    "Hostel Accommodation (Per Term)": 6500,
    "Supplementary / Retake Exam Fee": 1500,
    "Replacement Student ID": 500
};

export function calculateTermFee(programmeName) {
    const course = COURSE_FEES[programmeName] || { tuition: 15000, workshop: 3000 };
    const statutoryTotal = STATUTORY_FEES.reduce((sum, item) => sum + item.amount, 0);
    return {
        items: [
            { name: "Tuition Fee", amount: course.tuition },
            { name: "Workshop & Practical Materials", amount: course.workshop },
            ...STATUTORY_FEES
        ],
        total: course.tuition + course.workshop + statutoryTotal
    };
}
// Add to fee-catalog.js
export const PART_TIME_CONFIG = {
    monthlyRate: 1500, // Per Kangaru VTC poster: Part-time classes at Ksh. 1,500/month
    registrationFee: 500
};

export function calculatePartTimeFee(months = 1, includeReg = false) {
    const numMonths = Math.max(1, Math.min(6, Number(months) || 1));
    const tuitionTotal = PART_TIME_CONFIG.monthlyRate * numMonths;
    const items = [
        { name: `Part-Time Practical Classes (${numMonths} Month${numMonths > 1 ? 's' : ''} @ Ksh. 1,500)`, amount: tuitionTotal }
    ];
    if (includeReg) {
        items.push({ name: "Short-Course / Part-Time Registration", amount: PART_TIME_CONFIG.registrationFee });
    }
    return {
        items,
        total: items.reduce((sum, i) => sum + i.amount, 0)
    };
}