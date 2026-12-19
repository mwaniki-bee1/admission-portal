// registration.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, updateDoc, collection, addDoc, increment } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";
import { PART_TIME_CONFIG } from "./fee-catalog.js";

const logoutBtn = document.getElementById('logoutBtn');
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

const modeFullTimeCard = document.getElementById('modeFullTimeCard');
const modePartTimeCard = document.getElementById('modePartTimeCard');
const partTimeDurationBox = document.getElementById('partTimeDurationBox');
const partTimeMonths = document.getElementById('partTimeMonths');
const partTimeFeePreview = document.getElementById('partTimeFeePreview');

const termCards = document.querySelectorAll('#termGrid .term-option-card');
const unitsSelectionBody = document.getElementById('unitsSelectionBody');
const selectedUnitCount = document.getElementById('selectedUnitCount');
const saveRegistrationBtn = document.getElementById('saveRegistrationBtn');
const lastSavedTimestamp = document.getElementById('lastSavedTimestamp');

// Fallback curriculum if Academics Admin hasn't customized Firestore `courses/{programme}` yet
export const DEFAULT_CURRICULUM = {
    "Artisan in Building Technology (KNEC)": [
        { code: "BT-101", title: "Masonry & Concrete Practice", type: "Practical", core: true },
        { code: "BT-102", title: "Building Construction & Drawing", type: "Theory", core: true },
        { code: "GS-101", title: "Trade Calculations & Technical Science", type: "Theory", core: true },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
        { code: "ICT-100", title: "Basic Computer Applications (Elective)", type: "Practical", core: false }
    ],
    "Artisan in Fashion Design and Garment Making (KNEC)": [
        { code: "FD-101", title: "Garment Construction & Pattern Drafting", type: "Practical", core: true },
        { code: "FD-102", title: "Textile Science & Clothing Materials", type: "Theory", core: true },
        { code: "GS-101", title: "Trade Calculations & Sketching", type: "Theory", core: true },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
        { code: "ICT-100", title: "Digital Fashion & Computer Basics (Elective)", type: "Practical", core: false }
    ],
    "Artisan in Electrical Installation (KNEC)": [
        { code: "EI-101", title: "Electrical Installation Practice", type: "Practical", core: true },
        { code: "EI-102", title: "Electrical Principles & Regulations", type: "Theory", core: true },
        { code: "GS-101", title: "Engineering Mathematics & Science", type: "Theory", core: true },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
        { code: "SOL-105", title: "Solar PV System Sizing Basics (Elective)", type: "Practical", core: false }
    ],
    "Artisan in Appropriate Carpentry and Joinery (KNEC)": [
        { code: "CJ-101", title: "Carpentry & Joinery Workshop Practice", type: "Practical", core: true },
        { code: "CJ-102", title: "Timber Technology & Technical Drawing", type: "Theory", core: true },
        { code: "GS-101", title: "Trade Calculations & Science", type: "Theory", core: true },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
        { code: "ICT-100", title: "Basic Computer Applications (Elective)", type: "Practical", core: false }
    ],
    "Trade Test in Electrical Wireman (NITA)": [
        { code: "NITA-EW1", title: "Domestic & Industrial Wiring Practical", type: "Trade Practical", core: true },
        { code: "NITA-EW2", title: "Electrical Wiring Theory & Safety", type: "Trade Theory", core: true },
        { code: "NITA-GS1", title: "Workshop Safety & Entrepreneurship", type: "Theory", core: false }
    ],
    "Trade Test in Motor Vehicle Mechanics (NITA)": [
        { code: "NITA-MVM1", title: "Engine Systems & Transmission Practical", type: "Trade Practical", core: true },
        { code: "NITA-MVM2", title: "Motor Vehicle Technology Theory", type: "Trade Theory", core: true },
        { code: "NITA-GS1", title: "Auto-Electrical Diagnostics Basics", type: "Practical", core: false }
    ],
    "Trade Test in Carpentry and Joinery (NITA)": [
        { code: "NITA-CJ1", title: "Woodwork & Joinery Practical", type: "Trade Practical", core: true },
        { code: "NITA-CJ2", title: "Carpentry Theory & Workshop Safety", type: "Trade Theory", core: true },
        { code: "NITA-GS1", title: "Furniture Finishing & Entrepreneurship", type: "Practical", core: false }
    ],
    "Trade Test in Beauty Therapy (NITA)": [
        { code: "NITA-BT1", title: "Facial, Manicure & Skin Care Practical", type: "Trade Practical", core: true },
        { code: "NITA-BT2", title: "Cosmetology & Salon Hygiene Theory", type: "Trade Theory", core: true },
        { code: "NITA-GS1", title: "Salon Management & Customer Care", type: "Theory", core: false }
    ],
    "Trade Test in Hairdressing (NITA)": [
        { code: "NITA-HD1", title: "Hair Styling, Braiding & Chemical Treatment", type: "Trade Practical", core: true },
        { code: "NITA-HD2", title: "Trichology & Hairdressing Theory", type: "Trade Theory", core: true },
        { code: "NITA-GS1", title: "Salon Management & Customer Care", type: "Theory", core: false }
    ],
    "Trade Test in Electrical Installation (NITA)": [
        { code: "NITA-EI1", title: "Electrical Installation & Testing Practical", type: "Trade Practical", core: true },
        { code: "NITA-EI2", title: "Electrical Installation Theory & IEE Regs", type: "Trade Theory", core: true },
        { code: "NITA-GS1", title: "Solar Installation Basics", type: "Practical", core: false }
    ]
};

