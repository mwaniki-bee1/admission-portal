// proforma.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";
import { COURSE_FEES, STATUTORY_FEES, EXTRA_CHARGES, calculateTermFee } from "./fee-catalog.js";

const logoutBtn = document.getElementById('logoutBtn');
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

const termSelect = document.getElementById('termSelect');
const includeHostelCheck = document.getElementById('includeHostelCheck');
let studentData = null;

function renderProforma() {
    if (!studentData) return;

    const programme = studentData.programme && studentData.programme !== "PENDING"
        ? studentData.programme
        : Object.keys(COURSE_FEES)[0];

    const selectedTerm = termSelect ? termSelect.value : "Term 1 (New Intake)";
    const isTerm1 = selectedTerm.includes("Term 1");
    const includeHostel = includeHostelCheck ? includeHostelCheck.checked : false;

    const termDisplay = document.getElementById('proformaTermDisplay');
    if (termDisplay) termDisplay.textContent = `2026/2027 - ${selectedTerm}`;

    const tbody = document.getElementById('proformaTableBody');
    if (!tbody) return;

    let items = [];
    if (isTerm1) {
        // Term 1 includes course tuition + workshop + all statutory/one-off intake fees
        items = [...calculateTermFee(programme).items];
    } else {
        // Continuing terms omit one-off Registration & Student ID and Caution Money
        const course = COURSE_FEES[programme] || { tuition: 15000, workshop: 3000 };
        const recurringStatutory = STATUTORY_FEES.filter(
            item => !item.name.toLowerCase().includes("registration & student id") &&
                    !item.name.toLowerCase().includes("caution")
        );
        items = [
            { name: "Tuition Fee", amount: course.tuition },
            { name: "Workshop & Practical Materials", amount: course.workshop },
            ...recurringStatutory
        ];
    }

    if (includeHostel) {
        items.push({
            name: "Hostel Accommodation (Per Term)",
            amount: EXTRA_CHARGES["Hostel Accommodation (Per Term)"] || 6500
        });
    }

    const total = items.reduce((sum, item) => sum + item.amount, 0);

    tbody.innerHTML = items.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${item.name}</td>
            <td class="align-right">${item.amount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
        </tr>
    `).join('') + `
        <tr class="total-row">
            <td colspan="2" class="align-right"><strong>TOTAL EXPECTED FEES:</strong></td>
            <td class="align-right"><strong>Ksh. ${total.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
        </tr>
    `;
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    const docSnap = await getDoc(doc(db, "students", user.uid));
    if (!docSnap.exists()) return;

    studentData = docSnap.data();

    document.getElementById('proformaName').textContent = studentData.fullName || "--";
    document.getElementById('proformaAdmNo').textContent = studentData.admissionNumber || "--";
    document.getElementById('proformaProgramme').textContent = studentData.programme || "--";
    document.getElementById('proformaDate').textContent = new Date().toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
    const cleanAdm = (studentData.admissionNumber || "000").replace(/\//g, '');
    document.getElementById('proformaRef').textContent = `PRF-${new Date().getFullYear()}-${cleanAdm}`;

    renderProforma();
});

if (termSelect) termSelect.addEventListener('change', renderProforma);
if (includeHostelCheck) includeHostelCheck.addEventListener('change', renderProforma);
if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));