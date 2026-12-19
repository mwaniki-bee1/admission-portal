// exam-card.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

// DOM Elements
const loadingCard = document.getElementById('loadingCard');
const feeLockBanner = document.getElementById('feeLockBanner');
const examActionBar = document.getElementById('examActionBar');
const examCardContainer = document.getElementById('examCardContainer');
const printExamCardBtn = document.getElementById('printExamCardBtn');
const logoutBtn = document.getElementById('logoutBtn');

// Mobile Menu Toggle
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

// Default Exam Units mapped to Kangaru VTC Courses
const PROGRAMME_EXAM_UNITS = {
    "Artisan in Building Technology (KNEC)": [
        { code: "BT-101", title: "Masonry & Concrete Practice", type: "Practical" },
        { code: "BT-102", title: "Building Construction & Drawing", type: "Theory" },
        { code: "GS-101", title: "Trade Calculations & Technical Science", type: "Theory" },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory" }
    ],
    "Artisan in Fashion Design and Garment Making (KNEC)": [
        { code: "FD-101", title: "Garment Construction & Pattern Drafting", type: "Practical" },
        { code: "FD-102", title: "Textile Science & Clothing Materials", type: "Theory" },
        { code: "GS-101", title: "Trade Calculations & Sketching", type: "Theory" },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory" }
    ],
    "Artisan in Electrical Installation (KNEC)": [
        { code: "EI-101", title: "Electrical Installation Practice", type: "Practical" },
        { code: "EI-102", title: "Electrical Principles & Regulations", type: "Theory" },
        { code: "GS-101", title: "Engineering Mathematics & Science", type: "Theory" },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory" }
    ],
    "Artisan in Appropriate Carpentry and Joinery (KNEC)": [
        { code: "CJ-101", title: "Carpentry & Joinery Workshop Practice", type: "Practical" },
        { code: "CJ-102", title: "Timber Technology & Technical Drawing", type: "Theory" },
        { code: "GS-101", title: "Trade Calculations & Science", type: "Theory" },
        { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory" }
    ],
    "Trade Test in Electrical Wireman (NITA)": [
        { code: "NITA-EW1", title: "Domestic & Industrial Wiring Practical", type: "Trade Practical" },
        { code: "NITA-EW2", title: "Electrical Wiring Theory & Safety", type: "Trade Theory" }
    ],
    "Trade Test in Motor Vehicle Mechanics (NITA)": [
        { code: "NITA-MVM1", title: "Engine Systems & Transmission Practical", type: "Trade Practical" },
        { code: "NITA-MVM2", title: "Motor Vehicle Technology Theory", type: "Trade Theory" }
    ],
    "Trade Test in Carpentry and Joinery (NITA)": [
        { code: "NITA-CJ1", title: "Woodwork & Joinery Practical", type: "Trade Practical" },
        { code: "NITA-CJ2", title: "Carpentry Theory & Workshop Safety", type: "Trade Theory" }
    ],
    "Trade Test in Beauty Therapy (NITA)": [
        { code: "NITA-BT1", title: "Facial, Manicure & Skin Care Practical", type: "Trade Practical" },
        { code: "NITA-BT2", title: "Cosmetology & Salon Hygiene Theory", type: "Trade Theory" }
    ],
    "Trade Test in Hairdressing (NITA)": [
        { code: "NITA-HD1", title: "Hair Styling, Braiding & Chemical Treatment", type: "Trade Practical" },
        { code: "NITA-HD2", title: "Trichology & Hairdressing Theory", type: "Trade Theory" }
    ],
    "Trade Test in Electrical Installation (NITA)": [
        { code: "NITA-EI1", title: "Electrical Installation & Testing Practical", type: "Trade Practical" },
        { code: "NITA-EI2", title: "Electrical Installation Theory & IEE Regs", type: "Trade Theory" }
    ]
};

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    try {
        const docSnap = await getDoc(doc(db, "students", user.uid));
        if (loadingCard) loadingCard.style.display = "none";

        if (!docSnap.exists()) {
            alert("Student record not found.");
            return;
        }

        const student = docSnap.data();
        const billed = Number(student.totalBilled) || 0;
        const paid = Number(student.totalPaid) || 0;
        const balance = billed - paid;

        // Check if student still needs to select a programme (e.g. Google Sign-Up)
        if (!student.programme || student.programme === "PENDING") {
            feeLockBanner.style.display = "block";
            feeLockBanner.innerHTML = `
                <div class="neu-card" style="text-align: center; border-left: 5px solid #6366f1;">
                    <h3 style="color: #3d4468; margin-bottom: 10px;">⚠️ Programme Registration Incomplete</h3>
                    <p style="margin-bottom: 20px;">Please update your programme details before generating an Examination Card.</p>
                    <a href="dashboard.html" class="action-btn verify-btn" style="display: inline-block; padding: 12px 24px;">Return to Dashboard</a>
                </div>
            `;
            return;
        }

        // GATE CHECK: Lock if balance > 0
        if (balance > 0) {
            examCardContainer.style.display = "none";
            examActionBar.style.display = "none";
            feeLockBanner.style.display = "block";

            feeLockBanner.innerHTML = `
                <div class="neu-card" style="text-align: center; border-left: 5px solid #b91c1c; padding: 40px 25px;">
                    <h2 style="color: #b91c1c; margin-bottom: 12px;">🔒 Examination Card Locked — Fee Arrears Detected</h2>
                    <p style="font-size: 16px; margin-bottom: 8px;">
                        You currently have an outstanding fee balance of 
                        <strong style="color: #b91c1c;">Ksh. ${balance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong>.
                    </p>
                    <p style="color: #565d7b; margin-bottom: 25px;">
                        Per Kangaru VTC examination regulations, candidates must clear 100% of their billed fees before downloading or printing an Exam Card.
                    </p>
                    <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap;">
                        <a href="fee-payment.html" class="action-btn mpesa-btn" style="padding: 12px 28px;">Pay Balance via M-Pesa</a>
                        <a href="fee-statement.html" class="logout-btn" style="color: #3d4468; padding: 12px 24px;">View Fee Statement</a>
                    </div>
                </div>
            `;
            return;
        }

        // UNLOCKED: Balance is <= 0
        feeLockBanner.style.display = "none";
        examActionBar.style.display = "flex";
        examCardContainer.style.display = "block";

        // Populate Candidate Information
        document.getElementById('examStudentName').textContent = student.fullName || "--";
        document.getElementById('examAdmNo').textContent = student.admissionNumber || "--";
        document.getElementById('examIdNo').textContent = student.idNumber || "Not Provided";
        document.getElementById('examProgramme').textContent = student.programme;
        document.getElementById('examStage').textContent = student.currentStage || "Term 1";
        document.getElementById('examIssuedDate').textContent = new Date().toLocaleDateString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric'
        });

        // Detect Exam Body (KNEC vs NITA) from programme name
        const examBodyBadge = document.getElementById('examBodyBadge');
        if (examBodyBadge) {
            examBodyBadge.textContent = student.programme.includes("(NITA)") ? "NITA Trade Test" : "KNEC Artisan";
        }

        // Populate Passport Photo (Base64 or Dynamic Initials)
        const photoEl = document.getElementById('examStudentPhoto');
        if (photoEl) {
            if (student.profilePicBase64) {
                photoEl.src = student.profilePicBase64;
            } else if (student.fullName) {
                const encoded = encodeURIComponent(student.fullName);
                photoEl.src = `https://ui-avatars.com/api/?name=${encoded}&background=bec3cf&color=3d4468`;
            }
        }

        // Populate Registered Units Table
        const unitsBody = document.getElementById('examUnitsTableBody');
        const units = student.registeredUnits || PROGRAMME_EXAM_UNITS[student.programme] || [
            { code: "TRD-101", title: "Core Trade Practice", type: "Practical" },
            { code: "TRD-102", title: "Core Trade Theory", type: "Theory" }
        ];

        unitsBody.innerHTML = units.map(unit => `
            <tr>
                <td><strong>${unit.code}</strong></td>
                <td>${unit.title}</td>
                <td>${unit.type}</td>
                <td style="color: #94a3b8;">________________</td>
            </tr>
        `).join('');

        // Wire up Print Button
        if (printExamCardBtn) {
            printExamCardBtn.addEventListener('click', () => window.print());
        }

    } catch (error) {
        console.error("Error verifying exam card status:", error);
        if (loadingCard) loadingCard.innerHTML = `<p style="color: #b91c1c;">Failed to load examination card. Please refresh the page.</p>`;
    }
});

// Logout Handler
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await signOut(auth);
    });
}