let studyMode = "Full-Time";
let selectedTerm = "Term 1";
let currentProgrammeModules = [];

function setStudyMode(mode) {
    studyMode = mode;
    if (modeFullTimeCard) modeFullTimeCard.classList.toggle('active', mode === "Full-Time");
    if (modePartTimeCard) modePartTimeCard.classList.toggle('active', mode === "Part-Time");
    if (partTimeDurationBox) {
        partTimeDurationBox.style.display = mode === "Part-Time" ? "block" : "none";
    }
    // Re-render table so Part-Time trainees can freely pick specific modular skills without forced full-term core locks
    renderUnitsTable(currentProgrammeModules, getCheckedUnitCodes());
}

if (modeFullTimeCard) modeFullTimeCard.addEventListener('click', () => setStudyMode("Full-Time"));
if (modePartTimeCard) modePartTimeCard.addEventListener('click', () => setStudyMode("Part-Time"));

if (partTimeMonths) {
    partTimeMonths.addEventListener('change', () => {
        const total = Number(partTimeMonths.value) * PART_TIME_CONFIG.monthlyRate;
        if (partTimeFeePreview) {
            partTimeFeePreview.textContent = `Billable Tuition: Ksh. ${total.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
        }
    });
}

termCards.forEach(card => {
    card.addEventListener('click', () => {
        termCards.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        selectedTerm = card.dataset.term;
    });
});

function getCheckedUnitCodes() {
    const codes = [];
    document.querySelectorAll('.unit-checkbox:checked').forEach(cb => {
        const mod = currentProgrammeModules[Number(cb.dataset.index)];
        if (mod) codes.push(mod.code);
    });
    return codes;
}

function updateSelectedCount() {
    const checkedBoxes = document.querySelectorAll('.unit-checkbox:checked');
    if (selectedUnitCount) selectedUnitCount.textContent = checkedBoxes.length;
}

function renderUnitsTable(modules, savedUnitCodes = []) {
    if (!unitsSelectionBody) return;
    const hasExisting = savedUnitCodes.length > 0;

    unitsSelectionBody.innerHTML = modules.map((unit, idx) => {
        const isChecked = hasExisting ? savedUnitCodes.includes(unit.code) : unit.core;
        // Part-Time trainees can choose individual skill modules freely; Full-Time trainees must take Core units
        const lockCheckbox = studyMode === "Full-Time" && unit.core;

        const categoryBadge = unit.core
            ? `<span class="kvtc-pill red">Core / Mandatory</span>`
            : `<span class="kvtc-pill gold">Optional / Modular</span>`;

        return `
            <tr>
                <td>
                    <input type="checkbox" class="unit-checkbox" data-index="${idx}"
                        ${isChecked ? 'checked' : ''} ${lockCheckbox ? 'disabled' : ''}>
                </td>
                <td><span class="unit-code-badge">${unit.code}</span></td>
                <td><strong>${unit.title}</strong></td>
                <td>${unit.type}</td>
                <td>${categoryBadge}</td>
            </tr>
        `;
    }).join('');

    document.querySelectorAll('.unit-checkbox').forEach(cb => {
        cb.addEventListener('change', updateSelectedCount);
    });
    updateSelectedCount();
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    try {
        const docSnap = await getDoc(doc(db, "students", user.uid));
        if (!docSnap.exists()) return;

        const student = docSnap.data();
        const programme = student.programme || "Programme Not Set";
        selectedTerm = student.currentStage || "Term 1";
        studyMode = student.studyMode || "Full-Time";

        document.getElementById('regStudentName').textContent = student.fullName || "--";
        document.getElementById('regAdmNo').textContent = student.admissionNumber || "--";
        document.getElementById('regProgramme').textContent = programme;
        document.getElementById('regCurrentStage').textContent =
            studyMode === "Part-Time" ? `Part-Time (${student.partTimeMonths || 1} Mo)` : selectedTerm;

        const examBodyTag = document.getElementById('examBodyTag');
        if (examBodyTag) {
            examBodyTag.textContent = programme.includes("(NITA)") ? "NITA Trade Test" : "KNEC Artisan";
        }

        const statusBadge = document.getElementById('regStatusBadge');
        if (student.registeredUnits && student.registeredUnits.length > 0) {
            statusBadge.textContent = `✓ Registered (${student.registeredUnits.length} Units)`;
            statusBadge.className = "kvtc-pill green";
        } else {
            statusBadge.textContent = "Registration Pending";
            statusBadge.className = "kvtc-pill gold";
        }

        // 1. Check Firestore `courses/{programme}` FIRST (Admin-moderated curriculum)
        const courseDocRef = doc(db, "courses", programme);
        const courseSnap = await getDoc(courseDocRef);

        if (courseSnap.exists() && Array.isArray(courseSnap.data().units) && courseSnap.data().units.length > 0) {
            currentProgrammeModules = courseSnap.data().units;
        } else {
            currentProgrammeModules = DEFAULT_CURRICULUM[programme] || [
                { code: "TRD-101", title: "Core Trade Practice", type: "Practical", core: true },
                { code: "TRD-102", title: "Core Trade Theory", type: "Theory", core: true }
            ];
        }

        // Restore UI state
        if (partTimeMonths && student.partTimeMonths) {
            partTimeMonths.value = String(student.partTimeMonths);
            partTimeMonths.dispatchEvent(new Event('change'));
        }
        termCards.forEach(card => card.classList.toggle('active', card.dataset.term === selectedTerm));

        const savedCodes = (student.registeredUnits || []).map(u => u.code);
        setStudyMode(studyMode);
        renderUnitsTable(currentProgrammeModules, savedCodes);

    } catch (error) {
        console.error("Error loading registration data:", error);
    }
});

// Confirm & Save Registration
if (saveRegistrationBtn) {
    saveRegistrationBtn.addEventListener('click', async () => {
        const user = auth.currentUser;
        if (!user) return;

        const selectedUnits = [];
        document.querySelectorAll('.unit-checkbox:checked').forEach(cb => {
            const mod = currentProgrammeModules[Number(cb.dataset.index)];
            if (mod) selectedUnits.push({ code: mod.code, title: mod.title, type: mod.type });
        });

        if (selectedUnits.length === 0) {
            alert("Please select at least one module to register.");
            return;
        }

        const originalText = saveRegistrationBtn.textContent;
        saveRegistrationBtn.textContent = "Saving Registration...";
        saveRegistrationBtn.disabled = true;

        try {
            const nowIso = new Date().toISOString();
            const months = studyMode === "Part-Time" ? Number(partTimeMonths.value) : 0;
            const stageLabel = studyMode === "Part-Time" ? `Part-Time (${months} Mo)` : selectedTerm;

            const updates = {
                studyMode,
                currentStage: stageLabel,
                registeredUnits: selectedUnits,
                lastRegisteredAt: nowIso
            };
            if (studyMode === "Part-Time") {
                updates.partTimeMonths = months;
            }

            await updateDoc(doc(db, "students", user.uid), updates);

            // If registering as Part-Time, ask if they want to post the monthly Ksh. 1,500 invoice now
            if (studyMode === "Part-Time") {
                const monthlyBill = months * PART_TIME_CONFIG.monthlyRate;
                const postBill = confirm(
                    `Part-Time registration saved for ${months} month(s) (Ksh. ${monthlyBill.toLocaleString()}).\n\n` +
                    `Click OK to post this Ksh. ${monthlyBill.toLocaleString()} Part-Time Tuition invoice to your ledger now.`
                );
                if (postBill) {
                    await addDoc(collection(db, "students", user.uid, "transactions"), {
                        date: nowIso,
                        reference: `PT-${Date.now().toString().slice(-6)}`,
                        description: `Part-Time Practical Classes (${months} Month${months > 1 ? 's' : ''} @ Ksh. 1,500)`,
                        category: "Tuition",
                        type: "DEBIT",
                        amount: monthlyBill,
                        status: "Billed"
                    });
                    await updateDoc(doc(db, "students", user.uid), {
                        totalBilled: increment(monthlyBill)
                    });
                }
            }

            document.getElementById('regCurrentStage').textContent = stageLabel;
            const statusBadge = document.getElementById('regStatusBadge');
            statusBadge.textContent = `✓ Registered (${selectedUnits.length} Units)`;
            statusBadge.className = "kvtc-pill green";
            if (lastSavedTimestamp) lastSavedTimestamp.textContent = `Last confirmed just now (${stageLabel})`;

            alert(`Registration confirmed for ${stageLabel} with ${selectedUnits.length} unit(s)!`);
        } catch (error) {
            console.error("Registration save error:", error);
            alert("Failed to save registration: " + error.message);
        } finally {
            saveRegistrationBtn.textContent = originalText;
            saveRegistrationBtn.disabled = false;
        }
    });
}

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));