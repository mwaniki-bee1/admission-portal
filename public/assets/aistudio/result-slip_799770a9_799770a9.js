// result-slip.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

const logoutBtn = document.getElementById('logoutBtn');
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

const resultTermSelect = document.getElementById('resultTermSelect');
const printResultAction = document.getElementById('printResultAction');
const financeHoldCard = document.getElementById('financeHoldCard');
const pendingResultsCard = document.getElementById('pendingResultsCard');
const publishedSlipSection = document.getElementById('publishedSlipSection');

let currentUserUid = null;
let studentProfile = null;

function computeGrade(score) {
    const s = Number(score);
    if (s >= 80) return { grade: "Distinction", remark: "Competent", badgeClass: "grade-pass" };
    if (s >= 65) return { grade: "Credit", remark: "Competent", badgeClass: "grade-pass" };
    if (s >= 50) return { grade: "Pass", remark: "Competent", badgeClass: "grade-pass" };
    if (s >= 40) return { grade: "Referred", remark: "Supplementary", badgeClass: "grade-warn" };
    return { grade: "Fail", remark: "Retake", badgeClass: "grade-fail" };
}

async function loadTermResults(termId) {
    if (!currentUserUid || !studentProfile) return;

    const termText = resultTermSelect.options[resultTermSelect.selectedIndex].text;
    document.getElementById('pendingTermLabel').textContent = termText;

    // 1. Check Finance Clearance First
    const billed = Number(studentProfile.totalBilled) || 0;
    const paid = Number(studentProfile.totalPaid) || 0;
    const balance = billed - paid;

    if (balance > 0) {
        financeHoldCard.style.display = "block";
        pendingResultsCard.style.display = "none";
        publishedSlipSection.style.display = "none";
        printResultAction.style.display = "none";
        document.getElementById('withheldBalanceAmt').textContent =
            `Ksh. ${balance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
        return;
    }

    financeHoldCard.style.display = "none";

    // 2. Check if Academics Admin has published results for this term
    const resultDocRef = doc(db, "students", currentUserUid, "results", termId);
    const resultSnap = await getDoc(resultDocRef);

    if (!resultSnap.exists() || resultSnap.data().status !== "Published") {
        pendingResultsCard.style.display = "block";
        publishedSlipSection.style.display = "none";
        printResultAction.style.display = "none";
        return;
    }

    // 3. Render Published Official Result Slip
    const resData = resultSnap.data();
    const units = resData.units || [];

    pendingResultsCard.style.display = "none";
    publishedSlipSection.style.display = "block";
    printResultAction.style.display = "block";

    document.getElementById('slipTermDisplay').textContent = termText;
    document.getElementById('slipIssueDate').textContent = resData.publishedAt
        ? new Date(resData.publishedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    document.getElementById('slipStudentName').textContent = studentProfile.fullName || "--";
    document.getElementById('slipAdmNo').textContent = studentProfile.admissionNumber || "--";
    document.getElementById('slipProgramme').textContent = studentProfile.programme || "--";
    document.getElementById('slipExamBody').textContent =
        (studentProfile.programme || "").includes("(NITA)") ? "NITA Trade Test" : "KNEC Artisan";

    let totalMarks = 0;
    const tbody = document.getElementById('resultSlipTableBody');
    tbody.innerHTML = units.map(u => {
        const score = Number(u.score) || 0;
        totalMarks += score;
        const g = computeGrade(score);
        return `
            <tr>
                <td><strong>${u.code}</strong></td>
                <td>${u.title}</td>
                <td class="align-right">${score.toFixed(1)}%</td>
                <td><span class="grade-pill ${g.badgeClass}">${u.grade || g.grade}</span></td>
                <td>${u.remarks || g.remark}</td>
            </tr>
        `;
    }).join('');

    const mean = units.length > 0 ? (totalMarks / units.length).toFixed(1) : "0.0";
    document.getElementById('slipMeanScore').textContent = `${mean}%`;
    document.getElementById('slipOverallRemark').textContent = resData.overallRemark || "COMPETENT — PASS";
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    currentUserUid = user.uid;
    const studentSnap = await getDoc(doc(db, "students", user.uid));
    if (!studentSnap.exists()) return;

    studentProfile = studentSnap.data();
    await loadTermResults(resultTermSelect.value);
});

if (resultTermSelect) {
    resultTermSelect.addEventListener('change', (e) => loadTermResults(e.target.value));
}

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));