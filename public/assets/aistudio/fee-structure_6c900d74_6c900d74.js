// fee-structure.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";
import { COURSE_FEES, STATUTORY_FEES, EXTRA_CHARGES } from "./fee-catalog.js";

const logoutBtn = document.getElementById('logoutBtn');
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

const programmeSelect = document.getElementById('programmeSelect');

function fmt(num) {
    return num > 0 ? num.toLocaleString('en-KE', { minimumFractionDigits: 2 }) : "-";
}

function renderFeeStructure(programmeName) {
    const course = COURSE_FEES[programmeName] || { tuition: 12000, workshop: 3000 };

    document.getElementById('structureProgrammeTitle').textContent = programmeName;
    const examBodyEl = document.getElementById('structureExamBody');
    if (examBodyEl) {
        examBodyEl.textContent = programmeName.includes("(NITA)")
            ? "National Industrial Training Authority (NITA) Trade Test — 2026/2027 Intake"
            : "Kenya National Examinations Council (KNEC) Artisan — 2026/2027 Intake";
    }

    // Build rows across Term 1, Term 2, Term 3
    // Build rows across Term 1, Term 2, Term 3 from the STATUTORY_FEES array
    const statutoryRows = STATUTORY_FEES.map(({ name, amount }) => {
        const isOneOff = name.toLowerCase().includes("registration & student id") ||
                         name.toLowerCase().includes("caution");
        const t1 = amount;
        const t2 = isOneOff ? 0 : amount;
        const t3 = isOneOff ? 0 : amount;
        const annual = t1 + t2 + t3;

        return { section: "A", name, t1, t2, t3, annual };
    });

    const coreRows = [
        {
            section: "B",
            name: "Tuition Fee",
            t1: course.tuition,
            t2: course.tuition,
            t3: course.tuition,
            annual: course.tuition * 3
        },
        {
            section: "B",
            name: "Workshop & Practical Training Materials",
            t1: course.workshop,
            t2: course.workshop,
            t3: course.workshop,
            annual: course.workshop * 3
        }
    ];

    const allCompulsory = [...statutoryRows, ...coreRows];
    const totalT1 = allCompulsory.reduce((s, r) => s + r.t1, 0);
    const totalT2 = allCompulsory.reduce((s, r) => s + r.t2, 0);
    const totalT3 = allCompulsory.reduce((s, r) => s + r.t3, 0);
    const totalYear = totalT1 + totalT2 + totalT3;

    const tbody = document.getElementById('feeStructureTableBody');
    if (!tbody) return;

    tbody.innerHTML = `
        <tr class="table-section-header">
            <td colspan="5"><strong>A. Statutory &amp; Institutional Levies</strong></td>
        </tr>
        ${statutoryRows.map(r => `
            <tr>
                <td>${r.name}</td>
                <td class="align-right">${fmt(r.t1)}</td>
                <td class="align-right">${fmt(r.t2)}</td>
                <td class="align-right">${fmt(r.t3)}</td>
                <td class="align-right">${fmt(r.annual)}</td>
            </tr>
        `).join('')}

        <tr class="table-section-header">
            <td colspan="5"><strong>B. Tuition &amp; Workshop Charges</strong></td>
        </tr>
        ${coreRows.map(r => `
            <tr>
                <td>${r.name}</td>
                <td class="align-right">${fmt(r.t1)}</td>
                <td class="align-right">${fmt(r.t2)}</td>
                <td class="align-right">${fmt(r.t3)}</td>
                <td class="align-right">${fmt(r.annual)}</td>
            </tr>
        `).join('')}

        <tr class="total-row grand-total">
            <td><strong>TOTAL COMPULSORY FEES:</strong></td>
            <td class="align-right"><strong>${fmt(totalT1)}</strong></td>
            <td class="align-right"><strong>${fmt(totalT2)}</strong></td>
            <td class="align-right"><strong>${fmt(totalT3)}</strong></td>
            <td class="align-right balance-credit"><strong>${fmt(totalYear)}</strong></td>
        </tr>

        <tr class="table-section-header">
            <td colspan="5"><strong>C. Optional &amp; Conditional Charges (Billed Only When Applicable)</strong></td>
        </tr>
        ${Object.entries(EXTRA_CHARGES).map(([name, amt]) => `
            <tr>
                <td>${name}</td>
                <td class="align-right">${fmt(amt)}</td>
                <td class="align-right">-</td>
                <td class="align-right">-</td>
                <td class="align-right">As Applicable</td>
            </tr>
        `).join('')}
    `;
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    const docSnap = await getDoc(doc(db, "students", user.uid));
    const courses = Object.keys(COURSE_FEES);
    const defaultCourse = (docSnap.exists() && COURSE_FEES[docSnap.data().programme])
        ? docSnap.data().programme
        : courses[0];

    if (programmeSelect) {
        programmeSelect.innerHTML = courses.map(c =>
            `<option value="${c}" ${c === defaultCourse ? 'selected' : ''}>${c}</option>`
        ).join('');
        programmeSelect.addEventListener('change', (e) => renderFeeStructure(e.target.value));
    }

    renderFeeStructure(defaultCourse);
});

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));