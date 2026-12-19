// consolidated-fee-report.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, collection, query, orderBy, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

const logoutBtn = document.getElementById('logoutBtn');
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

function getAcademicYear(dateIso) {
    const d = new Date(dateIso);
    const year = d.getFullYear();
    // Kenyan VTC academic year starts around September (month index 8)
    return d.getMonth() >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
}

function extractTermLabel(tx, fallbackStage) {
    const desc = (tx.description || "").toLowerCase();
    if (desc.includes("term 1")) return "Term 1";
    if (desc.includes("term 2")) return "Term 2";
    if (desc.includes("term 3")) return "Term 3";
    return fallbackStage || "Term 1";
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    const studentSnap = await getDoc(doc(db, "students", user.uid));
    if (!studentSnap.exists()) return;

    const student = studentSnap.data();
    const currentStage = student.currentStage || "Term 1";

    document.getElementById('reportStudentName').textContent = student.fullName || "--";
    document.getElementById('reportAdmNo').textContent = student.admissionNumber || "--";
    document.getElementById('reportProgramme').textContent = student.programme || "--";
    document.getElementById('reportCurrentStage').textContent = currentStage;
    document.getElementById('reportGeneratedDate').textContent = new Date().toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
    });

    const q = query(collection(db, "students", user.uid, "transactions"), orderBy("date", "asc"));
    const txSnap = await getDocs(q);

    // Group transactions by Academic Year + Term
    const periodMap = new Map();

    txSnap.forEach((docItem) => {
        const tx = docItem.data();
        if (tx.status === "Failed" || tx.status === "Pending Confirmation") return;

        const acadYear = tx.academicYear || getAcademicYear(tx.date);
        const term = tx.term || extractTermLabel(tx, currentStage);
        const key = `${acadYear}__${term}`;

        if (!periodMap.has(key)) {
            periodMap.set(key, { acadYear, term, billed: 0, paid: 0 });
        }

        const entry = periodMap.get(key);
        const amt = Number(tx.amount) || 0;
        if (tx.type === "DEBIT") {
            entry.billed += amt;
        } else if (tx.type === "CREDIT") {
            entry.paid += amt;
        }
    });

    const tbody = document.getElementById('consolidatedTableBody');
    if (!tbody) return;

    if (periodMap.size === 0) {
        // Fallback to student's profile summary if no subcollection entries exist yet
        const billed = Number(student.totalBilled) || 0;
        const paid = Number(student.totalPaid) || 0;
        const bal = billed - paid;
        const acadYear = getAcademicYear(student.createdAt || new Date().toISOString());

        tbody.innerHTML = `
            <tr class="highlight-row">
                <td><strong>${acadYear}</strong></td>
                <td>${currentStage}</td>
                <td class="align-right">${billed.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
                <td class="align-right">${paid.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
                <td class="align-right ${bal <= 0 ? 'success-text' : ''}">
                    ${bal < 0 ? `${bal.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (CR)` : bal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                </td>
            </tr>
            <tr class="total-row grand-total">
                <td colspan="2" class="align-right"><strong>CUMULATIVE TOTALS:</strong></td>
                <td class="align-right"><strong>${billed.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
                <td class="align-right"><strong>${paid.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
                <td class="align-right balance-credit"><strong>${bal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
            </tr>
        `;
        return;
    }

    let cumulativeBilled = 0;
    let cumulativePaid = 0;
    let runningBalance = 0;
    const entries = Array.from(periodMap.values());

    const rowsHtml = entries.map((item, idx) => {
        cumulativeBilled += item.billed;
        cumulativePaid += item.paid;
        runningBalance += (item.billed - item.paid);

        const isLast = idx === entries.length - 1;
        const balFormatted = runningBalance < 0
            ? `${runningBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (CR)`
            : runningBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 });

        return `
            <tr class="${isLast ? 'highlight-row' : ''}">
                <td><strong>${item.acadYear}</strong></td>
                <td>${item.term}</td>
                <td class="align-right">${item.billed.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
                <td class="align-right">${item.paid.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
                <td class="align-right ${runningBalance <= 0 ? 'success-text' : ''}">${balFormatted}</td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rowsHtml + `
        <tr class="total-row grand-total">
            <td colspan="2" class="align-right"><strong>CUMULATIVE TOTALS:</strong></td>
            <td class="align-right"><strong>${cumulativeBilled.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
            <td class="align-right"><strong>${cumulativePaid.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
            <td class="align-right balance-credit"><strong>${runningBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong></td>
        </tr>
    `;
});

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));