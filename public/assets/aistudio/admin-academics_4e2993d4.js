// admin-academics.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc, getDocs, setDoc, collection } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";
import { COURSE_FEES } from "./fee-catalog.js";
import { DEFAULT_CURRICULUM } from "./registration.js";

const tabResultsBtn = document.getElementById('tabResultsBtn');
const tabCurriculumBtn = document.getElementById('tabCurriculumBtn');
const resultsPanel = document.getElementById('resultsPanel');
const curriculumPanel = document.getElementById('curriculumPanel');

const studentSelect = document.getElementById('studentSelect');
const adminTermSelect = document.getElementById('adminTermSelect');
const marksEntryBody = document.getElementById('marksEntryBody');
const currentResultStatus = document.getElementById('currentResultStatus');
const overallRemarkInput = document.getElementById('overallRemarkInput');
const saveDraftBtn = document.getElementById('saveDraftBtn');
const publishResultsBtn = document.getElementById('publishResultsBtn');

const adminCourseSelect = document.getElementById('adminCourseSelect');
const curriculumEditorBody = document.getElementById('curriculumEditorBody');
const addUnitRowBtn = document.getElementById('addUnitRowBtn');
const saveCurriculumBtn = document.getElementById('saveCurriculumBtn');

let studentsMap = new Map();
let activeUnitsForStudent = [];
let editableCurriculumUnits = [];

// Tab Switching
tabResultsBtn.addEventListener('click', () => {
    tabResultsBtn.classList.add('active');
    tabCurriculumBtn.classList.remove('active');
    resultsPanel.style.display = "block";
    curriculumPanel.style.display = "none";
});

tabCurriculumBtn.addEventListener('click', () => {
    tabCurriculumBtn.classList.add('active');
    tabResultsBtn.classList.remove('active');
    curriculumPanel.style.display = "block";
    resultsPanel.style.display = "none";
});

function gradeFromScore(score) {
    const s = Number(score);
    if (isNaN(s) || score === "") return { grade: "--", remark: "--" };
    if (s >= 80) return { grade: "Distinction", remark: "Competent" };
    if (s >= 65) return { grade: "Credit", remark: "Competent" };
    if (s >= 50) return { grade: "Pass", remark: "Competent" };
    if (s >= 40) return { grade: "Referred", remark: "Supplementary" };
    return { grade: "Fail", remark: "Retake" };
}

// Verify Admin Role on Load
onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("admin-login.html");

    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    if (!adminSnap.exists()) {
        alert("Unauthorized access.");
        return window.location.replace("dashboard.html");
    }

    document.getElementById('adminNameBadge').textContent = adminSnap.data().fullName || "Academic Registrar";

    await loadAllStudents();
    initCourseModerator();
});

// --- PART 1: STUDENT RESULTS MANAGEMENT ---
async function loadAllStudents() {
    const snap = await getDocs(collection(db, "students"));
    studentsMap.clear();
    studentSelect.innerHTML = `<option value="">-- Choose Registered Trainee --</option>`;

    snap.forEach(docItem => {
        const s = docItem.data();
        studentsMap.set(docItem.id, s);
        studentSelect.innerHTML += `<option value="${docItem.id}">${s.admissionNumber || "NO-ADM"} — ${s.fullName} (${s.programme || "No Course"})</option>`;
    });
}

