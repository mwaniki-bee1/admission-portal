// fee-statement.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, collection, query, orderBy, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

const logoutBtn = document.getElementById('logoutBtn');
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

const filterForm = document.getElementById('statementFilterForm');
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const resetFilterBtn = document.getElementById('resetFilterBtn');

let allTransactions = [];

function renderLedger(startDateStr = "", endDateStr = "") {
    const tbody = document.getElementById('statementTableBody');
    if (!tbody) return;

    const startMs = startDateStr ? new Date(startDateStr + "T00:00:00").getTime() : null;
    const endMs = endDateStr ? new Date(endDateStr + "T23:59:59").getTime() : null;

    let runningBalance = 0;
    let totalDebits = 0;
    let totalCredits = 0;
    let rowsHtml = `
        <tr class="highlight-row">
            <td>--</td>
            <td>B/F</td>
            <td><strong>Balance Brought Forward</strong></td>
            <td class="align-right">-</td>
            <td class="align-right">-</td>
            <td class="align-right"><strong>0.00</strong></td>
        </tr>
    `;

    allTransactions.forEach((tx) => {
        if (tx.status === "Failed" || tx.status === "Pending Confirmation") return;

        const txMs = new Date(tx.date).getTime();
        const amt = Number(tx.amount) || 0;
        const isDebit = tx.type === "DEBIT";

        // Always update cumulative running balance accurately
        if (isDebit) {
            runningBalance += amt;
            totalDebits += amt;
        } else {
            runningBalance -= amt;
            totalCredits += amt;
        }

        // Apply date filter to displayed rows if selected
        if ((startMs && txMs < startMs) || (endMs && txMs > endMs)) return;

        const dateFormatted = new Date(tx.date).toLocaleDateString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric'
        });

        rowsHtml += `
            <tr>
                <td>${dateFormatted}</td>
                <td><strong>${tx.reference}</strong></td>
                <td>${tx.description}</td>
                <td class="align-right">${isDebit ? amt.toLocaleString('en-KE', { minimumFractionDigits: 2 }) : '-'}</td>
                <td class="align-right success-text">${!isDebit ? amt.toLocaleString('en-KE', { minimumFractionDigits: 2 }) : '-'}</td>
                <td class="align-right ${runningBalance <= 0 ? 'balance-credit' : ''}">
                    <strong>${runningBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</strong>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = rowsHtml;

    document.getElementById('stmtTotalBilled').textContent = `Ksh. ${totalDebits.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
    document.getElementById('stmtTotalPaid').textContent = `Ksh. ${totalCredits.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;

    const closingEl = document.getElementById('stmtClosingBalance');
    closingEl.textContent = `Ksh. ${runningBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
    closingEl.className = `summary-value ${runningBalance <= 0 ? 'balance-credit' : ''}`;
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    const studentSnap = await getDoc(doc(db, "students", user.uid));
    if (!studentSnap.exists()) return;

    const student = studentSnap.data();
    const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    document.getElementById('stmtName').textContent = student.fullName || "--";
    document.getElementById('stmtAdmNo').textContent = student.admissionNumber || "--";
    document.getElementById('stmtProgramme').textContent = student.programme || "--";
    document.getElementById('stmtPrintDate').textContent = todayStr;
    document.getElementById('stmtFooterDate').textContent = todayStr;

    const q = query(collection(db, "students", user.uid, "transactions"), orderBy("date", "asc"));
    const txSnap = await getDocs(q);

    allTransactions = [];
    txSnap.forEach(docItem => allTransactions.push(docItem.data()));

    renderLedger();
});

if (filterForm) {
    filterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        renderLedger(startDateInput.value, endDateInput.value);
    });
}

if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
        if (startDateInput) startDateInput.value = "";
        if (endDateInput) endDateInput.value = "";
        renderLedger();
    });
}

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));