async function loadStudentMarksForm() {
    const uid = studentSelect.value;
    const termId = adminTermSelect.value;
    if (!uid) return;

    const student = studentsMap.get(uid);
    const programme = student.programme || "";
    const billed = Number(student.totalBilled) || 0;
    const paid = Number(student.totalPaid) || 0;
    const bal = billed - paid;

    document.getElementById('studentMetaBox').innerHTML =
        `<strong>Programme:</strong> ${programme} &nbsp;|&nbsp; <strong>Stage:</strong> ${student.currentStage || "Term 1"} &nbsp;|&nbsp; ` +
        `<strong>Fee Balance:</strong> <span style="color:${bal <= 0 ? '#007a3d' : '#c81e1e'}; font-weight:700;">Ksh. ${bal.toLocaleString()}</span>`;

    // Determine units: existing result doc -> student's registeredUnits -> course curriculum
    const resSnap = await getDoc(doc(db, "students", uid, "results", termId));
    let existingScores = {};

    if (resSnap.exists()) {
        const resData = resSnap.data();
        currentResultStatus.textContent = resData.status === "Published" ? "✓ Published (Live)" : "Draft (Hidden from Student)";
        currentResultStatus.className = resData.status === "Published" ? "pill green" : "pill gold";
        overallRemarkInput.value = resData.overallRemark || "COMPETENT — PASS";
        (resData.units || []).forEach(u => { existingScores[u.code] = u.score; });
    } else {
        currentResultStatus.textContent = "Unpublished / No Marks";
        currentResultStatus.className = "pill gold";
        overallRemarkInput.value = "COMPETENT — PASS";
    }

    if (Array.isArray(student.registeredUnits) && student.registeredUnits.length > 0) {
        activeUnitsForStudent = student.registeredUnits;
    } else {
        const cSnap = await getDoc(doc(db, "courses", programme));
        activeUnitsForStudent = cSnap.exists() ? cSnap.data().units : (DEFAULT_CURRICULUM[programme] || []);
    }

    if (activeUnitsForStudent.length === 0) {
        marksEntryBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No units found for this trainee.</td></tr>`;
        return;
    }

    marksEntryBody.innerHTML = activeUnitsForStudent.map((u, idx) => {
        const val = existingScores[u.code] !== undefined ? existingScores[u.code] : "";
        const g = gradeFromScore(val);
        return `
            <tr>
                <td><strong>${u.code}</strong></td>
                <td>${u.title}</td>
                <td>
                    <input type="number" min="0" max="100" step="0.5" class="neu-input-field score-input"
                        data-idx="${idx}" value="${val}" placeholder="0 - 100">
                </td>
                <td id="gradeCell-${idx}"><strong>${g.grade}</strong></td>
                <td id="remarkCell-${idx}">${g.remark}</td>
            </tr>
        `;
    }).join('');

    document.querySelectorAll('.score-input').forEach(inp => {
        inp.addEventListener('input', (e) => {
            const idx = e.target.dataset.idx;
            const g = gradeFromScore(e.target.value);
            document.getElementById(`gradeCell-${idx}`).innerHTML = `<strong>${g.grade}</strong>`;
            document.getElementById(`remarkCell-${idx}`).textContent = g.remark;
        });
    });
}

async function saveResults(statusMode) {
    const uid = studentSelect.value;
    const termId = adminTermSelect.value;
    if (!uid) return alert("Please select a student first.");

    const scoreInputs = document.querySelectorAll('.score-input');
    const compiledUnits = [];

    for (const inp of scoreInputs) {
        const idx = Number(inp.dataset.idx);
        const unit = activeUnitsForStudent[idx];
        const rawScore = inp.value.trim();

        if (rawScore === "" || Number(rawScore) < 0 || Number(rawScore) > 100) {
            return alert(`Please enter a valid score (0–100) for ${unit.code} - ${unit.title}.`);
        }

        const g = gradeFromScore(rawScore);
        compiledUnits.push({
            code: unit.code,
            title: unit.title,
            score: Number(rawScore),
            grade: g.grade,
            remarks: g.remark
        });
    }

    await setDoc(doc(db, "students", uid, "results", termId), {
        termId,
        status: statusMode,
        units: compiledUnits,
        overallRemark: overallRemarkInput.value.trim() || "COMPETENT — PASS",
        publishedAt: new Date().toISOString()
    });

    currentResultStatus.textContent = statusMode === "Published" ? "✓ Published (Live)" : "Draft (Hidden from Student)";
    currentResultStatus.className = statusMode === "Published" ? "pill green" : "pill gold";

    alert(statusMode === "Published"
        ? "Results PUBLISHED! The trainee can now view and download their Result Slip (provided fees are cleared)."
        : "Draft saved safely. Students cannot view draft marks until you click Publish.");
}

studentSelect.addEventListener('change', loadStudentMarksForm);
adminTermSelect.addEventListener('change', loadStudentMarksForm);
saveDraftBtn.addEventListener('click', () => saveResults("Draft"));
publishResultsBtn.addEventListener('click', () => saveResults("Published"));

// --- PART 2: COURSE CURRICULUM MODERATOR ---
function initCourseModerator() {
    const courses = Object.keys(COURSE_FEES);
    adminCourseSelect.innerHTML = courses.map(c => `<option value="${c}">${c}</option>`).join('');
    loadCourseCurriculum(courses[0]);
}

async function loadCourseCurriculum(programme) {
    const snap = await getDoc(doc(db, "courses", programme));
    if (snap.exists() && Array.isArray(snap.data().units)) {
        editableCurriculumUnits = JSON.parse(JSON.stringify(snap.data().units));
    } else {
        editableCurriculumUnits = JSON.parse(JSON.stringify(DEFAULT_CURRICULUM[programme] || []));
    }
    renderCurriculumEditor();
}

function renderCurriculumEditor() {
    curriculumEditorBody.innerHTML = editableCurriculumUnits.map((u, idx) => `
        <tr>
            <td><input type="text" class="neu-input-field cur-code" data-idx="${idx}" value="${u.code}"></td>
            <td><input type="text" class="neu-input-field cur-title" data-idx="${idx}" value="${u.title}"></td>
            <td>
                <select class="neu-input-field cur-type" data-idx="${idx}">
                    <option value="Practical" ${u.type === "Practical" ? "selected" : ""}>Practical</option>
                    <option value="Theory" ${u.type === "Theory" ? "selected" : ""}>Theory</option>
                    <option value="Trade Practical" ${u.type === "Trade Practical" ? "selected" : ""}>Trade Practical</option>
                    <option value="Trade Theory" ${u.type === "Trade Theory" ? "selected" : ""}>Trade Theory</option>
                </select>
            </td>
            <td style="text-align: center;">
                <input type="checkbox" class="cur-core" data-idx="${idx}" ${u.core ? "checked" : ""} style="width:18px; height:18px; accent-color:#007a3d;">
            </td>
            <td>
                <button type="button" class="btn-danger-sm remove-unit-btn" data-idx="${idx}">Remove</button>
            </td>
        </tr>
    `).join('');

    document.querySelectorAll('.remove-unit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            syncCurriculumFromInputs();
            editableCurriculumUnits.splice(Number(e.target.dataset.idx), 1);
            renderCurriculumEditor();
        });
    });
}

function syncCurriculumFromInputs() {
    const codes = document.querySelectorAll('.cur-code');
    const titles = document.querySelectorAll('.cur-title');
    const types = document.querySelectorAll('.cur-type');
    const cores = document.querySelectorAll('.cur-core');

    editableCurriculumUnits = Array.from(codes).map((_, i) => ({
        code: codes[i].value.trim(),
        title: titles[i].value.trim(),
        type: types[i].value,
        core: cores[i].checked
    })).filter(u => u.code && u.title);
}

adminCourseSelect.addEventListener('change', (e) => loadCourseCurriculum(e.target.value));

addUnitRowBtn.addEventListener('click', () => {
    syncCurriculumFromInputs();
    editableCurriculumUnits.push({ code: "NEW-101", title: "New Trade Module", type: "Practical", core: true });
    renderCurriculumEditor();
});

saveCurriculumBtn.addEventListener('click', async () => {
    syncCurriculumFromInputs();
    const programme = adminCourseSelect.value;

    saveCurriculumBtn.textContent = "Saving...";
    saveCurriculumBtn.disabled = true;

    try {
        await setDoc(doc(db, "courses", programme), {
            programme,
            examBody: programme.includes("(NITA)") ? "NITA" : "KNEC",
            units: editableCurriculumUnits,
            updatedAt: new Date().toISOString()
        });
        alert(`Curriculum updated for ${programme}! Students will now see these ${editableCurriculumUnits.length} modules.`);
    } catch (err) {
        alert("Failed to save curriculum: " + err.message);
    } finally {
        saveCurriculumBtn.textContent = "✓ Save Course Curriculum";
        saveCurriculumBtn.disabled = false;
    }
});

document.getElementById('adminLogoutBtn').addEventListener('click', () => signOut(auth));